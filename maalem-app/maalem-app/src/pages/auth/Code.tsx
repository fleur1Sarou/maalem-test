import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { errorMessage, supabase } from '../../lib/supabase';

export default function Code() {
  const navigate = useNavigate();
  const location = useLocation();
  const phone = (location.state as { phone?: string } | null)?.phone;
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [seconds, setSeconds] = useState(60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  if (!phone) return <Navigate to="/connexion" replace />;

  function setDigit(i: number, v: string) {
    const clean = v.replace(/\D/g, '');
    if (clean.length > 1) {
      // Collage du code complet
      const next = clean.slice(0, 6).split('');
      setDigits([...next, ...Array(6 - next.length).fill('')]);
      refs.current[Math.min(next.length, 5)]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
  }

  async function verify() {
    setError('');
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone: phone!, token: digits.join(''), type: 'sms' });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    // La session change : App redirige vers l'inscription ou l'accueil
    navigate('/', { replace: true });
  }

  async function resend() {
    setError('');
    const { error } = await supabase.auth.signInWithOtp({ phone: phone! });
    if (error) return setError(errorMessage(error));
    setSeconds(60);
  }

  const masked = phone.replace(/^(\+212)(\d)(\d{2})\d{4}(\d{2})$/, '$1 $2 $3 •• •• $4');

  return (
    <div className="screen">
      <div style={{ padding: '12px 8px' }}>
        <button className="icon-btn" aria-label="Retour" onClick={() => navigate('/connexion')}><Icon name="back" /></button>
      </div>
      <div className="content" style={{ padding: '8px 24px 24px', gap: 22 }}>
        <div style={{ width: 60, height: 60, borderRadius: 18, background: 'var(--green-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="phone" size={28} color="var(--green)" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h1 style={{ fontSize: 28, lineHeight: 1.2 }}>Entrez le code reçu par SMS</h1>
          <span className="muted" style={{ fontSize: 15 }}>Code envoyé au <strong style={{ color: 'var(--ink)' }}>{masked}</strong></span>
        </div>
        <div className="otp">
          {digits.map((d, i) => (
            <input key={i} ref={(el) => { refs.current[i] = el; }} aria-label={`Chiffre ${i + 1}`}
              inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus(); }} />
          ))}
        </div>
        {seconds > 0 ? (
          <span className="muted" style={{ fontSize: 14 }}>Vous n'avez rien reçu ? Renvoyer le code dans <strong style={{ color: 'var(--ink)' }}>0:{String(seconds).padStart(2, '0')}</strong></span>
        ) : (
          <button className="btn outline" onClick={resend}>Renvoyer le code</button>
        )}
        {error && <p className="error">{error}</p>}
      </div>
      <div style={{ padding: '12px 24px 26px' }}>
        <button className="btn" disabled={digits.join('').length !== 6 || busy} onClick={verify}>
          {busy ? 'Vérification…' : 'Valider et continuer'}
        </button>
      </div>
    </div>
  );
}
