import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { useAuth } from '../../lib/auth';

export default function Attente() {
  const { profile, artisan, refresh, signOut } = useAuth();
  const rejected = artisan?.verification_status === 'rejected';

  const Step = ({ done, now, label }: { done?: boolean; now?: boolean; label: string }) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <span style={{
        width: 24, height: 24, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: done ? 'var(--green)' : now ? 'var(--saffron)' : '#fff', border: done || now ? 0 : '2px solid #C9CDC9',
        boxShadow: now ? '0 0 0 4px var(--saffron-soft)' : 'none',
      }}>{done && <Icon name="check" size={14} color="#fff" width={3} />}</span>
      <span style={{ fontSize: 14, fontWeight: done || now ? 600 : 400, color: done || now ? 'var(--ink)' : 'var(--muted)' }}>{label}</span>
    </div>
  );

  return (
    <div className="screen">
      <div className="content" style={{ padding: '56px 24px 24px', gap: 22 }}>
        <div style={{ width: 72, height: 72, borderRadius: 22, background: 'var(--saffron-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={rejected ? 'info' : 'clock'} size={34} color="#9A6410" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h1 style={{ fontSize: 28, lineHeight: 1.2 }}>{rejected ? 'Dossier à compléter' : `Dossier envoyé, merci ${profile?.first_name} !`}</h1>
          <span className="muted" style={{ fontSize: 15, lineHeight: 1.5 }}>
            {rejected
              ? 'Votre dossier n’a pas pu être validé. Contactez l’équipe Maalem pour savoir quoi corriger.'
              : 'Notre équipe vérifie votre identité. Vous pourrez recevoir des demandes dès que votre compte sera activé.'}
          </span>
        </div>
        <div className="card" style={{ gap: 14, padding: 18 }}>
          <Step done label="Téléphone vérifié" />
          <Step done label="CNI et selfie envoyés" />
          <Step done label="Métier, zones et disponibilités" />
          <Step now={!rejected} label="Vérification par l'équipe Maalem" />
          <Step label="Compte activé : vous recevez des demandes" />
        </div>
        <button className="btn outline" onClick={refresh}>Vérifier si mon compte est activé</button>
      </div>
      <div style={{ padding: '12px 24px 26px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Link to="/artisan/disponibilites" className="btn secondary">Modifier mes disponibilités</Link>
        <button className="btn danger" onClick={signOut}>Se déconnecter</button>
      </div>
    </div>
  );
}
