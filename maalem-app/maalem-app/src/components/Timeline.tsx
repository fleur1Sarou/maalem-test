import type { RequestStatus } from '../lib/types';

const STEPS: { key: RequestStatus[]; label: string }[] = [
  { key: ['pending'], label: 'Demande envoyée' },
  { key: ['assigned'], label: 'Maalem trouvé · diagnostic' },
  { key: ['quote_sent', 'quote_refused'], label: 'Devis envoyé' },
  { key: ['quote_accepted'], label: 'Devis accepté · acompte à payer' },
  { key: ['deposit_paid'], label: 'Acompte payé' },
  { key: ['en_route'], label: 'Maalem en route' },
  { key: ['done'], label: 'Travaux terminés' },
  { key: ['closed'], label: 'Solde payé et avis' },
];

export function Timeline({ status }: { status: RequestStatus }) {
  const current = STEPS.findIndex((s) => s.key.includes(status));
  return (
    <div>
      {STEPS.map((s, i) => {
        const state = status === 'closed' || i < current ? 'done' : i === current ? 'now' : 'todo';
        return (
          <div className="timeline-step" key={s.label}>
            <div className="timeline-rail">
              <span className={`dot ${state === 'todo' ? '' : state}`} />
              {i < STEPS.length - 1 && <span className={`rail ${state === 'done' ? 'done' : ''}`} />}
            </div>
            <div style={{ paddingBottom: 14 }}>
              <span style={{ fontSize: 14, fontWeight: state === 'todo' ? 500 : 600, color: state === 'todo' ? 'var(--muted)' : 'var(--ink)' }}>
                {s.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
