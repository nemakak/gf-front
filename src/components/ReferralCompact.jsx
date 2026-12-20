import { useState } from 'react';

// Компактное «спрятанное» окошко приглашений на главном экране.
// Свёрнуто в тонкую строку, раскрывается по нажатию.

function hap(t = 'light') { try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {} }

function pluralRu(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export default function ReferralCompact({ info, onInvite, onOpen }) {
  const [open, setOpen] = useState(false);
  if (!info) return null; // гость или данные ещё не загрузились

  const count = info.referralCount || 0;
  const left = info.remainingToMilestone ?? 10;
  const done = 10 - left;
  const pct = Math.max(0, Math.min(100, (done / 10) * 100));

  return (
    <div className="w-full mb-4 rounded-2xl border border-border1 bg-card overflow-hidden">
      <button
        onClick={() => { hap('light'); setOpen(o => !o); }}
        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 active:scale-[0.99] transition"
      >
        <span className="text-base">👥</span>
        <span className="flex-1 text-left text-[11px] font-btn text-muted2">
          Позови друга — получи примерку
        </span>
        <span
          className="text-accent text-sm transition-transform duration-300"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >⌄</span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 animate-fade-in">
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <div className="text-xl font-btn font-bold text-title">{count}</div>
              <div className="text-[10px] uppercase text-muted font-btn">Приглашено</div>
            </div>
            <div>
              <div className="text-xl font-btn font-bold text-title">{info.earnedTries || 0}</div>
              <div className="text-[10px] uppercase text-muted font-btn">Заработано примерок</div>
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-bg overflow-hidden mb-1.5" style={{ border: '1px solid rgba(212,175,55,0.3)' }}>
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: 'linear-gradient(90deg,#C9A959,#F7E2A6)' }} />
          </div>
          <div className="text-[11px] text-muted2 font-btn mb-1">
            До +{info.milestoneReward} примерок: осталось {left} {pluralRu(left, 'человек', 'человека', 'человек')}
          </div>
          {count < info.firstN && (
            <div className="text-[10px] text-muted font-btn mb-1">
              Каждый из первых {info.firstN} друзей — ещё +{info.firstReward} примерка
            </div>
          )}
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
