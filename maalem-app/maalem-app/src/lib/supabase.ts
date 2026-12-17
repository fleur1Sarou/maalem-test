import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anonKey) {
  // Message clair au lieu d'un écran blanc si le fichier .env manque
  throw new Error('Variables VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY manquantes : copiez .env.example en .env et remplissez-le.');
}

export const supabase = createClient(url, anonKey);

/** Envoie un fichier dans un bucket privé, dans le dossier de l'utilisateur. Renvoie le chemin stocké. */
export async function uploadFile(bucket: 'identity-docs' | 'request-photos', userId: string, file: File, name?: string) {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${userId}/${name ?? crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;
  return path;
}

/** Lien temporaire (1 h) pour afficher un fichier privé. */
export async function signedUrl(bucket: 'identity-docs' | 'request-photos', path: string) {
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

/** Transforme une erreur Supabase en message lisible. */
export function errorMessage(e: unknown) {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return 'Une erreur est survenue. Réessayez.';
}
