import { useState } from 'react';

// Окно «Примерки закончились»: подписка → пригласить друга → колесо → промокод.
// Ставится ВМЕСТО старого PromoModal.jsx (полная замена файла). Пропс onOpenWheel необязательный.

function hap(t = 'light') { try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {} }

export default function PromoModal({ backend, onClose, onSuccess, onOpenSubs, onInvite, onOpenWheel }) {
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!code.trim() || busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(`${backend}/api/redeem-promo`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: window.Telegram?.WebApp?.initData || '', code: code.trim() }),
      });
      const d = await r.json();
      if (d.success) onSuccess(d); else setError(d.error || 'Не получилось активировать');
    } catch { setError('Нет связи. Попробуй ещё раз'); }
    finally { setBusy(false); }
  };

  return (
    <div className="sr-overlay" onClick={onClose}>
      <div className="sr-modal sr-font" onClick={(e) => e.stopPropagation()}>
        <div className="sr-modal-emoji">🎄</div>
        <div className="sr-h1" style={{ fontSize: 22 }}>Примерки закончились</div>
        <p className="sr-text mt-1.5 mb-5">Выбери, как получить новые</p>

        <div className="flex flex-col gap-2.5">
          {onOpenSubs && <button onClick={() => { hap('medium'); onOpenSubs(); }} className="sr-btn sr-btn-ruby">👑 Оформить подписку</button>}
          {onOpenWheel && <button onClick={() => { hap('medium'); onOpenWheel(); }} className="sr-btn sr-btn-gold">🎡 Крутить колесо бонусов</button>}
          {onInvite && <button onClick={() => { hap('medium'); onInvite(); }} className="sr-btn sr-btn-ghost">👥 Позвать друга</button>}

          {!codeOpen ? (
            <button onClick={() => setCodeOpen(true)} className="sr-btn sr-btn-ghost sr-btn-sm">🎁 У меня есть промокод</button>
          ) : (
            <div className="animate-fade-in">
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Промокод" className="sr-input" style={{ textAlign: 'center', textTransform: 'uppercase' }} />
              {error && <p className="sr-small mt-2" style={{ color: '#ffb4b4' }}>{error}</p>}
              <button onClick={submit} disabled={busy || !code.trim()} className="sr-btn sr-btn-gold sr-btn-sm mt-2.5">{busy ? 'Проверяю…' : 'Активировать'}</button>
            </div>
          )}
        </div>

        <button onClick={onClose} className="sr-small mt-4">Позже</button>
      </div>
    </div>
  );
}
