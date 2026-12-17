// Brouillon de l'inscription maalem, conservé entre les 3 étapes (identité, métier, disponibilités)

export interface ArtisanDraft {
  first_name: string;
  last_name: string;
  cni_number: string;
  cni_expiry: string;
  cni_front_path?: string;
  cni_back_path?: string;
  selfie_path?: string;
  city: string;
  trades: string[];
  zones: string[];
  experience: string;
}

const KEY = 'maalem.artisanDraft';

export const emptyDraft: ArtisanDraft = {
  first_name: '', last_name: '', cni_number: '', cni_expiry: '',
  city: 'Casablanca', trades: [], zones: [], experience: '2 à 5 ans',
};

export function loadDraft(): ArtisanDraft {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? { ...emptyDraft, ...JSON.parse(raw) } : { ...emptyDraft };
  } catch {
    return { ...emptyDraft };
  }
}

export function saveDraft(d: ArtisanDraft) {
  sessionStorage.setItem(KEY, JSON.stringify(d));
}

export function clearDraft() {
  sessionStorage.removeItem(KEY);
}
