import { useState } from 'react';
import { ArtisanNav, ClientNav, TopBar } from '../components/Layout';
import { Icon } from '../components/Icon';
import { categoryLabel } from '../config';
import { useAuth } from '../lib/auth';
import { initials } from '../lib/format';
import ProfilClient from './auth/ProfilClient';

export default function Profil() {
  const { profile, artisan, signOut } = useAuth();
  const [editing, setEditing] = useState(false);
  if (!profile) return null;

  if (editing && profile.role === 'client') return <ProfilClient mode="edition" onDone={() => setEditing(false)} />;

  return (
    <div className="screen">
      <TopBar title="Mon profil" />
      <div className="content">
        <div className="card row">
          <div className="avatar">{initials(profile.first_name, profile.last_name)}</div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <strong>{profile.first_name} {profile.last_name}</strong>
            <span className="small muted">{profile.phone}</span>
          </div>
        </div>
        {profile.role === 'client' ? (
          <div className="card">
            <span className="label">Adresse d'intervention</span>
            <span>{profile.address}</span>
            <span className="small muted">{profile.district}, {profile.city}{profile.address_notes ? ` · ${profile.address_notes}` : ''}</span>
            <button className="btn outline" onClick={() => setEditing(true)}>Modifier mes coordonnées</button>
          </div>
        ) : artisan && (
          <div className="card">
            <span className="label">Mon activité</span>
            <span>{artisan.trades.map(categoryLabel).join(', ')}</span>
            <span className="small muted">Zones : {artisan.zones.join(', ') || 'toute la ville'}</span>
            <span className="small muted">Statut : {artisan.verification_status === 'approved' ? 'compte vérifié' : artisan.verification_status === 'rejected' ? 'dossier refusé' : 'vérification en cours'}</span>
          </div>
        )}
        <button className="btn danger" onClick={signOut}><Icon name="logout" size={18} /> Se déconnecter</button>
      </div>
      {profile.role === 'client' ? <ClientNav /> : artisan?.verification_status === 'approved' && <ArtisanNav />}
    </div>
  );
}
