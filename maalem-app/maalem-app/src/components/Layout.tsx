import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';

export function TopBar({ title, sub, back }: { title: string; sub?: string; back?: string | true }) {
  const navigate = useNavigate();
  return (
    <header className="topbar">
      {back && (
        <button className="icon-btn" aria-label="Retour" onClick={() => (back === true ? navigate(-1) : navigate(back))}>
          <Icon name="back" />
        </button>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: back ? 0 : 8 }}>
        <h1>{title}</h1>
        {sub && <span className="sub">{sub}</span>}
      </div>
    </header>
  );
}

export function Progress({ step, total = 3 }: { step: number; total?: number }) {
  return (
    <div className="progress" aria-label={`Étape ${step} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < step ? 'on' : ''} />)}
    </div>
  );
}

export function FooterBar({ children }: { children: ReactNode }) {
  return <div className="footer-bar">{children}</div>;
}

export function ClientNav() {
  return (
    <nav className="bottom-nav">
      <NavLink to="/" end><Icon name="home" />Accueil</NavLink>
      <NavLink to="/demandes"><Icon name="list" />Mes demandes</NavLink>
      <NavLink to="/profil"><Icon name="user" />Profil</NavLink>
    </nav>
  );
}

export function ArtisanNav() {
  return (
    <nav className="bottom-nav">
      <NavLink to="/artisan" end><Icon name="home" />Demandes</NavLink>
      <NavLink to="/artisan/disponibilites"><Icon name="clock" />Disponibilités</NavLink>
      <NavLink to="/profil"><Icon name="user" />Profil</NavLink>
    </nav>
  );
}

export function Loading({ text = 'Chargement…' }: { text?: string }) {
  return <div className="center">{text}</div>;
}
