import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FooterBar, Progress, TopBar } from '../../components/Layout';
import { CATEGORIES, CITIES, DISTRICTS } from '../../config';
import { loadDraft, saveDraft, type ArtisanDraft } from '../../lib/artisanDraft';

const EXPERIENCE = ['Moins de 2 ans', '2 à 5 ans', '5 à 10 ans', 'Plus de 10 ans'];

export default function Metier() {
  const navigate = useNavigate();
  const [d, setD] = useState<ArtisanDraft>(loadDraft);
  const update = (patch: Partial<ArtisanDraft>) => { const next = { ...d, ...patch }; setD(next); saveDraft(next); };
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div className="screen">
      <TopBar title="Votre métier" sub="Inscription maalem · étape 2 sur 3" back="/inscription/artisan/identite" />
      <Progress step={2} />
      <div className="content">
        <div className="field" style={{ fontSize: 15 }}>
          <span>Métiers <span className="hint">(plusieurs choix possibles)</span></span>
          <div className="pills">
            {CATEGORIES.map((c) => (
              <button key={c.id} className={`pill ${d.trades.includes(c.id) ? 'on' : ''}`} onClick={() => update({ trades: toggle(d.trades, c.id) })}>
                {c.id === 'cuisine' ? 'Cuisinière / Traiteur' : c.label}
              </button>
            ))}
          </div>
        </div>
        <label className="field" style={{ fontSize: 15 }}>Années d'expérience
          <select className="select" value={d.experience} onChange={(e) => update({ experience: e.target.value })}>
            {EXPERIENCE.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className="field" style={{ fontSize: 15 }}>Ville
          <select className="select" value={d.city} onChange={(e) => update({ city: e.target.value, zones: [] })}>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <div className="field" style={{ fontSize: 15 }}>
          <span>Quartiers d'intervention <span className="hint">(aucun = toute la ville)</span></span>
          <div className="pills">
            {(DISTRICTS[d.city] ?? []).map((z) => (
              <button key={z} className={`pill ${d.zones.includes(z) ? 'on' : ''}`} onClick={() => update({ zones: toggle(d.zones, z) })}>{z}</button>
            ))}
          </div>
        </div>
      </div>
      <FooterBar>
        <button className="btn" disabled={d.trades.length === 0} onClick={() => navigate('/inscription/artisan/disponibilites')}>Continuer</button>
      </FooterBar>
    </div>
  );
}
