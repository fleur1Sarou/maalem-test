import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FooterBar, Loading, TopBar } from '../../components/Layout';
import { Icon } from '../../components/Icon';
import { Timeline } from '../../components/Timeline';
import { categoryLabel, slotLabel } from '../../config';
import { formatDate, initials, mad, STATUS_LABELS } from '../../lib/format';
import { errorMessage, supabase } from '../../lib/supabase';
import type { Payment, Profile, Quote, ServiceRequest } from '../../lib/types';

export default function SuiviDemande() {
  const { id } = useParams();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [artisan, setArtisan] = useState<Profile | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(async () => {
    const { data: r } = await supabase.from('service_requests').select('*').eq('id', id!).maybeSingle();
    if (!r) return setNotFound(true);
    setReq(r as ServiceRequest);
    const [{ data: q }, { data: p }] = await Promise.all([
      supabase.from('quotes').select('*').eq('request_id', id!).maybeSingle(),
      supabase.from('payments').select('*').eq('request_id', id!).order('created_at'),
    ]);
    setQuote((q as Quote) ?? null);
    setPayments((p as Payment[]) ?? []);
    if (r.artisan_id) {
      const { data: a } = await supabase.from('profiles').select('*').eq('id', r.artisan_id).maybeSingle();
      setArtisan((a as Profile) ?? null);
    }
  }, [id]);

  useEffect(() => {
    load();
    // Mise à jour en direct quand le maalem fait avancer la demande
    const channel = supabase.channel(`request-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests', filter: `id=eq.${id}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [id, load]);

  async function rpc(fn: string, args: Record<string, unknown>) {
    setError('');
    setBusy(true);
    const { error } = await supabase.rpc(fn, args);
    setBusy(false);
    if (error) return setError(errorMessage(error));
    await load();
  }

  if (notFound) return <div className="screen"><TopBar title="Demande" back="/demandes" /><div className="center">Demande introuvable.</div></div>;
  if (!req) return <Loading />;

  const depositPending = payments.find((p) => p.kind === 'deposit' && p.status === 'pending');
  const balancePaid = payments.some((p) => p.kind === 'balance');
  const cancellable = ['pending', 'assigned', 'quote_sent', 'quote_refused', 'quote_accepted'].includes(req.status);

  return (
    <div className="screen">
      <TopBar title={categoryLabel(req.category)} sub={`${formatDate(req.requested_date)} · ${slotLabel(req.slot)}`} back="/demandes" />
      <div className="hero" style={{ gap: 6 }}>
        <span className="muted small">Statut</span>
        <h2 style={{ fontSize: 24 }}>{STATUS_LABELS[req.status]}</h2>
        {req.status === 'pending' && <span className="muted small">Nous prévenons les maalems disponibles près de chez vous.</span>}
      </div>

      <div className="content">
        {artisan && (
          <div className="card row">
            <div className="avatar">{initials(artisan.first_name, artisan.last_name)}</div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <strong>{artisan.first_name} {artisan.last_name.charAt(0)}.</strong>
              <span className="small muted">Maalem vérifié</span>
            </div>
            {artisan.phone && (
              <a className="icon-btn soft" href={`tel:${artisan.phone}`} aria-label="Appeler le maalem"><Icon name="phone" size={20} color="var(--green)" /></a>
            )}
          </div>
        )}

        {quote && (
          <div className="card">
            <span className="label">Diagnostic</span>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>{quote.diagnosis}</p>
            <div className="sep" />
            <span className="label">Devis</span>
            <div className="line"><span>Main-d'œuvre</span><span>{mad(quote.labor_mad)}</span></div>
            <div className="line"><span>Pièces</span><span>{mad(quote.parts_mad)}</span></div>
            {quote.duration && <div className="line muted"><span>Durée estimée</span><span>{quote.duration}</span></div>}
            <div className="sep" />
            <div className="line" style={{ alignItems: 'baseline' }}><strong>Total</strong><strong style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24 }}>{mad(quote.total_mad)}</strong></div>
            <div className="note cool" style={{ justifyContent: 'space-between', fontWeight: 600 }}><span>Acompte (30 %)</span><span>{mad(quote.deposit_mad)}</span></div>
            <span className="small muted">Le reste ({mad(quote.total_mad - quote.deposit_mad)}) se règle à la fin des travaux.</span>
          </div>
        )}

        {req.status === 'quote_accepted' && depositPending && (
          <div className="note warm"><Icon name="clock" size={20} color="#9A6410" />
            <span>Paiement de l'acompte ({mad(depositPending.amount_mad)}) en attente de confirmation. Le maalem sera prévenu dès sa réception.</span></div>
        )}

        {req.status === 'done' && (
          <div className="card">
            <span className="label">Votre avis</span>
            <div className="stars" role="radiogroup" aria-label="Note">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} role="radio" aria-checked={rating === n} aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
                  className={n <= rating ? 'on' : ''} onClick={() => setRating(n)}>★</button>
              ))}
            </div>
            <textarea className="textarea" rows={3} placeholder="Comment s'est passée l'intervention ?" value={comment} onChange={(e) => setComment(e.target.value)} />
            {!balancePaid && <Link to={`/demandes/${req.id}/paiement/balance`} className="btn outline">Payer le solde ({quote ? mad(quote.total_mad - quote.deposit_mad) : ''})</Link>}
            <button className="btn" disabled={busy} onClick={() => rpc('close_request', { p_request: req.id, p_rating: rating, p_comment: comment.trim() || null })}>
              Valider la fin des travaux
            </button>
          </div>
        )}

        <div className="card">
          <span className="label">Avancement</span>
          <Timeline status={req.status} />
        </div>

        {error && <p className="error">{error}</p>}
        {cancellable && (
          <button className="btn danger" disabled={busy} onClick={() => { if (confirm('Annuler cette demande ?')) rpc('cancel_request', { p_request: req.id }); }}>
            Annuler la demande
          </button>
        )}
      </div>

      {req.status === 'quote_sent' && (
        <FooterBar>
          <button className="btn secondary" style={{ flex: 1 }} disabled={busy} onClick={() => rpc('respond_quote', { p_request: req.id, p_accept: false })}>Refuser</button>
          <button className="btn" style={{ flex: 2 }} disabled={busy} onClick={() => rpc('respond_quote', { p_request: req.id, p_accept: true })}>Accepter le devis</button>
        </FooterBar>
      )}
      {req.status === 'quote_accepted' && !depositPending && (
        <FooterBar>
          <Link to={`/demandes/${req.id}/paiement/deposit`} className="btn"><Icon name="lock" size={18} /> Payer l'acompte {quote ? `(${mad(quote.deposit_mad)})` : ''}</Link>
        </FooterBar>
      )}
    </div>
  );
}
