import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClientNav } from '../../components/Layout';
import { Icon } from '../../components/Icon';
import { CATEGORIES, categoryLabel } from '../../config';
import { useAuth } from '../../lib/auth';
import { STATUS_LABELS } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import type { ServiceRequest } from '../../lib/types';

interface ArtisanCard { id: string; display_name: string; trades: string[]; district: string | null; rating: number | null; reviews_count: number }

const ACTIVE = ['pending', 'assigned', 'quote_sent', 'quote_accepted', 'deposit_paid', 'en_route', 'done'];

export default function Accueil() {
  const { profile } = useAuth();
  const [query, setQuery] = useState('');
  const [artisans, setArtisans] = useState<ArtisanCard[]>([]);
  const [active, setActive] = useState<ServiceRequest | null>(null);

  useEffect(() => {
    supabase.rpc('list_artisans', { p_city: profile?.city ?? null }).then(({ data }) => setArtisans((data as ArtisanCard[]) ?? []));
    supabase.from('service_requests').select('*').in('status', ACTIVE).order('created_at', { ascending: false }).limit(1)
      .then(({ data }) => setActive((data?.[0] as ServiceRequest) ?? null));
  }, [profile?.city]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CATEGORIES;
    return CATEGORIES.filter((c) => c.label.toLowerCase().includes(q) || c.problems.some((p) => p.toLowerCase().includes(q)));
  }, [query]);

  return (
    <div className="screen">
      <div className="hero">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="muted small">Intervention à</span>
          <span style={{ fontFamily: 'Outfit, sans-serif', fontSize: 17, fontWeight: 600 }}>{profile?.city}, {profile?.district}</span>
        </div>
        <h1 style={{ fontSize: 28, lineHeight: 1.15 }}>Salam {profile?.first_name} ! De quoi avez-vous besoin aujourd'hui ?</h1>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 48, padding: '0 14px', borderRadius: 14, background: '#fff', color: 'var(--muted)' }}>
          <Icon name="search" size={20} />
          <input aria-label="Rechercher un service" placeholder="Fuite d'eau, prise électrique, porte…" value={query}
            onChange={(e) => setQuery(e.target.value)} style={{ border: 0, outline: 0, flex: 1, fontSize: 15, background: 'transparent', minWidth: 0 }} />
        </label>
      </div>

      <div className="content" style={{ gap: 22 }}>
        {active && (
          <Link to={`/demandes/${active.id}`} className="card row" style={{ borderColor: 'var(--green)', borderWidth: 2 }}>
            <Icon name="clock" color="var(--green)" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <strong>{categoryLabel(active.category)} · demande en cours</strong>
              <span className="small muted">{STATUS_LABELS[active.status]}</span>
            </div>
            <span className="small" style={{ color: 'var(--green)', fontWeight: 600 }}>Voir</span>
          </Link>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="section-title">Services</h2>
          <div className="categories">
            {shown.map((c) => (
              <Link key={c.id} to={`/demande/${c.id}`} className="category">
                <Icon name={c.icon} size={26} color="var(--green)" width={1.8} />
                {c.label}
              </Link>
            ))}
          </div>
          {shown.length === 0 && <span className="small muted">Aucun service ne correspond à « {query} ».</span>}
        </div>

        <div className="note warm" style={{ padding: 16, borderRadius: 16, alignItems: 'center' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong style={{ fontFamily: 'Outfit, sans-serif', fontSize: 17 }}>Le prix avant les travaux</strong>
            <span>Le maalem fait un diagnostic chez vous, puis vous propose un devis. Vous acceptez ou refusez, sans engagement.</span>
          </div>
          <Icon name="doc" size={40} color="#9A6410" width={1.6} />
        </div>

        {artisans.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="section-title">Maalems près de chez vous</h2>
            {artisans.slice(0, 5).map((a) => (
              <div key={a.id} className="card row">
                <div className="avatar">{a.display_name.slice(0, 2).toUpperCase()}</div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <strong>{a.display_name}</strong>
                  <span className="small muted">{a.trades.map(categoryLabel).join(', ')} · vérifié{a.district ? ` · ${a.district}` : ''}</span>
                </div>
                <span className="small" style={{ fontWeight: 600 }}>{a.rating ? `★ ${a.rating}` : 'Nouveau'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <ClientNav />
    </div>
  );
}
