import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { setChosenRole } from '../../lib/auth';
import { errorMessage, supabase } from '../../lib/supabase';
import { normalizePhone } from '../../lib/format';
import type { Role } from '../../lib/types';

export default function Connexion() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>('client');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const valid = phone.replace(/\D/g, '').length >= 9;

  async function sendCode() {
    setError('');
    setBusy(true);
    const full = normalizePhone(phone);
    const { error } = await supabase.auth.signInWithOtp({ phone: full });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    setChosenRole(role);
    navigate('/code', { state: { phone: full } });
  }

  return (
    <div className="screen">
      <div className="hero" style={{ padding: '24px 24px 32px', borderRadius: '0 0 28px 28px', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--saffron)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="wrench" color="#3B2604" />
          </div>
          <span style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700 }}>Maalem</span>
        </div>
        <h1 style={{ fontSize: 30, lineHeight: 1.15 }}>Le bon artisan, au juste prix, chez vous.</h1>
        <span className="muted" style={{ fontSize: 15, lineHeight: 1.45 }}>
          Plombiers, électriciens, menuisiers, cuisinières… vérifiés et notés par d'autres clients.
        </span>
      </div>

      <div className="content" style={{ padding: 24, gap: 18 }}>
        <div className="field" style={{ fontSize: 15 }}>
          Je suis
          <div className="segmented">
            <button className={role === 'client' ? 'on' : ''} onClick={() => setRole('client')}>Client</button>
            <button className={role === 'maalem' ? 'on' : ''} onClick={() => setRole('maalem')}>Maalem (artisan)</button>
          </div>
        </div>

        <label className="field" style={{ fontSize: 15 }}>
          Numéro de téléphone
          <div className="phone-field">
            <span>+212</span>
            <input type="tel" inputMode="tel" autoComplete="tel-national" placeholder="6 12 34 56 78"
              value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <span className="hint small">Vous recevrez un code de vérification par SMS.</span>
        </label>

        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={!valid || busy} onClick={sendCode}>
          {busy ? 'Envoi…' : 'Recevoir le code'}
        </button>

        <p className="small muted" style={{ textAlign: 'center', marginTop: 'auto', lineHeight: 1.5 }}>
          En continuant, vous acceptez les conditions d'utilisation et la politique de confidentialité de Maalem.
        </p>
      </div>
    </div>
  );
}
