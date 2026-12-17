import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArtisanNav, Loading } from '../../components/Layout';
import { Icon } from '../../components/Icon';
import { categoryLabel, slotLabel } from '../../config';
import { useAuth } from '../../lib/auth';
import { formatDate, STATUS_LABELS } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import type { ServiceRequest } from '../../lib/types';

export default function Tableau() {
  const { session, profile } = useAuth();
  const [available, setAvailable] = useState<ServiceRequest[] | null>(null);
  const [mine, setMine] = useState<ServiceRequest[]>([]);

  const load = useCallback(async () => {
    const [{ data: a }, { data: m }] = await Promise.all([
      supabase.rpc('available_requests'),
      supabase.from('service_requests').select('*').eq('artisan_id', session!.user.id)
        .not('status', 'in', '(closed,cancelled)').order('requested_date'),
    ]);
    setAvailable((a as ServiceRequest[]) ?? []);
    setMine((m as ServiceRequest[]) ?? []);
  }, [session]);

  useEffect(() => {
    load();
    // Nouvelle demande ou changement : on recharge la liste
    const channel = supabase.channel('artisan-requests')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [load]);

  const Item = ({ r, highlight }: { r: ServiceRequest; highlight?: boolean }) => (
    <Link to={`/artisan/demandes/${r.id}`} className="card" style={{ gap: 6, borderColor: highlight ? 'var(--green)' : undefined }}>
      <strong>{categoryLabel(r.category)}{r.problem_type ? ` · ${r.problem_type}` : ''}</strong>
      <span className="small muted">{formatDate(r.requested_date)} · {slotLabel(r.slot)}</span>
      <span className="small muted">{r.district}, {r.city}</span>
      {!highlight && <span className="badge" style={{ alignSelf: 'flex-start' }}>{STATUS_LABELS[r.status]}</span>}
    </Link>
  );

  return (
    <div className="screen">
      <div className="hero">
        <span className="muted small">Espace maalem</span>
        <h1 style={{ fontSize: 26 }}>Salam {profile?.first_name}</h1>
        <span className="muted small">{available ? `${available.length} nouvelle${available.length > 1 ? 's' : ''} demande${available.length > 1 ? 's' : ''} sur vos créneaux` : ' '}</span>
      </div>
      {available === null ? <Loading /> : (
        <div className="content" style={{ gap: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="section-title">Mes interventions</h2>
            {mine.length === 0 && <span className="small muted">Aucune intervention en cours.</span>}
            {mine.map((r) => <Item key={r.id} r={r} />)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="section-title">Nouvelles demandes</h2>
            {available.length === 0 && (
              <div className="note cool"><Icon name="clock" size={20} color="var(--green)" />
                <span>Pas de demande pour l'instant sur vos métiers, quartiers et créneaux. Ajoutez des disponibilités pour en recevoir plus.</span></div>
            )}
            {available.map((r) => <Item key={r.id} r={r} highlight />)}
          </div>
        </div>
      )}
      <ArtisanNav />
    </div>
  );
}
