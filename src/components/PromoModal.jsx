import { useState } from 'react';

// Окно «Примерки закончились»: подписка → пригласить друга → промокод.
// Ставится ВМЕСТО старого PromoModal.jsx (полная замена файла).

function hap(t = 'light') { try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {} }

export default function PromoModal({ backend, onClose, onSuccess, onOpenSubs, onInvite }) {
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!code.trim() || busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(`${backend}/api/redeem-promo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: window.Telegram?.WebApp?.initData || '', code: code.trim() }),
      });
      const d = await r.json();
      if (d.success) onSuccess(d); else setError(d.error || 'Не получилось активировать');
    } catch { setError('Нет связи. Попробуй ещё раз'); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/75 flex items-center justify-center px-6" onClick={onClose}>
      <div className="relative w-full max-w-sm bg-card border border-accentSoft rounded-3xl p-6 text-center animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <div className="text-5xl mb-2 animate-float">🎄</div>
        <h2 className="text-lg font-btn font-bold text-title mb-1">Примерки закончились</h2>
        <p className="text-xs text-muted mb-5 font-btn">Выбери, как получить новые</p>

        {onOpenSubs && (
          <button
            onClick={() => { hap('medium'); onOpenSubs(); }}
            className="xmas-cta w-full py-4 rounded-2xl text-xs font-bold uppercase font-btn mb-2.5 active:scale-[0.98] transition"
          >
            💎 Оформить подписку
          </button>
        )}

        {onInvite && (
          <button
            onClick={() => { hap('medium'); onInvite(); }}
            className="w-full py-3.5 rounded-2xl border border-accentSoft text-accent text-xs font-bold font-btn mb-2.5 active:scale-[0.98] transition"
          >
            👥 Позвать друга и получать примерки
          </button>
        )}

        {!codeOpen ? (
          <button onClick={() => setCodeOpen(true)} className="w-full py-3 rounded-2xl border border-border2 text-muted2 text-xs font-btn active:scale-[0.98] transition">
            🎁 У меня есть промокод
          </button>
        ) : (
          <div className="animate-fade-in">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Промокод"
              className="w-full bg-bg text-title border border-border1 rounded-xl px-3 py-3 text-center uppercase outline-none font-btn"
            />
            {error && <p className="text-xs text-red-300 mt-2">{error}</p>}
            <button
              onClick={submit}
              disabled={busy || !code.trim()}
              className="w-full mt-2.5 py-3.5 rounded-2xl border border-accentSoft text-accent text-xs font-bold font-btn disabled:opacity-40"
            >
              {busy ? 'Проверяю…' : 'Активировать'}
            </button>
          </div>
        )}

        <button onClick={onClose} className="text-xs text-muted mt-4 font-btn">Позже</button>
      </div>
    </div>
  );
}
