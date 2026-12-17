// Données de référence de l'application. Modifiez ces listes pour ajouter des métiers, villes ou quartiers.

export const CATEGORIES = [
  { id: 'plomberie', label: 'Plomberie', icon: 'drop', problems: ['Fuite', 'Débouchage', 'Chauffe-eau', 'Robinet', 'Installation'] },
  { id: 'electricite', label: 'Électricité', icon: 'bolt', problems: ['Panne', 'Prise / interrupteur', 'Éclairage', 'Tableau électrique', 'Installation'] },
  { id: 'menuiserie', label: 'Menuiserie', icon: 'saw', problems: ['Porte', 'Fenêtre', 'Placard', 'Meuble sur mesure', 'Réparation'] },
  { id: 'peinture', label: 'Peinture', icon: 'roller', problems: ['Une pièce', 'Appartement', 'Façade', 'Retouches'] },
  { id: 'climatisation', label: 'Clim', icon: 'snow', problems: ['Installation', 'Entretien', 'Panne', 'Recharge gaz'] },
  { id: 'serrurerie', label: 'Serrurerie', icon: 'key', problems: ['Porte claquée', 'Changement de serrure', 'Blindage'] },
  { id: 'cuisine', label: 'Cuisine & fêtes', icon: 'pot', problems: ['Repas familial', 'Mariage / fête', 'Ftour', 'Pâtisserie'] },
  { id: 'menage', label: 'Ménage', icon: 'sparkle', problems: ['Ménage courant', 'Grand ménage', 'Après travaux'] },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Fès', 'Agadir'];

// Quartiers proposés aux maalems pour leurs zones d'intervention (à compléter par ville)
export const DISTRICTS: Record<string, string[]> = {
  Casablanca: ['Maârif', 'Gauthier', 'Bourgogne', 'Anfa', 'Racine', 'Hay Hassani', 'Aïn Sebaâ', 'Sidi Maârouf', 'Ain Chock', 'Hay Mohammadi'],
  Rabat: ['Agdal', 'Hassan', 'Hay Riad', 'Souissi', 'Océan', 'Yacoub El Mansour'],
  Marrakech: ['Guéliz', 'Hivernage', 'Médina', 'Targa', 'Daoudiate'],
  Tanger: ['Centre-ville', 'Malabata', 'Iberia', 'Marchan'],
  Fès: ['Ville nouvelle', 'Médina', 'Narjiss', 'Atlas'],
  Agadir: ['Centre', 'Founty', 'Talborjt', 'Hay Mohammadi'],
};

export const SLOTS = [
  { id: 'matin', label: 'Matin', hours: '8h–12h' },
  { id: 'apres_midi', label: 'Après-midi', hours: '14h–18h' },
  { id: 'soir', label: 'Soir', hours: '18h–21h' },
] as const;
export type SlotId = (typeof SLOTS)[number]['id'];
export const slotLabel = (id: string) => {
  const s = SLOTS.find((x) => x.id === id);
  return s ? `${s.label} (${s.hours})` : id;
};

// 0 = dimanche … 6 = samedi (comme PostgreSQL)
export const WEEKDAYS = [
  { id: 1, short: 'Lun' }, { id: 2, short: 'Mar' }, { id: 3, short: 'Mer' }, { id: 4, short: 'Jeu' },
  { id: 5, short: 'Ven' }, { id: 6, short: 'Sam' }, { id: 0, short: 'Dim' },
];

export const PAYMENT_METHODS = [
  { id: 'carte', label: 'Carte bancaire', sub: 'Paiement sécurisé CMI (bientôt disponible)' },
  { id: 'cashplus', label: 'Cash Plus / Wafacash', sub: 'Payer en agence, confirmation par l’équipe' },
  { id: 'virement', label: 'Virement bancaire', sub: 'Confirmation sous 24 h' },
];

export const DIAGNOSTIC_FEE = Number(import.meta.env.VITE_DIAGNOSTIC_FEE ?? 0);
export const DEPOSIT_RATE = 0.3;
