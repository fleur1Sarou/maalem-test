import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FooterBar, Progress, TopBar } from '../../components/Layout';
import { Icon } from '../../components/Icon';
import { loadDraft, saveDraft, type ArtisanDraft } from '../../lib/artisanDraft';
import { useAuth } from '../../lib/auth';
import { errorMessage, uploadFile } from '../../lib/supabase';

type DocKey = 'cni_front_path' | 'cni_back_path' | 'selfie_path';

export default function Identite() {
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const [d, setD] = useState<ArtisanDraft>(loadDraft);
  const [uploading, setUploading] = useState<DocKey | null>(null);
  const [error, setError] = useState('');

  const update = (patch: Partial<ArtisanDraft>) => { const next = { ...d, ...patch }; setD(next); saveDraft(next); };

  async function onFile(key: DocKey, file: File | undefined) {
    if (!file || !session) return;
    setError('');
    setUploading(key);
    try {
      const path = await uploadFile('identity-docs', session.user.id, file, key.replace('_path', ''));
      update({ [key]: path });
    } catch (e) {
      setError(errorMessage(e));
    }
    setUploading(null);
  }

  const valid = d.first_name.trim() && d.last_name.trim() && d.cni_number.trim() && d.cni_expiry && d.cni_front_path && d.cni_back_path && d.selfie_path;

  const Upload = ({ k, label }: { k: DocKey; label: string }) => (
    <label className={`upload ${d[k] ? 'done' : ''}`}>
      <Icon name={d[k] ? 'check' : 'camera'} color="var(--green)" />
      {uploading === k ? 'Envoi…' : d[k] ? `${label} ajouté (changer)` : label}
      <input type="file" accept="image/*" capture="environment" onChange={(e) => onFile(k, e.target.files?.[0])} />
    </label>
  );

  return (
    <div className="screen">
      <TopBar title="Vérification d'identité" sub="Inscription maalem · étape 1 sur 3" />
      <Progress step={1} />
      <div className="content" style={{ gap: 14 }}>
        <div className="note cool">
          <Icon name="shield" size={20} color="var(--green)" />
          <span>Pour la sécurité des clients, chaque maalem est vérifié avec sa CNI. Vos documents sont stockés de façon privée et visibles uniquement par l'équipe de vérification.</span>
        </div>
        <div className="grid-2">
          <label className="field">Prénom<input className="input" autoComplete="given-name" value={d.first_name} onChange={(e) => update({ first_name: e.target.value })} /></label>
          <label className="field">Nom<input className="input" autoComplete="family-name" value={d.last_name} onChange={(e) => update({ last_name: e.target.value })} /></label>
        </div>
        <div className="grid-2">
          <label className="field">N° de CNI<input className="input" value={d.cni_number} onChange={(e) => update({ cni_number: e.target.value.toUpperCase() })} /></label>
          <label className="field">Date d'expiration<input className="input" type="date" value={d.cni_expiry} onChange={(e) => update({ cni_expiry: e.target.value })} /></label>
        </div>
        <span style={{ fontWeight: 600, fontSize: 15, marginTop: 4 }}>Photos de la CNI</span>
        <div className="grid-2">
          <Upload k="cni_front_path" label="Recto" />
          <Upload k="cni_back_path" label="Verso" />
        </div>
        <Upload k="selfie_path" label="Selfie avec votre CNI" />
        {error && <p className="error">{error}</p>}
        <button className="btn secondary" style={{ minHeight: 44, fontSize: 14 }} onClick={signOut}>Changer de numéro</button>
      </div>
      <FooterBar>
        <button className="btn" disabled={!valid || !!uploading} onClick={() => navigate('/inscription/artisan/metier')}>Continuer</button>
      </FooterBar>
    </div>
  );
}
