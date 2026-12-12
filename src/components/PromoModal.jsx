import { useState } from 'react';

export default function PromoModal({ backend, onClose, onSuccess }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!code.trim() || busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(`${backend}/api/redeem-promo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: window.Telegram?.WebApp?.initData || '', code: code.trim() }) });
      const d = await r.json();
      if (d.success) onSuccess(d); else setError(d.error || 'Не получилось активировать');
    } catch { setError('Нет связи. Попробуй ещё раз'); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center px-6" onClick={onClose}>
      <div className="w-full max-w-sm bg-card border border-accentSoft rounded-3xl p-6 text-center animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <div className="text-4xl mb-2">🎁</div>
        <h2 className="text-lg font-btn font-bold text-title mb-2">Примерки закончились</h2>
        <p className="text-xs text-muted mb-4">Введи промокод, и они появятся на балансе</p>
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Промокод" className="w-full bg-bg text-title border border-border1 rounded-xl px-3 py-3 text-center uppercase outline-none font-btn" />
        {error && <p className="text-xs text-red-300 mt-2">{error}</p>}
        <button onClick={submit} disabled={busy || !code.trim()} className="w-full mt-3 py-4 rounded-2xl bg-accent text-bg text-xs font-bold font-btn disabled:opacity-40">{busy ? 'Проверяю…' : 'Активировать'}</button>
        <button onClick={onClose} className="text-xs text-muted mt-3 font-btn">Позже</button>
      </div>
    </div>
  );
}
