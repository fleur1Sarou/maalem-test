import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { ArtisanProfile, Profile, Role } from './types';

interface AuthState {
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  artisan: ArtisanProfile | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

// Rôle choisi sur l'écran de connexion, gardé le temps de l'inscription
const ROLE_KEY = 'maalem.chosenRole';
export const setChosenRole = (r: Role) => localStorage.setItem(ROLE_KEY, r);
export const getChosenRole = (): Role => (localStorage.getItem(ROLE_KEY) === 'maalem' ? 'maalem' : 'client');

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [artisan, setArtisan] = useState<ArtisanProfile | null>(null);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) {
      setProfile(null);
      setArtisan(null);
      return;
    }
    const { data: p } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle();
    setProfile((p as Profile) ?? null);
    if (p && (p as Profile).role === 'maalem') {
      const { data: a } = await supabase.from('artisan_profiles').select('*').eq('user_id', s.user.id).maybeSingle();
      setArtisan((a as ArtisanProfile) ?? null);
    } else {
      setArtisan(null);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        // Recharger le profil avant d'afficher les écrans (évite un passage par l'inscription)
        setLoading(true);
        setTimeout(async () => {
          setSession(s);
          await loadProfile(s);
          setLoading(false);
        }, 0);
      } else {
        setSession(s);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await loadProfile(data.session);
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  return (
    <AuthContext.Provider value={{ loading, session, profile, artisan, refresh, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
