import { useState } from 'react';
import { FooterBar, TopBar } from '../../components/Layout';
import { Icon } from '../../components/Icon';
import { CITIES, DISTRICTS } from '../../config';
import { useAuth } from '../../lib/auth';
import { errorMessage, supabase } from '../../lib/supabase';
import type { Profile } from '../../lib/types';

/** Inscription du client (mode="creation") ou modification de ses coordonnées (mode="edition") */
export default function ProfilClient({ mode = 'creation', onDone }: { mode?: 'creation' | 'edition'; onDone?: () => void }) {
  const { session, profile, refresh, signOut } = useAuth();
  const p = profile;
  const [form, setForm] = useState({
    first_name: p?.first_name ?? '', last_name: p?.last_name ?? '', email: p?.email ?? '',
    city: p?.city ?? 'Casablanca', district: p?.district ?? '', address: p?.address ?? '', address_notes: p?.address_notes ?? '',
  });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(p?.lat != null && p?.lng != null ? { lat: p.lat, lng: p.lng } : null);
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  function locate() {
    if (!navigator.geolocation) return setError('La localisation n’est pas disponible sur cet appareil.');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocating(false); },
      () => { setError('Localisation refusée. Saisissez votre adresse à la main.'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const valid = form.first_name.trim() && form.last_name.trim() && form.city && form.district.trim() && form.address.trim();

  async function save() {
    if (!session) return;
    setError('');
    setBusy(true);
    const row: Partial<Profile> & { id: string } = {
      id: session.user.id, role: 'client', phone: session.user.phone ? `+${session.user.phone.replace(/^\+/, '')}` : null,
      first_name: form.first_name.trim(), last_name: form.last_name.trim(), email: form.email.trim() || null,
      city: form.city, district: form.district.trim(), address: form.address.trim(), address_notes: form.address_notes.trim() || null,
      lat: coords?.lat ?? null, lng: coords?.lng ?? null,
    };
    const { error } = mode === 'creation'
      ? await supabase.from('profiles').insert(row)
      : await supabase.from('profiles').update(row).eq('id', session.user.id);
    setBusy(false);
    if (error) return setError(errorMessage(error));
    await refresh();
    onDone?.();
  }

  return (
    <div className="screen">
      <TopBar title={mode === 'creation' ? 'Créer mon compte' : 'Mes coordonnées'} sub="Coordonnées et adresse d'intervention" />
      <div className="content" style={{ gap: 14 }}>
        <span className="label">Coordonnées</span>
        <div className="grid-2">
          <label className="field">Prénom<input className="input" autoComplete="given-name" value={form.first_name} onChange={set('first_name')} /></label>
          <label className="field">Nom<input className="input" autoComplete="family-name" value={form.last_name} onChange={set('last_name')} /></label>
        </div>
        <div className="note cool" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{session?.user.phone ? `+${session.user.phone.replace(/^\+/, '')}` : 'Téléphone'}</span>
          <strong>✓ Vérifié</strong>
        </div>
        <label className="field">
          <span>E-mail <span className="hint">(facultatif, pour recevoir les factures)</span></span>
          <input className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
        </label>

        <span className="label" style={{ marginTop: 4 }}>Localisation</span>
        <button className="btn outline" onClick={locate} disabled={locating}>
          <Icon name="target" size={18} /> {locating ? 'Localisation…' : coords ? 'Position enregistrée ✓ (mettre à jour)' : 'Utiliser ma position actuelle'}
        </button>
        <div className="grid-2">
          <label className="field">Ville
            <select className="select" value={form.city} onChange={set('city')}>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="field">Quartier
            <input className="input" list="quartiers" value={form.district} onChange={set('district')} />
            <datalist id="quartiers">{(DISTRICTS[form.city] ?? []).map((d) => <option key={d} value={d} />)}</datalist>
          </label>
        </div>
        <label className="field">Adresse<input className="input" autoComplete="street-address" placeholder="N°, rue, résidence" value={form.address} onChange={set('address')} /></label>
        <label className="field">Indications pour le maalem
          <input className="input" placeholder="Étage, appartement, point de repère…" value={form.address_notes} onChange={set('address_notes')} />
        </label>
        {error && <p className="error">{error}</p>}
        {mode === 'creation' && (
          <button className="btn secondary" style={{ minHeight: 44, fontSize: 14 }} onClick={signOut}>Changer de numéro</button>
        )}
      </div>
      <FooterBar>
        <button className="btn" disabled={!valid || busy} onClick={save}>
          {busy ? 'Enregistrement…' : mode === 'creation' ? 'Créer mon compte' : 'Enregistrer'}
        </button>
      </FooterBar>
    </div>
  );
}
