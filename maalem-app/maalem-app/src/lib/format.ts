import type { RequestStatus } from './types';

export const mad = (n: number | string | null | undefined) =>
  `${Number(n ?? 0).toLocaleString('fr-MA', { maximumFractionDigits: 2 })} MAD`;

export const initials = (first?: string | null, last?: string | null) =>
  `${(first ?? '').charAt(0)}${(last ?? '').charAt(0)}`.toUpperCase() || '?';

export const formatDate = (iso: string) =>
  new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Date locale au format AAAA-MM-JJ, décalée de n jours */
export const isoDay = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

/** Numéro marocain saisi (06…, 6…, +2126…) → format international +2126… */
export const normalizePhone = (raw: string) => {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('212')) return `+${digits}`;
  if (digits.startsWith('0')) return `+212${digits.slice(1)}`;
  return `+212${digits}`;
};

export const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: 'En attente d’un maalem',
  assigned: 'Maalem trouvé · diagnostic à venir',
  quote_sent: 'Devis à valider',
  quote_refused: 'Devis refusé',
  quote_accepted: 'Acompte à payer',
  deposit_paid: 'Acompte payé',
  en_route: 'Maalem en route',
  done: 'Travaux terminés',
  closed: 'Terminée',
  cancelled: 'Annulée',
};
