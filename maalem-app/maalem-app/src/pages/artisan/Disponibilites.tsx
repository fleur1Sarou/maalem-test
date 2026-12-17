import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArtisanNav, FooterBar, Loading, Progress, TopBar } from '../../components/Layout';
import { SLOTS, WEEKDAYS } from '../../config';
import { clearDraft, loadDraft } from '../../lib/artisanDraft';
import { useAuth } from '../../lib/auth';
import { errorMessage, supabase } from '../../lib/supabase';

const key = (day: number, slot: string) => `${day}-${slot}`;

/** Grille des créneaux : à la fin de l'inscription (mode="inscription") ou plus tard (mode="edition") */
export default function Disponibilites({ mode }: { mode: 'inscription' | 'edition' }) {
  const navigate = useNavigate();
  const { session, artisan, refresh } = useAuth();
  const [on, setOn] = useState<Set<string> | null>(mode === 'inscription'
    ? new Set(WEEKDAYS.filter((d) => d.id >= 1 && d.id <= 6).flatMap((d) => [key(d.id, 'matin'), key(d.id, 'apres_midi')]))
    : null);
  const [urgent, setUrgent] = useState(artisan?.accepts_urgent ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (mode !== 'edition' || !session) return;
    supabase.from('availability').select('weekday, slot').eq('artisan_id', session.user.id)
      .then(({ data }) => setOn(new Set((data ?? []).map((r: { weekday: number; slot: string }) => key(r.weekday, r.slot)))));
  }, [mode, session]);

  if (!on) return <Loading />;

  const toggle = (k: string) => { const next = new Set(on); if (next.has(k)) next.delete(k); else next.add(k); setOn(next); setSaved(false); };
  const rows = () => [...on].map((k) => { const [d, s] = k.split('-'); return { artisan_id: session!.user.id, weekday: Number(d), slot: s }; });

  async function submit() {
    if (!session) return;
    setError('');
    setBusy(true);
    try {
      if (mode === 'inscription') {
        const d = loadDraft();
        const phone = session.user.phone ? `+${session.user.phone.replace(/^\+/, '')}` : null;
        const { error: e1 } = await supabase.from('profiles').upsert({
          id: session.user.id, role: 'maalem', first_name: d.first_name.trim(), last_name: d.last_name.trim(), phone, city: d.city,
        });
        if (e1) throw e1;
        const { error: e2 } = await supabase.from('artisan_profiles').insert({
          user_id: session.user.id, cni_number: d.cni_number.trim(), cni_expiry: d.cni_expiry,
          cni_front_path: d.cni_front_path, cni_back_path: d.cni_back_path, selfie_path: d.selfie_path,
          trades: d.trades, zones: d.zones, experience: d.experience, accepts_urgent: urgent,
        });
        if (e2) throw e2;
        if (on!.size) { const { error: e3 } = await supabase.from('availability').upsert(rows()); if (e3) throw e3; }
        clearDraft();
        await refresh(); // App affiche alors l'écran « dossier en vérification »
      } else {
        const { error: e1 } = await supabase.from('availability').delete().eq('artisan_id', session.user.id);
        if (e1) throw e1;
        if (on!.size) { const { error: e2 } = await supabase.from('availability').insert(rows()); if (e2) throw e2; }
        const { error: e3 } = await supabase.from('artisan_profiles').update({ accepts_urgent: urgent }).eq('user_id', session.user.id);
        if (e3) throw e3;
        await refresh();
        setSaved(true);
      }
    } catch (e) {
      setError(errorMessage(e));
    }
    setBusy(false);
  }

  const approved = artisan?.verification_status === 'approved';

  return (
    <div className="screen">
      <TopBar title="Mes disponibilités"
        sub={mode === 'inscription' ? 'Inscription maalem · étape 3 sur 3' : 'Les clients ne réservent que ces créneaux'}
        back={mode === 'inscription' ? '/inscription/artisan/metier' : approved ? '/artisan' : '/artisan/attente'} />
      {mode === 'inscription' && <Progress step={3} />}
      <div className="content" style={{ gap: 14 }}>
        <span className="muted" style={{ fontSize: 14, lineHeight: 1.45 }}>
          Touchez les créneaux où vous pouvez intervenir. Vous recevrez uniquement les demandes sur ces créneaux. Modifiable à tout moment.
        </span>
        <div className="card" style={{ padding: 12, gap: 6 }}>
          <div className="dispo-grid" style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textAlign: 'center' }}>
            <span />
            {SLOTS.map((s) => <span key={s.id}>{s.label}<br />{s.hours}</span>)}
          </div>
          {WEEKDAYS.map((d) => (
            <div className="dispo-grid" key={d.id}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{d.short}</span>
              {SLOTS.map((s) => {
                const k = key(d.id, s.id);
                const sel = on.has(k);
                return (
                  <button key={k} className={`dispo-cell ${sel ? 'on' : ''}`} aria-pressed={sel}
                    aria-label={`${d.short} ${s.label}${sel ? ', disponible' : ', indisponible'}`} onClick={() => toggle(k)}>
                    {sel ? 'Dispo' : '—'}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <button className="card row" style={{ cursor: 'pointer', textAlign: 'left' }} aria-pressed={urgent} onClick={() => { setUrgent(!urgent); setSaved(false); }}>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <strong style={{ fontSize: 14 }}>Accepter les urgences</strong>
            <span className="small muted">Demandes à traiter rapidement, hors créneaux</span>
          </span>
          <span className={`switch ${urgent ? 'on' : ''}`}><span /></span>
        </button>
        {saved && <div className="note cool">Disponibilités enregistrées.</div>}
        {error && <p className="error">{error}</p>}
      </div>
      <FooterBar>
        <button className="btn" disabled={busy} onClick={submit}>
          {busy ? 'Enregistrement…' : mode === 'inscription' ? 'Envoyer mon dossier' : 'Enregistrer'}
        </button>
      </FooterBar>
      {mode === 'edition' && approved && <ArtisanNav />}
      {mode === 'edition' && !approved && (
        <div style={{ padding: '0 20px 16px' }}><button className="btn secondary" onClick={() => navigate('/artisan/attente')}>Retour</button></div>
      )}
    </div>
  );
}
