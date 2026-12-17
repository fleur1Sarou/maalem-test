import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FooterBar, Loading, TopBar } from '../../components/Layout';
import { Icon } from '../../components/Icon';
import { Timeline } from '../../components/Timeline';
import { categoryLabel, slotLabel } from '../../config';
import { formatDate, initials, mad, STATUS_LABELS } from '../../lib/format';
import { errorMessage, signedUrl, supabase } from '../../lib/supabase';
import type { Payment, Profile, Quote, ServiceRequest } from '../../lib/types';

export default function DemandeArtisan() {
  const { id } = useParams();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [client, setClient] = useState<Profile | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ diagnosis: '', labor: '', parts: '', duration: '' });

  const load = useCallback(async () => {
    // Demande assignée à moi… ou encore libre (visible via available_requests)
    let { data: r } = await supabase.from('service_requests').select('*').eq('id', id!).maybeSingle();
    if (!r) {
      const { data: list } = await supabase.rpc('available_requests');
      r = ((list as ServiceRequest[]) ?? []).find((x) => x.id === id) ?? null;
    }
    if (!r) return setNotFound(true);
    setReq(r as ServiceRequest);
    const urls = await Promise.all(((r as ServiceRequest).photos ?? []).map((p) => signedUrl('request-photos', p)));
    setPhotos(urls.filter(Boolean) as string[]);
    if (r.artisan_id) {
      const [{ data: c }, { data: q }, { data: p }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', r.client_id).maybeSingle(),
        supabase.from('quotes').select('*').eq('request_id', id!).maybeSingle(),
        supabase.from('payments').select('*').eq('request_id', id!),
      ]);
      setClient((c as Profile) ?? null);
      setQuote((q as Quote) ?? null);
      setPayments((p as Payment[]) ?? []);
      if (q) setForm({ diagnosis: q.diagnosis, labor: String(q.labor_mad), parts: String(q.parts_mad), duration: q.duration ?? '' });
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function rpc(fn: string, args: Record<string, unknown>) {
    setError('');
    setBusy(true);
    const { error } = await supabase.rpc(fn, args);
    setBusy(false);
    if (error) return setError(errorMessage(error));
    await load();
  }

  if (notFound) return <div className="screen"><TopBar title="Demande" back="/artisan" /><div className="center">Cette demande n'est plus disponible.</div></div>;
  if (!req) return <Loading />;

  const labor = Number(form.labor || 0);
  const parts = Number(form.parts || 0);
  const total = labor + parts;
  const canQuote = req.status === 'assigned' || req.status === 'quote_refused';
  const quoteValid = form.diagnosis.trim().length > 5 && labor > 0;
  const deposit = payments.find((p) => p.kind === 'deposit');

  return (
    <div className="screen">
      <TopBar title={categoryLabel(req.category)} sub={STATUS_LABELS[req.status]} back="/artisan" />
      <div className="content">
        <div className="card">
          <span className="label">La demande</span>
          <strong>{req.problem_type}</strong>
          {req.description && <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>{req.description}</p>}
          {photos.length > 0 && <div className="thumbs">{photos.map((u, i) => <a key={i} href={u} target="_blank" rel="noreferrer"><img className="thumb" src={u} alt={`Photo ${i + 1} du client`} /></a>)}</div>}
          <div className="sep" />
          <div className="line"><span className="muted">Quand</span><span>{formatDate(req.requested_date)} · {slotLabel(req.slot)}</span></div>
          <div className="line"><span className="muted">Où</span><span>{req.district}, {req.city}</span></div>
        </div>

        {client && (
          <div className="card">
            <span className="label">Client</span>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div className="avatar">{initials(client.first_name, client.last_name)}</div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <strong>{client.first_name} {client.last_name}</strong>
                <span className="small muted">{req.address}{req.address_notes ? ` · ${req.address_notes}` : ''}</span>
              </div>
              {client.phone && <a className="icon-btn soft" href={`tel:${client.phone}`} aria-label="Appeler le client"><Icon name="phone" size={20} color="var(--green)" /></a>}
            </div>
            {client.lat != null && client.lng != null && (
              <a className="btn outline" href={`https://www.google.com/maps/search/?api=1&query=${client.lat},${client.lng}`} target="_blank" rel="noreferrer">
                <Icon name="pin" size={18} /> Itinéraire
              </a>
            )}
          </div>
        )}

        {canQuote && (
          <div className="card">
            <span className="label">{req.status === 'quote_refused' ? 'Devis refusé · proposer un nouveau devis' : 'Après le diagnostic : votre devis'}</span>
            <label className="field">Diagnostic
              <textarea className="textarea" rows={3} placeholder="Ce que vous avez constaté et les travaux à faire" value={form.diagnosis}
                onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} />
            </label>
            <div className="grid-2">
              <label className="field">Main-d'œuvre (MAD)<input className="input" inputMode="decimal" value={form.labor} onChange={(e) => setForm({ ...form, labor: e.target.value.replace(',', '.') })} /></label>
              <label className="field">Pièces (MAD)<input className="input" inputMode="decimal" value={form.parts} onChange={(e) => setForm({ ...form, parts: e.target.value.replace(',', '.') })} /></label>
            </div>
            <label className="field">Durée estimée<input className="input" placeholder="Ex. : 1 h 30" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></label>
            <div className="line"><strong>Total</strong><strong>{mad(total)}</strong></div>
            <div className="line muted"><span>Acompte client (30 %)</span><span>{mad(Math.round(total * 30) / 100)}</span></div>
          </div>
        )}

        {quote && !canQuote && (
          <div className="card">
            <span className="label">Votre devis</span>
            <span style={{ fontSize: 14 }}>{quote.diagnosis}</span>
            <div className="line"><span>Total</span><strong>{mad(quote.total_mad)}</strong></div>
            <div className="line muted"><span>Acompte</span><span>{mad(quote.deposit_mad)}{deposit ? ` · ${deposit.status === 'confirmed' ? 'reçu' : 'en attente'}` : ''}</span></div>
          </div>
        )}

        {req.status === 'quote_sent' && <div className="note warm"><Icon name="clock" size={20} color="#9A6410" /><span>Devis envoyé. En attente de la réponse du client.</span></div>}
        {req.status === 'quote_accepted' && <div className="note warm"><Icon name="clock" size={20} color="#9A6410" /><span>Devis accepté ! En attente du paiement de l'acompte avant l'intervention.</span></div>}

        {req.status !== 'pending' && (
          <div className="card"><span className="label">Avancement</span><Timeline status={req.status} /></div>
        )}
        {error && <p className="error">{error}</p>}
      </div>

      {req.status === 'pending' && (
        <FooterBar><button className="btn" disabled={busy} onClick={() => rpc('accept_request', { p_request: req.id })}>Accepter cette demande</button></FooterBar>
      )}
      {canQuote && (
        <FooterBar>
          <button className="btn" disabled={busy || !quoteValid} onClick={() => rpc('send_quote', {
            p_request: req.id, p_diagnosis: form.diagnosis.trim(), p_labor: labor, p_parts: parts, p_duration: form.duration.trim() || null,
          })}>Envoyer le devis au client</button>
        </FooterBar>
      )}
      {req.status === 'deposit_paid' && (
        <FooterBar><button className="btn" disabled={busy} onClick={() => rpc('artisan_set_status', { p_request: req.id, p_status: 'en_route' })}>Je suis en route</button></FooterBar>
      )}
      {req.status === 'en_route' && (
        <FooterBar><button className="btn" disabled={busy} onClick={() => rpc('artisan_set_status', { p_request: req.id, p_status: 'done' })}>Travaux terminés</button></FooterBar>
      )}
    </div>
  );
}
