import { useState, useEffect, useMemo } from 'react';

// ============================================================
// Новогодняя вкладка «Подписки» (изумруд · рубин · золото)
// Логика покупки/продления та же, что была — меняется только вид
// и добавлены: отсчёт до Нового года, цена за 1 примерку, бейджи
// «Хит» / «Самая выгодная», блок «Подарить подруге» и «Позови друга».
// ============================================================

const BACKEND = import.meta.env.VITE_BACKEND_URL || 'https://gf-backend-uc51.onrender.com';
const BUY_STARS_URL = 'https://buynstars.com/?ref=5wsgoi6fjrn2';

function hap(t = 'light') { try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {} }

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const formatDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

// ---------- отсчёт до Нового года (показывается только в декабре) ----------
function NewYearCountdown() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const d = new Date(now);
  if (d.getMonth() !== 11) return null; // не декабрь — не показываем

  const target = new Date(d.getFullYear() + 1, 0, 1).getTime();
  let diff = Math.max(0, target - now);
  const days = Math.floor(diff / 86400000); diff -= days * 86400000;
  const hours = Math.floor(diff / 3600000); diff -= hours * 3600000;
  const mins = Math.floor(diff / 60000); diff -= mins * 60000;
  const secs = Math.floor(diff / 1000);
  const pad = (n) => String(n).padStart(2, '0');

  const tiles = [
    { v: days, l: 'дн' },
    { v: pad(hours), l: 'ч' },
    { v: pad(mins), l: 'мин' },
    { v: pad(secs), l: 'сек' },
  ];

  return (
    <div className="mt-4">
      <div className="text-[10px] uppercase tracking-wider2 font-btn mb-2" style={{ color: '#F7E2A6' }}>
        До Нового года
      </div>
      <div className="grid grid-cols-4 gap-2">
        {tiles.map((t) => (
          <div key={t.l} className="rounded-xl py-2 text-center"
            style={{ background: 'rgba(4,26,18,0.65)', border: '1px solid rgba(212,175,55,0.45)' }}>
            <div className="text-lg font-btn font-bold" style={{ color: '#F7E2A6' }}>{t.v}</div>
            <div className="text-[9px] uppercase font-btn" style={{ color: '#C9A959' }}>{t.l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SubscriptionsXmas({ onBack, onBuy, subs = [], user, triesPrice = 10, onOpenGift, onOpenInvite }) {
  const [mySub, setMySub] = useState(null);
  const [loadingMy, setLoadingMy] = useState(true);
  const [confirmModal, setConfirmModal] = useState(null);

  // Текущая подписка юзера
  useEffect(() => {
    if (!user?.tg_id) { setLoadingMy(false); return; }
    setLoadingMy(true);
    fetch(`${BACKEND}/api/my-subscription`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: window.Telegram?.WebApp?.initData || '' }),
    })
      .then(r => r.json())
      .then(d => { if (d.success) setMySub(d.subscription); })
      .catch(() => {})
      .finally(() => setLoadingMy(false));
  }, [user?.tg_id]);

  const visible = useMemo(
    () => subs.filter(sub => !(sub.id === 'secret' && user?.secret_bought)),
    [subs, user?.secret_bought]
  );

  // Самая выгодная = минимальная цена за 1 примерку среди платных тарифов
  const bestId = useMemo(() => {
    let best = null, bestVal = Infinity;
    for (const s of visible) {
      if (s.id === 'secret' || !(s.tries > 0) || !(s.price > 0)) continue;
      const v = s.price / s.tries;
      if (v < bestVal) { bestVal = v; best = s.id; }
    }
    return best;
  }, [visible]);

  const handleBuy = (sub) => {
    hap('medium');
    if (mySub && mySub.id !== sub.id && mySub.tries_left > 0) {
      setConfirmModal({ sub, warning: { oldName: mySub.name, oldEmoji: mySub.emoji, oldTries: mySub.tries_left } });
      return;
    }
    onBuy(sub.id);
  };

  const confirmBuy = () => {
    if (!confirmModal) return;
    const id = confirmModal.sub.id;
    setConfirmModal(null);
    onBuy(id);
  };

  return (
    <main className="px-5 pt-6 pb-28 animate-fade-in">
      {/* Шапка */}
      <div className="flex items-center gap-3 mb-5">
        <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted">←</button>
        <div>
          <div className="xmas-eyebrow font-btn">Style Room</div>
          <div className="text-2xl font-btn font-bold">Подписки</div>
        </div>
      </div>

      {/* Праздничный блок */}
      <div className="relative mb-5 rounded-3xl overflow-hidden p-5 animate-slide-up"
        style={{
          background: 'linear-gradient(135deg, #0B3B2A 0%, #052218 50%, #5E0B18 100%)',
          border: '1px solid rgba(247,226,166,0.6)',
          boxShadow: '0 10px 36px rgba(0,0,0,0.5), 0 0 28px rgba(212,175,55,0.2)',
        }}>
        <span className="absolute text-[#F7E2A6] text-xs" style={{ top: 10, right: 18, animation: 'xmasTwinkle 3s ease-in-out infinite' }}>✦</span>
        <span className="absolute text-[#F7E2A6] text-[10px]" style={{ top: 34, right: 52, animation: 'xmasTwinkle 3s ease-in-out -1.2s infinite' }}>✧</span>
        <span className="absolute text-[#F7E2A6] text-xs" style={{ bottom: 12, right: 28, animation: 'xmasTwinkle 3s ease-in-out -2s infinite' }}>✦</span>
        <div className="flex items-center gap-3">
          <div className="text-4xl animate-float">🎄</div>
          <div>
            <div className="text-lg font-btn font-bold" style={{ color: '#F7E2A6' }}>Новогодние подписки</div>
            <div className="text-[11px] font-btn" style={{ color: '#F7F3E8' }}>Примеряй сколько хочешь — праздник длинный ✨</div>
          </div>
        </div>
        <NewYearCountdown />
      </div>

      {/* «Вы сейчас на подписке» */}
      {!loadingMy && mySub && (
        <div className="mb-5 rounded-3xl overflow-hidden animate-slide-up"
          style={{
            background: `linear-gradient(135deg, ${mySub.accent || '#D4AF37'}55 0%, #052218 70%)`,
            border: `1px solid ${mySub.accent || '#D4AF37'}`,
            boxShadow: `0 8px 30px ${(mySub.accent || '#D4AF37')}30`,
          }}>
          <div className="p-5">
            <div className="text-[10px] uppercase tracking-wider2 text-white/70 font-btn mb-2">✅ Вы сейчас на подписке</div>
            <div className="flex items-center gap-3 mb-4">
              <div className="text-4xl">{mySub.emoji}</div>
              <div className="flex-1">
                <div className="text-xl font-btn font-bold text-white">{mySub.name}</div>
                <div className="text-xs text-white/80 font-btn">💎 Подписка на месяц · до {formatDate(mySub.expires_at)}</div>
              </div>
            </div>

            <div className="mb-3">
              <div className="flex justify-between text-[11px] text-white/90 font-btn mb-1.5">
                <span>Примерок осталось</span>
                <span className="font-bold">{mySub.tries_left} / {mySub.tries_total}</span>
              </div>
              <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${mySub.tries_total > 0 ? (mySub.tries_left / mySub.tries_total) * 100 : 0}%`,
                    background: mySub.accent || '#D4AF37',
                  }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-black/30 rounded-xl px-3 py-2">
                <div className="text-[9px] uppercase text-white/60 font-btn">Осталось</div>
                <div className="text-sm font-btn font-bold text-white">{mySub.days_left} дн.</div>
              </div>
              <div className="bg-black/30 rounded-xl px-3 py-2">
                <div className="text-[9px] uppercase text-white/60 font-btn">Примерок</div>
                <div className="text-sm font-btn font-bold text-white">{mySub.tries_left}</div>
              </div>
            </div>

            {mySub.days_left <= 3 && mySub.days_left > 0 && (
              <div className="mt-3 rounded-xl bg-red-500/20 border border-red-500/40 p-3 flex items-start gap-2">
                <span className="text-base">⏰</span>
                <div className="flex-1">
                  <div className="text-[11px] font-btn font-bold text-red-300">
                    Заканчивается через {mySub.days_left} {mySub.days_left === 1 ? 'день' : 'дня'}
                  </div>
                  <div className="text-[10px] text-white/70 font-btn mt-0.5">Продли подписку, чтобы сохранить доступ</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Тарифы */}
      <div className="space-y-4 mb-6">
        {visible.map((sub, idx) => {
          const isSecret = sub.id === 'secret';
          const isActive = mySub && mySub.id === sub.id;
          const accent = sub.accent || '#D4AF37';
          const perTry = sub.tries > 0 && sub.price > 0 ? sub.price / sub.tries : null;
          const discount = perTry && triesPrice > 0 ? Math.round((1 - perTry / triesPrice) * 100) : 0;
          const byPiece = sub.tries > 0 ? sub.tries * triesPrice : 0;
          const economy = byPiece - sub.price;
          const isBest = sub.id === bestId;
          const isHit = sub.id === 'medium';
          const per = sub.duration_days > 0 ? '/мес' : '';
          const features = Array.isArray(sub.features) ? sub.features : [];

          return (
            <div key={sub.id} className="relative rounded-3xl p-5 animate-slide-up"
              style={{
                animationDelay: `${idx * 0.07}s`,
                background: `linear-gradient(160deg, ${accent}22 0%, rgba(5,34,24,0.92) 55%)`,
                border: `1px solid ${isBest || isHit ? '#F7E2A6' : accent + '70'}`,
                boxShadow: isBest || isHit ? `0 0 30px ${accent}40, 0 8px 30px rgba(0,0,0,0.45)` : '0 8px 26px rgba(0,0,0,0.4)',
              }}>

              {/* Бейджи */}
              <div className="absolute -top-2.5 right-4 flex gap-1.5">
                {isActive && <span className="px-2 py-0.5 rounded-full text-[9px] uppercase font-btn font-bold bg-[#F7E2A6] text-[#041A12]">Активна</span>}
                {!isActive && isBest && <span className="px-2.5 py-0.5 rounded-full text-[9px] uppercase font-btn font-bold" style={{ background: 'linear-gradient(135deg,#8F1426,#5E0B18)', color: '#F7E2A6', border: '1px solid #F7E2A6' }}>💰 Самая выгодная</span>}
                {!isActive && !isBest && isHit && <span className="px-2.5 py-0.5 rounded-full text-[9px] uppercase font-btn font-bold" style={{ background: 'linear-gradient(135deg,#8F1426,#5E0B18)', color: '#F7E2A6', border: '1px solid #F7E2A6' }}>🔥 Хит</span>}
              </div>

              {/* Верх карточки */}
              <div className="flex items-center gap-4 mb-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl ${isSecret ? 'animate-pulse-glow' : ''}`}
                  style={{ background: `${accent}22`, border: `1px solid ${accent}66` }}>
                  {sub.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  {sub.subtitle && <div className="text-[10px] uppercase font-btn mb-0.5" style={{ color: accent }}>{sub.subtitle}</div>}
                  <div className="text-lg font-btn font-bold leading-tight">{sub.name}</div>
                  <div className="flex items-baseline gap-2 mt-1 font-btn">
                    {sub.price_old > 0 && <span className="text-xs text-muted line-through">{sub.price_old}⭐️</span>}
                    <span className="text-xl font-bold" style={{ color: '#F7E2A6' }}>{sub.price}⭐️</span>
                    {per && <span className="text-[11px] text-muted">{per}</span>}
                  </div>
                </div>
              </div>

              {/* Цена за примерку */}
              {!isSecret && perTry && (
                <div className="mb-4 flex items-center justify-between rounded-xl px-3 py-2.5"
                  style={{ background: 'rgba(4,26,18,0.6)', border: '1px solid rgba(212,175,55,0.3)' }}>
                  <div className="text-[11px] font-btn text-title">
                    {sub.tries} примерок · <b style={{ color: '#F7E2A6' }}>{perTry.toFixed(1).replace('.0', '')}⭐️</b> за примерку
                  </div>
                  {discount > 0 && (
                    <div className="text-[10px] font-btn font-bold px-2 py-0.5 rounded-full" style={{ background: '#1F8A5F33', color: '#7EE0B0', border: '1px solid #1F8A5F88' }}>
                      −{discount}%
                    </div>
                  )}
                </div>
              )}

              {!isSecret && economy > 0 && (
                <div className="mb-4 text-[11px] font-btn text-muted2">
                  Поштучно было бы <span className="line-through text-muted">{byPiece}⭐️</span> — экономишь <b style={{ color: '#7EE0B0' }}>{economy}⭐️</b>
                </div>
              )}

              {isSecret && (
                <div className="text-xs text-muted mb-4 italic font-btn">Секретное предложение. Внутри — сюрприз 🎁</div>
              )}

              {/* Что входит */}
              {!isSecret && features.length > 0 && (
                <ul className="space-y-2.5 mb-5">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-start gap-3 text-xs font-btn">
                      <span>{f.icon}</span>
                      <span className="text-title">{f.text}</span>
                    </li>
                  ))}
                </ul>
              )}

              <button
                onClick={() => handleBuy(sub)}
                className="xmas-cta w-full py-4 rounded-2xl text-xs font-bold uppercase active:scale-[0.98] transition font-btn mb-2"
              >
                {isActive ? `💎 Продлить за ${sub.price}⭐️${per}` : `🎁 Оформить за ${sub.price}⭐️${per}`}
              </button>

              <a href={BUY_STARS_URL} target="_blank" rel="noreferrer"
                className="block w-full text-center border border-border2 text-muted2 py-3 rounded-2xl text-[11px] font-btn uppercase active:scale-95">
                💰 Купить звёзды
              </a>
            </div>
          );
        })}
      </div>

      {/* Подарок */}
      {onOpenGift && (
        <button onClick={() => { hap('medium'); onOpenGift(); }}
          className="w-full mb-3 rounded-3xl p-4 flex items-center gap-4 text-left active:scale-[0.99] transition"
          style={{
            background: 'linear-gradient(135deg, #5E0B18 0%, #4A0711 100%)',
            border: '1px solid rgba(247,226,166,0.6)',
            boxShadow: '0 6px 22px rgba(143,20,38,0.4)',
          }}>
          <div className="text-4xl animate-float">🎁</div>
          <div className="flex-1">
            <div className="text-sm font-btn font-bold" style={{ color: '#F7E2A6' }}>Подарить подруге</div>
            <div className="text-[11px] font-btn text-white/80">Новогодний подарок: отправь ей примерки по ссылке</div>
          </div>
          <div style={{ color: '#F7E2A6' }} className="text-xl">→</div>
        </button>
      )}

      {/* Бесплатно за друга */}
      {onOpenInvite && (
        <button onClick={() => { hap('light'); onOpenInvite(); }}
          className="w-full rounded-2xl px-4 py-3.5 flex items-center gap-3 text-left active:scale-[0.99] transition border border-border2 bg-bgSoft">
          <span className="text-xl">👥</span>
          <span className="flex-1 text-[11px] font-btn text-muted2">Не хочешь платить? Позови друга и получи примерку бесплатно</span>
          <span className="text-accent">→</span>
        </button>
      )}

      {/* Подтверждение смены подписки */}
      {confirmModal && (
        <div className="fixed inset-0 bg-black/80 z-[70] flex items-center justify-center p-5 animate-fade-in" onClick={() => setConfirmModal(null)}>
          <div className="bg-card border border-border2 rounded-3xl p-6 max-w-sm w-full animate-scale-in" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-5">
              <div className="text-4xl mb-3">⚠️</div>
              <div className="text-lg font-btn font-bold mb-2">Перейти на {confirmModal.sub.name}?</div>
              <div className="text-xs text-muted leading-relaxed font-btn">
                У вас активна подписка <b className="text-accent">{confirmModal.warning.oldEmoji} {confirmModal.warning.oldName}</b> с{' '}
                <b className="text-accent">{confirmModal.warning.oldTries} примерками</b>.
                <br /><br />
                При переходе на <b>{confirmModal.sub.name}</b> неиспользованные примерки сгорят.
              </div>
            </div>
            <button onClick={confirmBuy} className="xmas-cta w-full py-3.5 rounded-2xl text-xs font-bold uppercase font-btn mb-2">Продолжить</button>
            <button onClick={() => setConfirmModal(null)} className="w-full py-3 rounded-2xl text-xs font-btn text-muted border border-border2">Отмена</button>
          </div>
        </div>
      )}
    </main>
  );
}
