import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FooterBar, Loading, TopBar } from '../../components/Layout';
import { Icon } from '../../components/Icon';
import { PAYMENT_METHODS } from '../../config';
import { mad } from '../../lib/format';
import { errorMessage, supabase } from '../../lib/supabase';
import type { Quote } from '../../lib/types';

// Le paiement par carte (CMI) n'est pas encore branché : voir README, section « Paiement CMI ».
const CARD_ENABLED = false;

export default function Paiement() {
  const { id, kind } = useParams();
  const navigate = useNavigate();
  const isDeposit = kind !== 'balance';
  const [quote, setQuote] = useState<Quote | null>(null);
  const methods = isDeposit ? PAYMENT_METHODS : [...PAYMENT_METHODS, { id: 'especes', label: 'Espèces au maalem', sub: 'Le maalem confirme la réception' }];
  const [method, setMethod] = useState(CARD_ENABLED ? 'carte' : 'cashplus');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    supabase.from('quotes').select('*').eq('request_id', id!).maybeSingle().then(({ data }) => setQuote((data as Quote) ?? null));
  }, [id]);

  if (!quote) return <Loading />;
  const amount = isDeposit ? quote.deposit_mad : quote.total_mad - quote.deposit_mad;

  async function pay() {
    setError('');
    setBusy(true);
    const { error } = await supabase.rpc('create_payment', { p_request: id, p_kind: isDeposit ? 'deposit' : 'balance', p_method: method });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    setDone(true);
  }

  if (done) {
    return (
      <div className="screen">
        <div className="content" style={{ padding: '56px 24px 24px', gap: 18 }}>
          <div style={{ width: 72, height: 72, borderRadius: 22, background: 'var(--green-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={34} color="var(--green)" width={2.4} />
          </div>
          <h1 style={{ fontSize: 28 }}>Paiement enregistré</h1>
          <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>
            {method === 'cashplus' && `Présentez-vous dans une agence Cash Plus ou Wafacash pour régler ${mad(amount)}. `}
            {method === 'virement' && `Effectuez un virement de ${mad(amount)} vers le compte Maalem indiqué par l’équipe. `}
            {method === 'especes' && `Remettez ${mad(amount)} au maalem. `}
            Vous serez prévenu dès que le paiement sera confirmé.
          </p>
        </div>
        <FooterBar><Link to={`/demandes/${id}`} className="btn">Suivre ma demande</Link></FooterBar>
      </div>
    );
  }

  return (
    <div className="screen">
      <TopBar title={isDeposit ? 'Payer l’acompte' : 'Payer le solde'} back={`/demandes/${id}`} />
      <div className="content">
        <div className="hero" style={{ alignItems: 'center', borderRadius: 18, padding: '22px 16px', gap: 6 }}>
          <span className="muted small">{isDeposit ? 'Acompte de 30 % à régler maintenant' : 'Solde à régler'}</span>
          <span style={{ fontFamily: 'Outfit, sans-serif', fontSize: 40, fontWeight: 700 }}>{mad(amount)}</span>
          <span className="muted small">sur un total de {mad(quote.total_mad)}</span>
        </div>

        <div className="field" style={{ fontSize: 15 }}>
          Moyen de paiement
          {methods.map((m) => {
            const disabled = m.id === 'carte' && !CARD_ENABLED;
            return (
              <button key={m.id} disabled={disabled} onClick={() => setMethod(m.id)}
                style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 64, padding: '12px 14px', borderRadius: 14, background: '#fff', textAlign: 'left', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.55 : 1, border: method === m.id ? '2px solid var(--green)' : '1px solid var(--field)' }}>
                <span style={{ flexShrink: 0, width: 20, height: 20, borderRadius: 10, border: method === m.id ? '6px solid var(--green)' : '2px solid #9AA19D' }} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontWeight: 600 }}>{m.label}</span>
                  <span className="small muted" style={{ fontWeight: 400 }}>{m.sub}</span>
                </span>
              </button>
            );
          })}
        </div>
        {isDeposit && <span className="small muted" style={{ lineHeight: 1.5 }}>L'acompte est remboursé si le maalem annule.</span>}
        {error && <p className="error">{error}</p>}
      </div>
      <FooterBar>
        <button className="btn secondary" style={{ flex: 1 }} onClick={() => navigate(`/demandes/${id}`)}>Retour</button>
        <button className="btn" style={{ flex: 2 }} disabled={busy} onClick={pay}><Icon name="lock" size={18} /> Payer {mad(amount)}</button>
      </FooterBar>
    </div>
  );
}
