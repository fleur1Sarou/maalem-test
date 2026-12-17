-- =====================================================================
-- Maalem — schéma de base de données (Supabase / PostgreSQL)
-- À exécuter une fois dans Supabase : SQL Editor > New query > Run
-- =====================================================================

-- ---------- Types ----------
create type user_role as enum ('client', 'maalem');
create type verification_status as enum ('pending', 'approved', 'rejected');
create type day_slot as enum ('matin', 'apres_midi', 'soir');
create type request_status as enum (
  'pending',         -- demande envoyée, en attente d'un maalem
  'assigned',        -- un maalem a accepté, diagnostic à faire
  'quote_sent',      -- devis envoyé après diagnostic
  'quote_refused',   -- devis refusé par le client
  'quote_accepted',  -- devis accepté, acompte à payer
  'deposit_paid',    -- acompte confirmé
  'en_route',        -- maalem en route
  'done',            -- travaux terminés (déclarés par le maalem)
  'closed',          -- solde payé et avis laissé
  'cancelled'
);
create type payment_kind as enum ('deposit', 'balance');
create type payment_status as enum ('pending', 'confirmed', 'failed', 'refunded');

-- ---------- Administrateurs ----------
create table admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- ---------- Profils (clients et maalems) ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null,
  first_name text not null,
  last_name text not null,
  phone text,
  email text,
  city text,
  district text,           -- quartier
  address text,
  address_notes text,      -- étage, repère…
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now()
);

-- ---------- Informations propres aux maalems ----------
create table artisan_profiles (
  user_id uuid primary key references profiles(id) on delete cascade,
  cni_number text not null,
  cni_expiry date not null,
  cni_front_path text,     -- chemin dans le bucket identity-docs
  cni_back_path text,
  selfie_path text,
  trades text[] not null default '{}',   -- métiers (ids de catégories)
  zones text[] not null default '{}',    -- quartiers d'intervention
  experience text,
  accepts_urgent boolean not null default false,
  verification_status verification_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- Un maalem ne peut pas se valider lui-même
create or replace function guard_verification_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not is_admin() then new.verification_status := 'pending'; end if;
  elsif new.verification_status is distinct from old.verification_status and not is_admin() then
    raise exception 'Seul un administrateur peut changer le statut de vérification';
  end if;
  return new;
end $$;

create trigger trg_guard_verification
before insert or update on artisan_profiles
for each row execute function guard_verification_status();

-- ---------- Disponibilités hebdomadaires des maalems ----------
create table availability (
  artisan_id uuid not null references artisan_profiles(user_id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),  -- 0 = dimanche … 6 = samedi
  slot day_slot not null,
  primary key (artisan_id, weekday, slot)
);

-- ---------- Demandes d'intervention ----------
create table service_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id) on delete cascade,
  artisan_id uuid references profiles(id),
  category text not null,
  problem_type text,
  description text,
  photos text[] not null default '{}',   -- chemins dans le bucket request-photos
  city text,
  district text,
  address text,
  address_notes text,
  requested_date date not null,
  slot day_slot not null,
  status request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table quotes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references service_requests(id) on delete cascade,
  artisan_id uuid not null references profiles(id),
  diagnosis text not null,
  labor_mad numeric(10,2) not null check (labor_mad >= 0),
  parts_mad numeric(10,2) not null default 0 check (parts_mad >= 0),
  duration text,
  total_mad numeric(10,2) generated always as (labor_mad + parts_mad) stored,
  deposit_mad numeric(10,2) generated always as (round((labor_mad + parts_mad) * 0.30, 2)) stored,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references service_requests(id) on delete cascade,
  payer_id uuid not null references profiles(id),
  kind payment_kind not null,
  amount_mad numeric(10,2) not null,
  method text not null,      -- 'carte', 'cashplus', 'virement', 'especes'
  status payment_status not null default 'pending',
  provider_ref text,         -- référence CMI / agence, à remplir à l'intégration
  created_at timestamptz not null default now()
);

create table reviews (
  request_id uuid primary key references service_requests(id) on delete cascade,
  artisan_id uuid not null references profiles(id),
  client_id uuid not null references profiles(id),
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

-- Quand un paiement d'acompte est confirmé, la demande passe à « acompte payé »
create or replace function on_payment_confirmed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'confirmed' and old.status is distinct from 'confirmed' and new.kind = 'deposit' then
    update service_requests set status = 'deposit_paid', updated_at = now()
    where id = new.request_id and status = 'quote_accepted';
  end if;
  return new;
end $$;

create trigger trg_payment_confirmed
after update on payments
for each row execute function on_payment_confirmed();

-- ---------- Sécurité : Row Level Security ----------
alter table admins enable row level security;
alter table profiles enable row level security;
alter table artisan_profiles enable row level security;
alter table availability enable row level security;
alter table service_requests enable row level security;
alter table quotes enable row level security;
alter table payments enable row level security;
alter table reviews enable row level security;

create policy "admins: lecture admin" on admins for select using (is_admin());

-- Profils : chacun gère le sien ; un client voit le maalem de ses demandes et inversement
create policy "profiles: lire le sien" on profiles for select using (id = auth.uid() or is_admin());
create policy "profiles: créer le sien" on profiles for insert with check (id = auth.uid());
create policy "profiles: modifier le sien" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles: parties d'une demande" on profiles for select using (
  exists (
    select 1 from service_requests r
    where (r.client_id = auth.uid() and r.artisan_id = profiles.id)
       or (r.artisan_id = auth.uid() and r.client_id = profiles.id)
  )
);

create policy "artisan_profiles: lire le sien" on artisan_profiles for select using (user_id = auth.uid() or is_admin());
create policy "artisan_profiles: créer le sien" on artisan_profiles for insert with check (user_id = auth.uid());
create policy "artisan_profiles: modifier le sien" on artisan_profiles for update using (user_id = auth.uid() or is_admin());

create policy "availability: gérer les siennes" on availability for all
  using (artisan_id = auth.uid()) with check (artisan_id = auth.uid());
create policy "availability: lecture connectés" on availability for select using (auth.role() = 'authenticated');

-- Demandes : lecture par le client, le maalem assigné et l'admin. Les changements passent par les fonctions ci-dessous.
create policy "requests: client lit les siennes" on service_requests for select
  using (client_id = auth.uid() or artisan_id = auth.uid() or is_admin());
create policy "requests: client crée" on service_requests for insert
  with check (client_id = auth.uid() and status = 'pending' and artisan_id is null);

create policy "quotes: parties" on quotes for select using (
  exists (select 1 from service_requests r where r.id = quotes.request_id
          and (r.client_id = auth.uid() or r.artisan_id = auth.uid())) or is_admin()
);

create policy "payments: payeur et maalem" on payments for select using (
  payer_id = auth.uid() or is_admin() or
  exists (select 1 from service_requests r where r.id = payments.request_id and r.artisan_id = auth.uid())
);
create policy "payments: admin confirme" on payments for update using (is_admin());

create policy "reviews: lecture connectés" on reviews for select using (auth.role() = 'authenticated');

-- ---------- Fonctions métier (appelées depuis l'application) ----------

-- Maalem vérifié ?
create or replace function is_approved_artisan() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from artisan_profiles where user_id = auth.uid() and verification_status = 'approved');
$$;

-- Demandes en attente qui correspondent au métier, aux quartiers et aux créneaux du maalem
create or replace function available_requests()
returns setof service_requests
language sql stable security definer set search_path = public as $$
  select r.* from service_requests r
  join artisan_profiles a on a.user_id = auth.uid() and a.verification_status = 'approved'
  where r.status = 'pending'
    and r.category = any (a.trades)
    and (cardinality(a.zones) = 0 or r.district = any (a.zones))
    and exists (
      select 1 from availability v
      where v.artisan_id = a.user_id
        and v.weekday = extract(dow from r.requested_date)
        and v.slot = r.slot
    )
  order by r.requested_date, r.created_at;
$$;

-- Le maalem accepte une demande
create or replace function accept_request(p_request uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_approved_artisan() then raise exception 'Compte maalem non vérifié'; end if;
  update service_requests set artisan_id = auth.uid(), status = 'assigned', updated_at = now()
  where id = p_request and status = 'pending';
  if not found then raise exception 'Demande déjà prise ou introuvable'; end if;
end $$;

-- Le maalem envoie son devis après le diagnostic
create or replace function send_quote(p_request uuid, p_diagnosis text, p_labor numeric, p_parts numeric, p_duration text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from service_requests where id = p_request and artisan_id = auth.uid()
                 and status in ('assigned', 'quote_refused')) then
    raise exception 'Action impossible pour cette demande';
  end if;
  insert into quotes (request_id, artisan_id, diagnosis, labor_mad, parts_mad, duration)
  values (p_request, auth.uid(), p_diagnosis, p_labor, p_parts, p_duration)
  on conflict (request_id) do update
    set diagnosis = excluded.diagnosis, labor_mad = excluded.labor_mad,
        parts_mad = excluded.parts_mad, duration = excluded.duration, created_at = now();
  update service_requests set status = 'quote_sent', updated_at = now() where id = p_request;
end $$;

-- Le client accepte ou refuse le devis
create or replace function respond_quote(p_request uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update service_requests
  set status = case when p_accept then 'quote_accepted'::request_status else 'quote_refused'::request_status end,
      updated_at = now()
  where id = p_request and client_id = auth.uid() and status = 'quote_sent';
  if not found then raise exception 'Action impossible pour cette demande'; end if;
end $$;

-- Le client déclare un paiement (acompte ou solde). Il reste « pending » jusqu'à confirmation
-- (par l'admin ou, plus tard, automatiquement par le retour CMI).
create or replace function create_payment(p_request uuid, p_kind payment_kind, p_method text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_quote quotes;
  v_amount numeric;
  v_id uuid;
begin
  select q.* into v_quote from quotes q join service_requests r on r.id = q.request_id
  where q.request_id = p_request and r.client_id = auth.uid();
  if v_quote.id is null then raise exception 'Devis introuvable'; end if;

  if p_kind = 'deposit' then
    if not exists (select 1 from service_requests where id = p_request and status = 'quote_accepted') then
      raise exception 'Le devis doit être accepté avant l''acompte';
    end if;
    v_amount := v_quote.deposit_mad;
  else
    if not exists (select 1 from service_requests where id = p_request and status = 'done') then
      raise exception 'Le solde se paie après la fin des travaux';
    end if;
    v_amount := v_quote.total_mad - v_quote.deposit_mad;
  end if;

  insert into payments (request_id, payer_id, kind, amount_mad, method)
  values (p_request, auth.uid(), p_kind, v_amount, p_method)
  returning id into v_id;
  return v_id;
end $$;

-- Le maalem fait avancer l'intervention : en route, puis terminé
create or replace function artisan_set_status(p_request uuid, p_status request_status) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('en_route', 'done') then raise exception 'Statut non autorisé'; end if;
  update service_requests set status = p_status, updated_at = now()
  where id = p_request and artisan_id = auth.uid()
    and ((p_status = 'en_route' and status = 'deposit_paid') or (p_status = 'done' and status = 'en_route'));
  if not found then raise exception 'Action impossible pour cette demande'; end if;
end $$;

-- Le client clôture avec un avis
create or replace function close_request(p_request uuid, p_rating smallint, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare v_artisan uuid;
begin
  select artisan_id into v_artisan from service_requests
  where id = p_request and client_id = auth.uid() and status = 'done';
  if v_artisan is null then raise exception 'Action impossible pour cette demande'; end if;
  insert into reviews (request_id, artisan_id, client_id, rating, comment)
  values (p_request, v_artisan, auth.uid(), p_rating, p_comment);
  update service_requests set status = 'closed', updated_at = now() where id = p_request;
end $$;

-- Le client annule tant qu'aucun maalem n'est en route
create or replace function cancel_request(p_request uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update service_requests set status = 'cancelled', updated_at = now()
  where id = p_request and client_id = auth.uid()
    and status in ('pending', 'assigned', 'quote_sent', 'quote_refused', 'quote_accepted');
  if not found then raise exception 'Annulation impossible à ce stade'; end if;
end $$;

-- Liste publique des maalems vérifiés d'une ville (prénom + initiale, métiers, note)
create or replace function list_artisans(p_city text)
returns table (id uuid, display_name text, trades text[], district text, rating numeric, reviews_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id,
         p.first_name || ' ' || left(p.last_name, 1) || '.',
         a.trades, p.district,
         round(avg(rv.rating)::numeric, 1),
         count(rv.*)
  from profiles p
  join artisan_profiles a on a.user_id = p.id and a.verification_status = 'approved'
  left join reviews rv on rv.artisan_id = p.id
  where p_city is null or p.city = p_city
  group by p.id, a.trades
  order by round(avg(rv.rating)::numeric, 1) desc nulls last
  limit 20;
$$;

-- ---------- Stockage des fichiers ----------
insert into storage.buckets (id, name, public) values
  ('identity-docs', 'identity-docs', false),
  ('request-photos', 'request-photos', false)
on conflict (id) do nothing;

-- Pièces d'identité : seul le propriétaire (dossier = son id) et l'admin
create policy "identity: dépôt par le propriétaire" on storage.objects for insert
  with check (bucket_id = 'identity-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "identity: lecture propriétaire ou admin" on storage.objects for select
  using (bucket_id = 'identity-docs' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));

-- Photos des demandes : le client qui les dépose, le maalem assigné, les maalems vérifiés (pour juger la demande)
create policy "photos: dépôt par le client" on storage.objects for insert
  with check (bucket_id = 'request-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos: lecture" on storage.objects for select
  using (bucket_id = 'request-photos' and (
    (storage.foldername(name))[1] = auth.uid()::text or is_approved_artisan() or is_admin()
  ));

-- ---------- Temps réel : le suivi se met à jour sans recharger la page ----------
alter publication supabase_realtime add table service_requests;
