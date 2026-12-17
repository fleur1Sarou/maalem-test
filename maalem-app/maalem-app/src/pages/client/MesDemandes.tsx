import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClientNav, Loading, TopBar } from '../../components/Layout';
import { categoryLabel, slotLabel } from '../../config';
import { formatDate, STATUS_LABELS } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import type { ServiceRequest } from '../../lib/types';

export default function MesDemandes() {
  const [items, setItems] = useState<ServiceRequest[] | null>(null);

  useEffect(() => {
    supabase.from('service_requests').select('*').order('created_at', { ascending: false })
      .then(({ data }) => setItems((data as ServiceRequest[]) ?? []));
  }, []);

  return (
    <div className="screen">
      <TopBar title="Mes demandes" />
      {items === null ? <Loading /> : (
        <div className="content">
          {items.length === 0 && (
            <div className="card" style={{ alignItems: 'flex-start' }}>
              <strong>Aucune demande pour l'instant</strong>
              <span className="small muted">Choisissez un service depuis l'accueil pour trouver un maalem.</span>
              <Link to="/" className="btn" style={{ marginTop: 6 }}>Trouver un maalem</Link>
            </div>
          )}
          {items.map((r) => (
            <Link key={r.id} to={`/demandes/${r.id}`} className="card" style={{ gap: 6 }}>
              <div className="line"><strong>{categoryLabel(r.category)}{r.problem_type ? ` · ${r.problem_type}` : ''}</strong></div>
              <span className="small muted">{formatDate(r.requested_date)} · {slotLabel(r.slot)}</span>
              <span className={`badge ${['closed', 'cancelled', 'quote_refused'].includes(r.status) ? 'cool' : ''}`} style={{ alignSelf: 'flex-start' }}>
                {STATUS_LABELS[r.status]}
              </span>
            </Link>
          ))}
        </div>
      )}
      <ClientNav />
    </div>
  );
}
