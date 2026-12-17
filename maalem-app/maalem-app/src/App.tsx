import { Navigate, Route, Routes } from 'react-router-dom';
import { getChosenRole, useAuth } from './lib/auth';
import { Loading } from './components/Layout';

import Connexion from './pages/auth/Connexion';
import Code from './pages/auth/Code';
import ProfilClient from './pages/auth/ProfilClient';
import Profil from './pages/Profil';

import Accueil from './pages/client/Accueil';
import Demande from './pages/client/Demande';
import MesDemandes from './pages/client/MesDemandes';
import SuiviDemande from './pages/client/SuiviDemande';
import Paiement from './pages/client/Paiement';

import ArtisanIdentite from './pages/artisan/Identite';
import ArtisanMetier from './pages/artisan/Metier';
import ArtisanDisponibilites from './pages/artisan/Disponibilites';
import ArtisanAttente from './pages/artisan/Attente';
import ArtisanTableau from './pages/artisan/Tableau';
import ArtisanDemande from './pages/artisan/DemandeArtisan';

export default function App() {
  const { loading, session, profile, artisan } = useAuth();

  if (loading) return <div className="app"><Loading /></div>;

  // 1. Pas connecté : connexion par SMS
  if (!session) {
    return (
      <div className="app">
        <Routes>
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/code" element={<Code />} />
          <Route path="*" element={<Navigate to="/connexion" replace />} />
        </Routes>
      </div>
    );
  }

  // 2. Connecté mais inscription pas terminée : selon le rôle choisi
  //    (un maalem dont le dossier n'a pas été enregistré reprend aussi ici)
  if (!profile || (profile.role === 'maalem' && !artisan)) {
    const role = profile?.role ?? getChosenRole();
    return (
      <div className="app">
        <Routes>
          {role === 'client' ? (
            <>
              <Route path="/inscription/client" element={<ProfilClient />} />
              <Route path="*" element={<Navigate to="/inscription/client" replace />} />
            </>
          ) : (
            <>
              <Route path="/inscription/artisan/identite" element={<ArtisanIdentite />} />
              <Route path="/inscription/artisan/metier" element={<ArtisanMetier />} />
              <Route path="/inscription/artisan/disponibilites" element={<ArtisanDisponibilites mode="inscription" />} />
              <Route path="*" element={<Navigate to="/inscription/artisan/identite" replace />} />
            </>
          )}
        </Routes>
      </div>
    );
  }

  // 3. Client
  if (profile.role === 'client') {
    return (
      <div className="app">
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/demande/:category" element={<Demande />} />
          <Route path="/demandes" element={<MesDemandes />} />
          <Route path="/demandes/:id" element={<SuiviDemande />} />
          <Route path="/demandes/:id/paiement/:kind" element={<Paiement />} />
          <Route path="/profil" element={<Profil />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    );
  }

  // 4. Maalem : dossier incomplet, en vérification ou validé
  const approved = artisan?.verification_status === 'approved';
  return (
    <div className="app">
      <Routes>
        <Route path="/artisan/disponibilites" element={<ArtisanDisponibilites mode="edition" />} />
        <Route path="/profil" element={<Profil />} />
        {approved ? (
          <>
            <Route path="/artisan" element={<ArtisanTableau />} />
            <Route path="/artisan/demandes/:id" element={<ArtisanDemande />} />
            <Route path="*" element={<Navigate to="/artisan" replace />} />
          </>
        ) : (
          <>
            <Route path="/artisan/attente" element={<ArtisanAttente />} />
            <Route path="*" element={<Navigate to="/artisan/attente" replace />} />
          </>
        )}
      </Routes>
    </div>
  );
}
