import { useState } from 'react';

// Компактное «спрятанное» окошко приглашений на главном экране (бонусная механика).
// Свёрнуто в тонкую строку, раскрывается по нажатию. Тексты — с сервера (progress_text, balance_text).

function hap(t = 'light') { try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {} }

export default function ReferralCompact({ info, onInvite, onOpen }) {
  const [open, setOpen] = useState(false);
  if (!info) return null; // гость или данные ещё не загрузились

  const N = info.first_n ?? 5;
  const confirmed = info.confirmed ?? info.referralCount ?? 0;

  return (
    <div className="w-full mb-4 rounded-2xl border border-border1 bg-card overflow-hidden">
      <button
        onClick={() => { hap('light'); setOpen((o) => !o); }}
        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 active:scale-[0.99] transition"
      >
        <span className="text-base">👥</span>
        <span className="flex-1 text-left text-[11px] font-btn text-muted2">
          Позови {N} друзей — получи примерку
        </span>
        <span className="text-[10px] font-btn font-bold text-accent">{Math.min(confirmed, N)}/{N}</span>
        <span
          className="text-accent text-sm transition-transform duration-300"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >⌄</span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 animate-fade-in">
          <div className="flex items-center gap-2 mb-2.5">
            {Array.from({ length: N }).map((_, i) => (
              <div key={i} className={`flex-1 h-1.5 rounded-full ${i < confirmed ? 'bg-accent' : 'bg-bgSoft border border-border2'}`} />
            ))}
          </div>
          <div className="text-[11px] text-muted2 font-btn mb-2 leading-relaxed">{info.progress_text}</div>
          <div className="text-[10px] text-muted font-btn mb-1">💎 {info.balance_text}</div>
          <div className="text-[10px] text-muted font-btn mb-1">
            💸 За каждую примерку, которую купит друг, тебе +{info.bonus_per_try ?? 3} бонуса
          </div>
          {info.pendingReferrals > 0 && (
            <div className="text-[10px] text-muted font-btn mb-1">⏳ Ждут первой примерки: {info.pendingReferrals}</div>
          )}

          <div className="grid grid-cols-[1fr_auto] gap-2 mt-3">
            <button
              onClick={() => { hap('medium'); onInvite(); }}
              className="xmas-cta py-3 rounded-2xl text-xs font-bold uppercase active:scale-[0.98] transition font-btn"
            >
              👥 Пригласить друга
            </button>
            <button
              onClick={() => { hap('light'); onOpen(); }}
              className="px-4 py-3 rounded-2xl border border-border2 text-accent text-[11px] font-btn active:scale-95 transition"
            >
              Мои →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
