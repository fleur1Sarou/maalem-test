-- =====================================================================
-- Requêtes utiles pour l'équipe Maalem (à lancer dans Supabase > SQL Editor)
-- En attendant un vrai back-office, c'est ici qu'on valide les maalems et les paiements.
-- =====================================================================

-- 1. Se déclarer administrateur (remplacez par votre numéro, sans le +)
insert into admins (user_id)
select id from auth.users where phone = '212612345678';

-- 2. Maalems en attente de vérification (avec chemins des photos CNI / selfie)
select p.first_name, p.last_name, p.phone, p.city, a.cni_number, a.cni_expiry,
       a.cni_front_path, a.cni_back_path, a.selfie_path, a.trades, a.created_at, a.user_id
from artisan_profiles a join profiles p on p.id = a.user_id
where a.verification_status = 'pending'
order by a.created_at;
-- Les photos se consultent dans Supabase > Storage > identity-docs

-- 3. Valider (ou refuser) un maalem
update artisan_profiles set verification_status = 'approved' where user_id = 'UUID-DU-MAALEM';
-- update artisan_profiles set verification_status = 'rejected' where user_id = 'UUID-DU-MAALEM';

-- 4. Paiements à confirmer (Cash Plus, virement, espèces)
select pay.id, pay.kind, pay.amount_mad, pay.method, pay.created_at,
       c.first_name || ' ' || c.last_name as client, c.phone
from payments pay join profiles c on c.id = pay.payer_id
where pay.status = 'pending'
order by pay.created_at;

-- 5. Confirmer un paiement : un acompte confirmé débloque automatiquement l'intervention
update payments set status = 'confirmed', provider_ref = 'REF-AGENCE' where id = 'UUID-DU-PAIEMENT';
