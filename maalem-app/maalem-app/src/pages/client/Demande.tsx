import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { FooterBar, TopBar } from '../../components/Layout';
import { Icon } from '../../components/Icon';
import { CATEGORIES, DIAGNOSTIC_FEE, SLOTS, type SlotId } from '../../config';
import { useAuth } from '../../lib/auth';
import { formatDate, isoDay, mad } from '../../lib/format';
import { errorMessage, supabase, uploadFile } from '../../lib/supabase';

const DAY_CHOICES = [
  { offset: 0, label: 'Aujourd’hui' },
  { offset: 1, label: 'Demain' },
  { offset: 2, label: 'Après-demain' },
];

export default function Demande() {
  const { category } = useParams();
  const navigate = useNavigate();
  const { session, profile } = useAuth();
  const cat = CATEGORIES.find((c) => c.id === category);

  const [problem, setProblem] = useState<string>(cat?.problems[0] ?? '');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [date, setDate] = useState(isoDay(0));
  const [slot, setSlot] = useState<SlotId>('apres_midi');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!cat) return <Navigate to="/" replace />;

  async function submit() {
    if (!session || !profile) return;
    setError('');
    setBusy(true);
    try {
      const photos: string[] = [];
      for (const f of files) photos.push(await uploadFile('request-photos', session.user.id, f));
      const { data, error } = await supabase.from('service_requests').insert({
        client_id: session.user.id, category: cat!.id, problem_type: problem, description: description.trim() || null, photos,
        city: profile.city, district: profile.district, address: profile.address, address_notes: profile.address_notes,
        requested_date: date, slot,
      }).select('id').single();
      if (error) throw error;
      navigate(`/demandes/${data.id}`, { replace: true });
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="screen">
      <TopBar title={cat.label} sub="Votre demande d'intervention" back="/" />
      <div className="content" style={{ gap: 18 }}>
        <div className="field" style={{ fontSize: 15 }}>
          Quel est le problème ?
          <div className="pills">
            {cat.problems.map((p) => (
              <button key={p} className={`pill ${problem === p ? 'on' : ''}`} onClick={() => setProblem(p)}>{p}</button>
            ))}
          </div>
        </div>

        <label className="field" style={{ fontSize: 15 }}>
          Décrivez en quelques mots
          <textarea className="textarea" rows={3} value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex. : l'eau coule sous l'évier de la cuisine depuis ce matin." />
        </label>

        <div className="field" style={{ fontSize: 15 }}>
          <span>Photos <span className="hint">(facultatif, 4 maximum)</span></span>
          <div className="thumbs">
            {files.map((f, i) => (
              <button key={i} aria-label={`Retirer la photo ${i + 1}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}
                style={{ padding: 0, border: 0, background: 'none', cursor: 'pointer' }}>
                <img className="thumb" src={URL.createObjectURL(f)} alt="" />
              </button>
            ))}
            {files.length < 4 && (
              <label className="upload" style={{ width: 72, minHeight: 72, height: 72 }} aria-label="Ajouter une photo">
                <Icon name="camera" color="var(--green)" />
                <input type="file" accept="image/*" capture="environment"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) setFiles([...files, f]); e.target.value = ''; }} />
              </label>
            )}
          </div>
        </div>

        <div className="field" style={{ fontSize: 15 }}>
          Adresse
          <div className="card row" style={{ padding: '12px 14px' }}>
            <Icon name="pin" size={20} color="var(--green)" />
            <span style={{ flex: 1, fontSize: 14, fontWeight: 400 }}>{profile?.address}, {profile?.district}, {profile?.city}</span>
            <Link to="/profil" className="small" style={{ color: 'var(--green)' }}>Modifier</Link>
          </div>
        </div>

        <div className="field" style={{ fontSize: 15 }}>
          Quel jour ?
          <div className="slots">
            {DAY_CHOICES.map((d) => (
              <button key={d.offset} className={`slot ${date === isoDay(d.offset) ? 'on' : ''}`} onClick={() => setDate(isoDay(d.offset))}>{d.label}</button>
            ))}
          </div>
          <input className="input" type="date" min={isoDay(0)} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Autre date" />
          <span className="hint small">{formatDate(date)}</span>
        </div>

        <div className="field" style={{ fontSize: 15 }}>
          À quel moment ?
          <div className="slots">
            {SLOTS.map((s) => (
              <button key={s.id} className={`slot ${slot === s.id ? 'on' : ''}`} onClick={() => setSlot(s.id)}>{s.label}<br />{s.hours}</button>
            ))}
          </div>
        </div>

        <div className="note warm">
          <Icon name="info" size={20} color="#9A6410" />
          <span>
            {DIAGNOSTIC_FEE > 0
              ? `Frais de diagnostic : ${mad(DIAGNOSTIC_FEE)}, déduits du devis si vous acceptez les travaux.`
              : 'Le diagnostic est gratuit. Vous ne payez rien tant que vous n’avez pas accepté le devis.'}
          </span>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
      <FooterBar>
        <button className="btn" disabled={busy || !date} onClick={submit}>{busy ? 'Envoi…' : 'Trouver un maalem'}</button>
      </FooterBar>
    </div>
  );
}
