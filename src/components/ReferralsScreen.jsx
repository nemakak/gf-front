import { useState, useEffect, useRef, useMemo, useCallback } from 'react';

// Экран «Приглашай друзей» + 🎡 Колесо бонусов — один файл. Кладётся в src/components/ReferralsScreen.jsx
// Шрифт — Onest (классы sr-*), Unbounded больше не используется для текста.
// Тексты прогресса и баланса приходят с сервера (/api/referral/info). Вывод «50 → 5» из интерфейса убран: остался только обмен 10 → 1.

const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }); } catch { return ''; } };
const reqId = () => (crypto?.randomUUID?.() || `${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40).padEnd(8, '0');
const pluralRu = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; if (x > 10 && x < 20) return c; if (y > 1 && y < 5) return b; if (y === 1) return a; return c; };

function postJson(backend, path, body = {}) {
  return fetch(`${backend}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData: window.Telegram?.WebApp?.initData || '', ...body }),
  }).then((r) => r.json().then((d) => ({ ok: r.ok, ...d })));
}

// Модалка за подарок 5-го друга. reward = { text } (готовый текст с сервера)
export function ReferralRewardModal({ reward, onClose }) {
  if (!reward) return null;
  return (
    <div className="sr-overlay" onClick={onClose}>
      <div className="sr-modal" onClick={(e) => e.stopPropagation()}>
        <Confetti count={48} />
        <div style={{ position: 'relative', zIndex: 3 }}>
          <div className="sr-modal-emoji">🎁</div>
          <div className="sr-h1" style={{ fontSize: 22 }}>Подарок за друзей!</div>
          <p className="sr-text mt-2 mb-5">{reward.text}</p>
          <button onClick={onClose} className="sr-btn sr-btn-gold">Круто!</button>
        </div>
      </div>
    </div>
  );
}

export default function ReferralsScreen({ backend, user, info, onBack, onToast, onInfo, helpers, onOpenWheel }) {
  const { haptic, copyText, shareLink, makeRefLink } = helpers;
  const [items, setItems] = useState(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(null);
  const pendingId = useRef(null);                 // один requestId на одно «намерение»: повтор не спишет дважды

  const loadList = () => postJson(backend, '/api/referral/list')
    .then((d) => { if (d.success) setItems(d.items || []); else { setItems([]); setError(true); } })
    .catch(() => { setItems([]); setError(true); });
  useEffect(() => { loadList(); /* eslint-disable-next-line */ }, [backend]);

  const link = info?.link || makeRefLink(user?.tg_id);
  const N = info?.first_n ?? 5;
  const confirmed = info?.confirmed ?? info?.referralCount ?? 0;
  const bal = info?.bonus_balance ?? 0;
  const per = info?.bonuses_per_try ?? 10;
  const triesEq = Math.floor(bal / per);
  const total = (info?.referralCount || 0) + (info?.pendingReferrals || 0);
  const canC = !!info?.can_convert;

  const copy = async () => {
    haptic('medium');
    const ok = await copyText(link);
    try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(ok ? 'success' : 'error'); } catch {}
    onToast(ok ? '🔗 Ссылка скопирована' : 'Не удалось скопировать');
  };

  const openHistory = (force = false) => {
    if (history && !force) { setHistory(null); return; }
    postJson(backend, '/api/referral/withdraw_history').then((d) => setHistory(d.success ? d.items : [])).catch(() => setHistory([]));
  };

  const convert = async () => {
    if (busy) return;
    setBusy(true); haptic('medium');
    pendingId.current = pendingId.current || reqId();
    try {
      const d = await postJson(backend, '/api/referral/convert', { requestId: pendingId.current });
      if (d.success) {
        pendingId.current = null;
        if (d.info) onInfo(d.info);
        if (!d.duplicate) onToast(`✨ +${d.tries_added} ${pluralRu(d.tries_added, 'примерка', 'примерки', 'примерок')} на балансе`);
        try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success'); } catch {}
        if (history) openHistory(true);
      } else {
        pendingId.current = null;
        onToast(d.error || 'Не получилось');
        postJson(backend, '/api/referral/info').then((x) => x.success && onInfo(x)).catch(() => {});
      }
    } catch { onToast('Нет связи. Попробуй ещё раз'); }   // requestId сохраняем: повтор безопасен
    finally { setBusy(false); }
  };

  return (
    <main className="px-5 pt-5 pb-28 animate-fade-in sr-font">
      <button onClick={onBack} className="sr-back mb-4">← Назад</button>

      <div className="mb-4">
        <div className="sr-eyebrow mb-1">Бонусы</div>
        <h1 className="sr-h1">Приглашай друзей</h1>
        <p className="sr-text mt-1.5">Друг засчитывается после первой примерки. 10 бонусов = 1 примерка.</p>
      </div>

      {/* Баланс + обмен */}
      <div className={`${canC ? 'sr-panel-hot' : 'sr-panel'} p-4 mb-3`}>
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="sr-small" style={canC ? { color: '#f6d9b0' } : undefined}>Твои бонусы</div>
            <div className="sr-num" style={{ fontSize: 34, lineHeight: 1.05 }}>🪙 {bal}</div>
            <div className="sr-small mt-0.5">≈ {triesEq} {pluralRu(triesEq, 'примерка', 'примерки', 'примерок')}</div>
          </div>
          <button onClick={convert} disabled={!canC || busy} className="sr-btn sr-btn-gold sr-btn-sm" style={{ width: 'auto', padding: '12px 16px' }}>
            {busy ? 'Обмениваем…' : `${info?.convert_bonuses ?? 10} → ${info?.convert_tries ?? 1} примерка`}
          </button>
        </div>
        {!canC && info?.convert_hint && <div className="sr-small mt-2">{info.convert_hint}</div>}
        {info?.bonuses_expiring_soon > 0 && <div className="sr-small mt-1.5">⏳ {info.bonuses_expiring_soon} бонусов сгорят в ближайшие 7 дней</div>}
        <button onClick={() => { haptic('light'); openHistory(); }} className="sr-small mt-2.5" style={{ color: '#F7E2A6', textDecoration: 'underline', textUnderlineOffset: 3 }}>
          {history ? 'Скрыть историю' : 'История бонусов'}
        </button>
        {history && (
          <div className="mt-2 animate-fade-in">
            {history.length === 0 && <div className="sr-small text-center">Пока пусто</div>}
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between" style={{ padding: '7px 0', borderTop: '1px solid rgba(212,175,55,0.14)' }}>
                <div className="min-w-0">
                  <div className="sr-text truncate" style={{ color: '#FFF8E7', fontWeight: 600 }}>{h.label}</div>
                  <div className="sr-small">{fmtDate(h.created_at)}</div>
                </div>
                <div className="sr-num shrink-0 ml-3" style={{ fontSize: 15, color: h.amount > 0 ? '#F7E2A6' : '#B9B38C' }}>{h.amount > 0 ? '+' : ''}{h.amount}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Прогресс */}
      <div className="sr-panel p-4 mb-3">
        <div className="flex items-center justify-between mb-3">
          <div className="sr-h2">Прогресс</div>
          <div className="sr-num" style={{ fontSize: 15, color: '#F7E2A6' }}>{Math.min(confirmed, N)}/{N}</div>
        </div>
        <div className="flex items-center justify-between mb-3 px-0.5">
          {Array.from({ length: N }).map((_, i) => (<div key={i} className={`sr-dot ${i < confirmed ? 'sr-dot-on' : ''}`}>{i < confirmed ? '✓' : i + 1}</div>))}
        </div>
        <div className="sr-text">{info?.progress_text}</div>
        {info?.pendingReferrals > 0 && <div className="sr-small mt-1.5">⏳ Ждут первой примерки: {info.pendingReferrals}</div>}
      </div>

      {/* Колесо */}
      {onOpenWheel && (
        <button onClick={() => { haptic('medium'); onOpenWheel(); }} className="sr-panel-hot w-full flex items-center gap-3 p-3.5 mb-3 text-left active:scale-[0.99] transition">
          <span style={{ fontSize: 28 }}>🎡</span>
          <span className="flex-1">
            <span className="sr-h2 block">Колесо бонусов</span>
            <span className="sr-small block" style={{ color: '#f6d9b0' }}>Бесплатный спин каждый день · до 50 бонусов</span>
          </span>
          <span style={{ color: '#F7E2A6', fontSize: 20 }}>→</span>
        </button>
      )}

      {/* Как это работает */}
      <div className="sr-panel p-4 mb-3">
        <div className="sr-h2 mb-2.5">Как это работает</div>
        {[
          ['1', `Позови ${N} друзей — получи 1 примерку (${info?.first_reward_total ?? 10} бонусов)`],
          ['2', `За каждую примерку, которую купит друг, тебе +${info?.bonus_per_try ?? 3} бонуса`],
          ['3', `${per} бонусов = 1 примерка. Обменять можно в любой момент`],
        ].map(([n, t]) => (
          <div key={n} className="flex items-start gap-3" style={{ padding: '6px 0' }}>
            <span className="sr-row-ico" style={{ width: 26, height: 26, fontSize: 12, fontWeight: 800, borderRadius: 9, color: '#F7E2A6', fontFamily: 'Unbounded, sans-serif' }}>{n}</span>
            <span className="sr-text" style={{ paddingTop: 2 }}>{t}</span>
          </div>
        ))}
      </div>

      {/* Поделиться */}
      <div className="grid grid-cols-2 gap-2.5 mb-5">
        <button onClick={copy} className="sr-btn sr-btn-ruby">🔗 Скопировать</button>
        <button onClick={() => { haptic('medium'); shareLink(link); }} className="sr-btn sr-btn-ghost">📤 Отправить</button>
      </div>

      {/* Мои приглашения */}
      <div className="sr-eyebrow mb-2.5">Мои приглашения</div>
      {items === null ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 shimmer rounded-2xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="sr-panel text-center py-7 px-4">
          <div style={{ fontSize: 34 }} className="mb-2">👯‍♀️</div>
          <div className="sr-h2 mb-1">{error ? 'Не получилось загрузить' : 'Пока никого'}</div>
          <div className="sr-small">{error ? 'Проверь связь и зайди ещё раз' : `Позови ${N} друзей и получи примерку`}</div>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((it) => {
            const ok = it.status === 'confirmed';
            const gift = ok && it.reward_bonuses > 0;
            const name = it.first_name || 'Друг';
            return (
              <div key={it.invited_id} className="sr-panel flex items-center gap-3 p-3" style={{ borderRadius: 18 }}>
                {it.photo_url
                  ? <img src={it.photo_url} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" style={{ border: '1.5px solid rgba(212,175,55,0.5)' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  : <div className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center sr-num" style={{ background: 'rgba(212,175,55,0.12)', border: '1.5px solid rgba(212,175,55,0.5)', fontSize: 15, color: '#F7E2A6' }}>{name.slice(0, 1).toUpperCase()}</div>}
                <div className="flex-1 min-w-0">
                  <div className="sr-text truncate" style={{ color: '#FFF8E7', fontWeight: 700 }}>{gift ? '🎁' : ok ? '✅' : '👤'} {name}</div>
                  <div className="sr-small">{fmtDate(ok ? it.confirmed_at : it.created_at)} · {gift ? 'засчитан и принёс бонусы' : ok ? 'засчитан' : 'ещё не сделал примерку'}</div>
                </div>
                {gift && <div className="sr-num shrink-0" style={{ fontSize: 15, color: '#F7E2A6' }}>+{it.reward_bonuses}</div>}
              </div>
            );
          })}
        </div>
      )}
      <div className="sr-small mt-4">
        Приглашённых: {total}. Засчитано: {confirmed}. {confirmed < N ? `До подарка осталось ${N - confirmed}.` : 'Подарок за приглашения уже получен.'}
      </div>
    </main>
  );
}

// ============================================================
// 🎡 КОЛЕСО БОНУСОВ (раньше был отдельный файл WheelScreen.jsx)
// ============================================================
// ============================================================
// 🎡 Колесо бонусов. Кладётся в src/components/WheelScreen.jsx
// Секторы по часовой стрелке от указателя. Рядом с джекпотом 50 стоят «1» и «0» —
// когда выпадает 0 или 1, колесо сначала подкрадывается к краю сектора 50 и откатывается обратно.
// Это ТОЛЬКО анимация: приз приходит с сервера и никак от неё не зависит.
// ============================================================
// ---------- общее для колеса, рефералки и главной: запросы, кэш статуса, конфетти ----------
// Общие запросы к колесу + короткий кэш статуса (его читают плитка в каталоге и всплывающее напоминание)
export function wheelPost(backend, path, body = {}) {
  return fetch(`${backend}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData: window.Telegram?.WebApp?.initData || '', ...body }),
  }).then((r) => r.json().then((d) => ({ ok: r.ok, ...d })));
}

let cache = { at: 0, p: null };
export function getWheelStatus(backend, force = false) {
  if (!force && cache.p && Date.now() - cache.at < 30000) return cache.p;
  cache = {
    at: Date.now(),
    p: wheelPost(backend, '/api/wheel/info').then((d) => (d.success ? d : null)).catch(() => null),
  };
  return cache.p;
}
export function invalidateWheelStatus() { cache = { at: 0, p: null }; }

// Конфетти для модалок и колеса. Кладётся внутрь блока с position: relative.
const COLORS = ['#F7E2A6', '#D4AF37', '#C42B45', '#2E7A56', '#FFF3C4', '#F08A24'];

export function Confetti({ count = 36 }) {
  const items = useMemo(() => Array.from({ length: count }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.5,
    dur: 1.8 + Math.random() * 1.6,
    dx: (Math.random() - 0.5) * 120,
    rot: 360 + Math.random() * 540,
    bg: COLORS[i % COLORS.length],
    w: 6 + Math.random() * 5,
  })), [count]);
  return (
    <div className="sr-confetti" aria-hidden="true">
      {items.map((c, i) => (
        <i key={i} style={{ left: `${c.left}%`, width: c.w, background: c.bg, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, '--dx': `${c.dx}px`, '--rot': `${c.rot}deg` }} />
      ))}
    </div>
  );
}

const SECTORS = [1, 50, 0, 2, 5, 10];
const IDX = { 1: 0, 50: 1, 0: 2, 2: 3, 5: 4, 10: 5 };
const STYLE = {
  0:  { fill: '#2A3A33', text: '#9fb3a8', label: '0' },
  1:  { fill: '#E9C03F', text: '#3a2400', label: '1' },
  2:  { fill: '#F2AE2E', text: '#3a2200', label: '2' },
  5:  { fill: '#EE7F22', text: '#2e1200', label: '5' },
  10: { fill: '#C8321F', text: '#FFF1C8', label: '10' },
  50: { fill: 'url(#wGold)', text: '#4a2c00', label: '50' },
};
const SPIN_MS = 3800;
const SIZE = 300, CX = 150, CY = 150, R_OUT = 134, R_TXT = 96;

const polar = (r, deg) => { const a = (deg * Math.PI) / 180; return [CX + r * Math.sin(a), CY - r * Math.cos(a)]; };
const sectorPath = (i) => {
  const a0 = i * 60, a1 = (i + 1) * 60;
  const [x0, y0] = polar(R_OUT, a0), [x1, y1] = polar(R_OUT, a1);
  return `M ${CX} ${CY} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R_OUT} ${R_OUT} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
};

const bonusWord = (n) => pluralRu(n, 'бонус', 'бонуса', 'бонусов');
const triesWord = (n) => pluralRu(n, 'примерка', 'примерки', 'примерок');
const fmtAgo = (s) => (s < 60 ? 'только что' : s < 3600 ? `${Math.floor(s / 60)} мин назад` : s < 86400 ? `${Math.floor(s / 3600)} ч назад` : `${Math.floor(s / 86400)} дн назад`);
const pad = (n) => String(n).padStart(2, '0');
const hap = (t = 'light') => { try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {} };
const hapN = (t) => { try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(t); } catch {} };

// ---------- звук (Web Audio, без файлов) ----------
let actx = null;
function audio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    return actx;
  } catch { return null; }
}
function tone(freq, dur, type = 'sine', vol = 0.05, when = 0, slideTo = null) {
  const c = audio(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  const t0 = c.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
const sTick = () => tone(1100 + Math.random() * 120, 0.03, 'square', 0.025);
const sDing = () => { tone(1320, 0.5, 'sine', 0.07); tone(1980, 0.6, 'sine', 0.04, 0.06); };
const sPuff = () => tone(220, 0.28, 'triangle', 0.06, 0, 90);
const sFanfare = () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.38, 'sawtooth', 0.045, i * 0.12));

// ---------- тексты после спина (по ТЗ) ----------
function resultCopy(r) {
  if (r.is_jackpot) return { emoji: '👑', title: 'ДЖЕКПОТ!', text: `+${r.prize} ${bonusWord(r.prize)}! Ты сорвал банк!` };
  if (r.prize >= 10) return { emoji: '💥', title: `+${r.prize} бонусов!`, text: 'Это уже примерка!' };
  if (r.prize >= 5) return { emoji: '🔥', title: `+${r.prize} бонусов!`, text: 'Отличный спин!' };
  if (r.prize === 2) return { emoji: '😊', title: '+2 бонуса', text: 'Уже теплее!' };
  if (r.prize === 1) return { emoji: '🙂', title: '+1 бонус', text: 'Немного, но начало положено.' };
  if (r.is_almost) return { emoji: '😱', title: 'Почти джекпот!', text: 'Ещё чуть-чуть… Крутить ещё?' };
  return { emoji: '😔', title: 'Пусто', text: 'Но ты был близко! Попробуй ещё.' };
}

export function WheelScreen({ backend, user, onBack, onToast, onUserPatch, onInfo }) {
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [fast, setFast] = useState(false);          // лампочки мигают быстрее во время вращения
  const [sound, setSound] = useState(() => { try { return localStorage.getItem('sr_wheel_sound') !== '0'; } catch { return true; } });
  const [now, setNow] = useState(Date.now());
  const [feedI, setFeedI] = useState(0);
  const [admin, setAdmin] = useState(false);
  const [sim, setSim] = useState(null);
  const [testMode, setTestMode] = useState(false);
  const [history, setHistory] = useState(null);
  const rotorRef = useRef(null), wrapRef = useRef(null);
  const rotRef = useRef(0);
  const soundRef = useRef(sound); soundRef.current = sound;
  const timers = useRef([]);
  const exchangeId = useRef(null);

  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.current.push(t); return t; };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const load = useCallback(() => wheelPost(backend, '/api/wheel/info').then((d) => { if (d.success) setInfo(d); return d; }).catch(() => null), [backend]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!info?.feed?.length) return; const t = setInterval(() => setFeedI((i) => i + 1), 3500); return () => clearInterval(t); }, [info?.feed?.length]);

  const refreshReferral = () => fetch(`${backend}/api/referral/info`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData: window.Telegram?.WebApp?.initData || '' }),
  }).then((r) => r.json()).then((d) => { if (d.success) onInfo?.(d); }).catch(() => {});

  // ---------- вращение ----------
  const startTicks = () => {
    let t = 0, step = 45;
    while (t < SPIN_MS - 250) { later(() => { if (soundRef.current) sTick(); }, t); t += step; step *= 1.045; }
  };
  const rotateTo = (R, ms, ease) => {
    const el = rotorRef.current; if (!el) return;
    el.style.transition = `transform ${ms}ms ${ease}`;
    el.style.transform = `rotate(${R}deg)`;
    rotRef.current = R;
  };
  // θ — угол под указателем (от верха, по часовой). Чтобы под указателем оказался θ, колесо надо повернуть на -θ.
  const turnFor = (theta, extraTurns) => (Math.floor(rotRef.current / 360) + extraTurns) * 360 + ((360 - (theta % 360)) % 360);

  // Колесо начинает крутиться СРАЗУ по нажатию (не ждёт ответа сервера), а потом плавно тормозит на нужном призе
  const angleNow = () => {
    const el = rotorRef.current; if (!el) return rotRef.current;
    const m = getComputedStyle(el).transform;
    if (!m || m === 'none') return rotRef.current % 360;
    const v = m.match(/matrix\(([^)]+)\)/); if (!v) return rotRef.current % 360;
    const [a, b] = v[1].split(',').map(Number);
    return (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
  };
  const freeze = () => {
    const el = rotorRef.current; if (!el) return;
    const cur = angleNow();
    el.style.transition = 'none'; el.style.transform = `rotate(${cur}deg)`; rotRef.current = cur;
    void el.offsetWidth;
  };
  const preSpin = () => {
    const el = rotorRef.current; if (!el) return;
    el.style.transition = 'transform 30000ms linear';
    el.style.transform = `rotate(${rotRef.current + 360 * 40}deg)`;
    setFast(true);
  };

  const animate = (prize, almost) => new Promise((resolve) => {
    const i = IDX[prize];
    setFast(true);
    if (soundRef.current) startTicks();
    if (almost) {
      // этап 1: замираем у самой границы сектора 50; этап 2: откатываемся в свой сектор
      const nearEdge = i === 0 ? 60.8 : 119.2;              // «1» граничит с 50 в 60°, «0» — в 120°
      const settle = i === 0 ? 55 : 125;
      const R1 = turnFor(nearEdge, 4);
      rotateTo(R1, SPIN_MS, 'cubic-bezier(0.12, 0.62, 0.08, 1)');
      later(() => {
        setFast(false);
        later(() => { rotateTo(R1 + (nearEdge - settle), 900, 'cubic-bezier(0.4, 0, 0.2, 1)'); later(() => resolve(), 950); }, 650);
      }, SPIN_MS);
    } else {
      const theta = i * 60 + 30 + (Math.random() * 30 - 15);
      rotateTo(turnFor(theta, 4), SPIN_MS, 'cubic-bezier(0.12, 0.62, 0.08, 1)');
      later(() => {
        setFast(false);
        const w = wrapRef.current; if (w) { w.classList.remove('wheel-wobble'); void w.offsetWidth; w.classList.add('wheel-wobble'); }
        later(() => resolve(), 340);
      }, SPIN_MS);
    }
  });

  const finish = (r) => {
    const big = r.is_jackpot || r.prize >= 5;
    if (soundRef.current) { if (r.is_jackpot) sFanfare(); else if (r.prize > 0) sDing(); else sPuff(); }
    if (r.is_jackpot || r.prize >= 5) hapN('success'); else if (r.prize > 0) hapN('success'); else hapN('warning');
    if (r.is_jackpot) { hap('heavy'); }
    setResult({ ...r, big });
  };

  const spin = async (payWith) => {
    if (busy) return;
    if (soundRef.current) audio();                       // «будим» звук по жесту пользователя
    setBusy(true); setResult(null); hap('medium');
    preSpin();
    let d;
    try {
      d = testMode !== false && admin
        ? await wheelPost(backend, '/api/admin/wheel/force-spin', { prize: testMode })
        : await wheelPost(backend, '/api/wheel/spin', { pay_with: payWith });
    } catch { freeze(); setFast(false); onToast?.('Нет связи. Попробуй ещё раз'); setBusy(false); return; }
    if (!d.success) { freeze(); setFast(false); onToast?.(d.error || 'Не получилось'); hapN('error'); setBusy(false); load(); return; }
    freeze();
    await animate(d.prize, d.is_almost);
    if (d.info) setInfo(d.info);
    if (!d.test) {
      invalidateWheelStatus();
      if (typeof d.balance === 'number') onUserPatch?.({ balance: d.balance });
      refreshReferral();
    }
    finish(d);
    setBusy(false);
  };

  const primary = () => {
    if (!info) return;
    if (info.free_available) return spin('free');
    if (info.friend_available > 0) return spin('friend');
    if (!info.spins_left) return onToast?.('🎡 На сегодня спины закончились. Завтра — новый бесплатный!');
    if (info.paid_enabled && (info.can_buy_tries || info.can_buy_bonuses)) return onToast?.('🎡 Бесплатный спин уже был. Можно купить ещё один — кнопки ниже');
    onToast?.(`🎡 Следующий бесплатный спин через ${timer}. Позови друга — получишь спин сразу`);
  };

  const exchange = async () => {
    if (busy) return;
    hap('medium');
    exchangeId.current = exchangeId.current || reqId();
    try {
      const d = await wheelPost(backend, '/api/referral/convert', { requestId: exchangeId.current });
      if (d.success) {
        exchangeId.current = null;
        if (typeof d.balance === 'number') onUserPatch?.({ balance: d.balance });
        if (d.info) onInfo?.(d.info);
        if (!d.duplicate) onToast?.(`✨ +${d.tries_added} ${triesWord(d.tries_added)} на балансе`);
        hapN('success'); load();
      } else { exchangeId.current = null; onToast?.(d.error || 'Не получилось'); }
    } catch { onToast?.('Нет связи. Попробуй ещё раз'); }
  };

  const toggleSound = () => {
    const v = !sound; setSound(v);
    try { localStorage.setItem('sr_wheel_sound', v ? '1' : '0'); } catch {}
    if (v) { audio(); sTick(); }
  };

  // ---------- админ-панель (только is_admin) ----------
  useEffect(() => { if (info?.is_admin) setAdmin(true); }, [info?.is_admin]);
  const ask = (text) => (window.Telegram?.WebApp?.showConfirm ? new Promise((ok) => window.Telegram.WebApp.showConfirm(text, ok)) : Promise.resolve(window.confirm(text)));
  const runSim = async (n) => {
    if (!(await ask(`Прогнать ${n} спинов? В базу ничего не пишется.`))) return;
    const d = await wheelPost(backend, '/api/admin/wheel/simulate', { spins: n }).catch(() => null);
    if (d?.success) setSim(d); else onToast?.(d?.error || 'Ошибка');
  };
  const resetLimits = async () => {
    if (!(await ask('Сбросить свои суточные лимиты спинов?'))) return;
    const d = await wheelPost(backend, '/api/admin/wheel/reset-limits', {}).catch(() => null);
    if (d?.success) { onToast?.('Лимиты сброшены'); invalidateWheelStatus(); load(); } else onToast?.(d?.error || 'Ошибка');
  };
  const openHistory = () => {
    if (history) return setHistory(null);
    wheelPost(backend, '/api/wheel/history').then((d) => setHistory(d.success ? d.items : [])).catch(() => setHistory([]));
  };

  // ---------- производные ----------
  const msLeft = info ? Math.max(0, new Date(info.next_reset).getTime() - now) : 0;
  const timer = `${Math.floor(msLeft / 3600000)}:${pad(Math.floor(msLeft / 60000) % 60)}:${pad(Math.floor(msLeft / 1000) % 60)}`;
  const bonus = info?.bonus_balance ?? 0;
  const canEx = bonus >= 10;
  const wonTotal = info?.total_won_all_time ?? 0;
  const bulbs = useMemo(() => Array.from({ length: 18 }, (_, i) => { const [x, y] = polar(47.2 * SIZE / 100, i * 20); return { x: x / SIZE * 100, y: y / SIZE * 100, d: (i % 2) * 0.6 }; }), []);
  const hubLabel = busy ? '…' : info?.free_available ? 'КРУТИТЬ' : info?.friend_available > 0 ? 'ЗА ДРУГА' : 'СКОРО';
  const feed = info?.feed?.length ? info.feed[feedI % info.feed.length] : null;
  const jackpotRays = !!result?.is_jackpot;

  return (
    <main className="px-5 pt-5 pb-28 animate-fade-in sr-font wheel-page" style={{ minHeight: '100vh' }}>
      <div className="flex items-center justify-between mb-3">
        <button onClick={onBack} className="sr-back">← Назад</button>
        <button onClick={toggleSound} className="sr-back" aria-label="Звук" style={{ padding: '6px 11px' }}>{sound ? '🔊' : '🔇'}</button>
      </div>

      {testMode !== false && admin && (
        <div className="sr-text text-center mb-3" style={{ background: '#E8731A', color: '#2b1200', fontWeight: 800, borderRadius: 12, padding: '6px 10px' }}>🧪 ТЕСТОВЫЙ РЕЖИМ — приз выбран вручную, ничего не списывается</div>
      )}

      <div className="text-center mb-2">
        <div className="sr-eyebrow mb-1">Колесо бонусов</div>
        <h1 className="sr-h1">Крути — выигрывай</h1>
        <div className="sr-text mt-1">До <b className="sr-gold-text">50 бонусов</b> за один спин. 10 бонусов = 1 примерка</div>
      </div>

      {/* ---------- само колесо ---------- */}
      <div className="wheel-stage mt-5 mb-5">
        <div className="wheel-glow" />
        <div className={`wheel-rays ${jackpotRays ? 'wheel-rays-jackpot' : ''}`} />

        <div ref={wrapRef} style={{ position: 'absolute', inset: 0 }}>
          {/* золотой обод */}
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(from 0deg, #8a6a14, #F7E2A6, #B8901F, #FFF3C4, #8a6a14, #F7E2A6, #B8901F, #FFF3C4, #8a6a14)', boxShadow: '0 12px 40px rgba(0,0,0,0.6), 0 0 36px rgba(212,175,55,0.35)' }} />
          <div style={{ position: 'absolute', inset: '5.2%', borderRadius: '50%', background: '#2a0a10' }} />
          <div className={fast ? 'wheel-bulbs-fast' : ''} style={{ position: 'absolute', inset: 0 }}>
            {bulbs.map((b, i) => <span key={i} className="wheel-bulb" style={{ left: `${b.x}%`, top: `${b.y}%`, animationDelay: `${b.d}s` }} />)}
          </div>

          <div ref={rotorRef} className="wheel-rotor" style={{ inset: '6.5%' }}>
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" height="100%" style={{ display: 'block' }}>
              <defs>
                <linearGradient id="wGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#FFF3C4" /><stop offset="0.5" stopColor="#F0CF6A" /><stop offset="1" stopColor="#CFA32C" />
                </linearGradient>
                <radialGradient id="wShade" cx="50%" cy="50%" r="50%">
                  <stop offset="0.55" stopColor="rgba(0,0,0,0)" /><stop offset="1" stopColor="rgba(0,0,0,0.32)" />
                </radialGradient>
              </defs>
              {SECTORS.map((p, i) => (<path key={i} d={sectorPath(i)} fill={STYLE[p].fill} stroke="#3b0d16" strokeWidth="2" />))}
              {p50Rays()}
              <circle cx={CX} cy={CY} r={R_OUT} fill="url(#wShade)" />
              {SECTORS.map((p, i) => {
                const c = i * 60 + 30, [x, y] = polar(R_TXT, c);
                return (
                  <g key={`t${i}`} transform={`rotate(${c} ${x} ${y})`}>
                    {p === 50 && <text x={x} y={y - 22} textAnchor="middle" fontSize="20">👑</text>}
                    <text x={x} y={p === 50 ? y + 12 : y + 10} textAnchor="middle" fontFamily="Unbounded, sans-serif" fontWeight="700" fontSize={p >= 10 ? 22 : 26} fill={STYLE[p].text}>{STYLE[p].label}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* указатель */}
        <svg className="wheel-pointer wheel-pointer-shine" viewBox="0 0 34 44">
          <defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF3C4" /><stop offset="1" stopColor="#B8901F" /></linearGradient></defs>
          <path d="M17 42 L3 10 Q17 -4 31 10 Z" fill="url(#pg)" stroke="#6b4a08" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="17" cy="13" r="4" fill="#C42B45" stroke="#F7E2A6" strokeWidth="1.2" />
        </svg>

        <button className="wheel-hub" disabled={busy || !info} onClick={primary}>{hubLabel}</button>
      </div>

      {/* ---------- статус и кнопки ---------- */}
      {!info ? (
        <div className="sr-panel p-5 text-center sr-text">Загружаем колесо…</div>
      ) : (
        <>
          <div className="flex items-center justify-center gap-2 flex-wrap mb-3">
            <span className="sr-small">Спинов сегодня: <b style={{ color: '#FFF8E7' }}>{info.spins_today}/{info.max_spins_today}</b></span>
            {info.streak >= 3 && <span className="sr-streak">🔥 {info.streak >= 7 ? 'Неделя с колесом' : `${info.streak} дня подряд`}</span>}
          </div>

          {info.free_available ? (
            <button className="sr-btn sr-btn-ruby mb-3" disabled={busy} onClick={() => spin('free')}>🎡 Бесплатный спин</button>
          ) : (
            <div className="sr-panel p-3 mb-3 text-center sr-text">Бесплатный спин через <b style={{ color: '#F7E2A6' }}>{timer}</b></div>
          )}

          {info.friend_available > 0 && (
            <button className="sr-btn sr-btn-gold mb-3" disabled={busy} onClick={() => spin('friend')}>👥 Спин за друга · {info.friend_available}</button>
          )}

          {info.paid_enabled && !info.free_available && info.spins_left > 0 && (
            <div className="grid grid-cols-2 gap-2.5 mb-3">
              <button className="sr-btn sr-btn-ghost sr-btn-sm" disabled={busy || !info.can_buy_tries} onClick={() => spin('tries')}>Спин за 1 примерку</button>
              <button className="sr-btn sr-btn-ghost sr-btn-sm" disabled={busy || !info.can_buy_bonuses} onClick={() => spin('bonuses')}>Спин за 10 бонусов</button>
            </div>
          )}

          {info.friends_to_next_spin > 0 && (
            <div className="sr-small text-center mb-4">Пригласи ещё {info.friends_to_next_spin} {pluralRu(info.friends_to_next_spin, 'друга', 'друзей', 'друзей')} — получи +{info.friends_to_next_spin} {pluralRu(info.friends_to_next_spin, 'спин', 'спина', 'спинов')}</div>
          )}

          {/* ---------- бонусы и обмен ---------- */}
          <div className={`${canEx ? 'sr-panel-hot' : 'sr-panel'} p-4 mb-4`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="sr-small" style={{ color: canEx ? '#f6d9b0' : undefined }}>Твои бонусы</div>
                <div className="sr-num" style={{ fontSize: 28, lineHeight: 1.1 }}>🪙 {bonus}</div>
              </div>
              <button className="sr-btn sr-btn-gold sr-btn-sm" style={{ width: 'auto' }} disabled={!canEx || busy} onClick={exchange}>10 → 1 примерка</button>
            </div>
            {canEx
              ? <div className="sr-text sr-hint-pulse mt-2" style={{ color: '#FFE9B0' }}>У тебя уже есть на примерку! 🎉</div>
              : <div className="sr-small mt-2">Не хватает {10 - Math.max(0, bonus)} {bonusWord(10 - Math.max(0, bonus))} до обмена</div>}
            {wonTotal > 0 && <div className="sr-small mt-2">Ты уже выиграл {wonTotal} {bonusWord(wonTotal)} = {Math.floor(wonTotal / 10)} {triesWord(Math.floor(wonTotal / 10))}</div>}
            {info.monthly_won >= info.monthly_limit && <div className="sr-small mt-2">Месячный лимит с колеса ({info.monthly_limit}) достигнут — новые выигрыши не начисляются</div>}
          </div>

          {/* ---------- шансы ---------- */}
          <div className="sr-panel p-4 mb-4">
            <div className="sr-eyebrow mb-2">Шансы</div>
            <div className="grid grid-cols-3 gap-x-3 gap-y-1.5">
              {info.prizes.map((p) => (
                <div key={p.amount} className="sr-small" style={{ display: 'flex', justifyContent: 'space-between', color: p.amount === 50 ? '#F7E2A6' : undefined }}>
                  <span>{p.amount === 50 ? '👑 ' : ''}{p.amount}</span><b style={{ color: '#FFF8E7' }}>{p.chance}%</b>
                </div>
              ))}
            </div>
          </div>

          {/* ---------- соц. доказательство ---------- */}
          <div className="sr-panel p-4 mb-4">
            <div className="sr-text">Сегодня крутили: <b style={{ color: '#FFF8E7' }}>{info.today_winners_count}</b> {pluralRu(info.today_winners_count, 'человек', 'человека', 'человек')}. Выиграли: <b style={{ color: '#F7E2A6' }}>{info.today_won_total}</b> {bonusWord(info.today_won_total)}.</div>
            <div className="sr-small mt-1.5">
              {info.last_jackpot_days_ago == null ? 'Джекпот ещё никому не выпадал — стань первым!' : info.last_jackpot_days_ago === 0 ? 'Последний джекпот: сегодня!' : `Последний джекпот: ${info.last_jackpot_days_ago} ${pluralRu(info.last_jackpot_days_ago, 'день', 'дня', 'дней')} назад`}
            </div>
            {feed && (
              <div className="sr-ticker mt-2.5">
                <span key={feedI} className="sr-small" style={{ color: '#E9D79A' }}>🎉 Кто-то выиграл {feed.amount} {bonusWord(feed.amount)} · {fmtAgo(feed.ago_sec)}</span>
              </div>
            )}
          </div>

          <button onClick={openHistory} className="sr-small block mx-auto mb-2" style={{ color: '#F7E2A6', textDecoration: 'underline', textUnderlineOffset: 3 }}>{history ? 'Скрыть историю' : 'Мои последние спины'}</button>
          {history && (
            <div className="sr-panel p-3 mb-4 animate-fade-in">
              {history.length === 0 && <div className="sr-small text-center">Пока пусто</div>}
              {history.map((h) => (
                <div key={h.id} className="flex justify-between sr-small" style={{ padding: '5px 2px', borderBottom: '1px solid rgba(212,175,55,0.12)' }}>
                  <span>{new Date(h.created_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · {h.spin_type === 'daily' ? 'бесплатный' : h.spin_type === 'friend' ? 'за друга' : 'платный'}</span>
                  <b style={{ color: h.credited > 0 ? '#F7E2A6' : '#7f7a5c' }}>{h.credited > 0 ? `+${h.credited}` : '0'}</b>
                </div>
              ))}
            </div>
          )}

          {/* ---------- админ: тест ---------- */}
          {admin && (
            <div className="sr-panel p-4 mt-4" style={{ borderColor: '#E8731A' }}>
              <div className="sr-eyebrow mb-2" style={{ color: '#FFB066' }}>🧪 Админ · тест колеса</div>
              <div className="sr-small mb-2">Форс-спин: выбери приз — колесо остановится на нём, в базу ничего не пишется.</div>
              <div className="grid grid-cols-6 gap-1.5 mb-3">
                {SECTORS.slice().sort((a, b) => a - b).map((p) => (
                  <button key={p} disabled={busy} className={`sr-chip ${testMode === p ? 'sr-chip-on' : ''}`} style={{ justifyContent: 'center', padding: '8px 0' }}
                    onClick={() => setTestMode(testMode === p ? false : p)}>{p}</button>
                ))}
              </div>
              <button className="sr-btn sr-btn-ghost sr-btn-sm mb-2" disabled={busy || testMode === false} onClick={() => spin('free')}>Крутить выбранный приз</button>
              <div className="grid grid-cols-3 gap-1.5 mb-2">
                {[100, 1000, 10000].map((n) => <button key={n} className="sr-btn sr-btn-ghost sr-btn-sm" onClick={() => runSim(n)}>{n}</button>)}
              </div>
              <button className="sr-btn sr-btn-ghost sr-btn-sm" onClick={resetLimits}>Сбросить мои суточные лимиты</button>
              {sim && (
                <div className="sr-small mt-3">
                  <div style={{ color: '#FFF8E7' }}>{sim.spins} спинов · среднее {sim.avg} (ожид. {sim.expected_avg})</div>
                  {sim.distribution.map((x) => <div key={x.amount}>{x.amount}: {x.count} · {x.fact_pct}% (ожид. {x.expected_pct}%)</div>)}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ---------- модалка результата ---------- */}
      {result && (() => {
        const t = resultCopy(result);
        const left = info?.spins_left ?? 0;
        const canMore = !busy && left > 0 && (info?.free_available || info?.friend_available > 0 || info?.can_buy_tries || info?.can_buy_bonuses);
        return (
          <div className="sr-overlay" onClick={() => setResult(null)}>
            <div className={`sr-modal ${result.is_jackpot ? 'sr-modal-jackpot' : ''}`} onClick={(e) => e.stopPropagation()}>
              {(result.is_jackpot || result.prize >= 5) && <Confetti count={result.is_jackpot ? 70 : 36} />}
              <div style={{ position: 'relative', zIndex: 3 }}>
                <div className="sr-modal-emoji">{t.emoji}</div>
                <div className="sr-h1" style={{ fontSize: 24 }}>{t.title}</div>
                <div className="sr-text mt-1.5 mb-1">{t.text}</div>
                {result.capped && <div className="sr-small mb-1">Достигнут месячный лимит колеса — начислено {result.credited}</div>}
                {result.test && <div className="sr-small mb-1">Тестовый спин: ничего не начислено</div>}
                <div className="sr-small mb-4">Осталось спинов сегодня: {left}</div>
                <div className="flex flex-col gap-2">
                  {canMore && info?.free_available && <button className="sr-btn sr-btn-ruby" onClick={() => { setResult(null); later(() => spin('free'), 150); }}>Крутить ещё</button>}
                  {canMore && !info?.free_available && info?.friend_available > 0 && <button className="sr-btn sr-btn-ruby" onClick={() => { setResult(null); later(() => spin('friend'), 150); }}>Крутить за друга</button>}
                  {canMore && !info?.free_available && !(info?.friend_available > 0) && info?.can_buy_tries && <button className="sr-btn sr-btn-gold sr-btn-sm" onClick={() => { setResult(null); later(() => spin('tries'), 150); }}>Купить спин за 1 примерку</button>}
                  {canMore && !info?.free_available && !(info?.friend_available > 0) && info?.can_buy_bonuses && <button className="sr-btn sr-btn-ghost sr-btn-sm" onClick={() => { setResult(null); later(() => spin('bonuses'), 150); }}>Купить спин за 10 бонусов</button>}
                  <button className="sr-btn sr-btn-ghost sr-btn-sm" onClick={() => setResult(null)}>Закрыть</button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );

  // тонкие золотые лучи внутри сектора 50, чтобы он выделялся сильнее остальных
  function p50Rays() {
    const i = IDX[50], rays = [];
    for (let k = 1; k < 6; k++) { const a = i * 60 + k * 10, [x, y] = polar(R_OUT, a); rays.push(<line key={k} x1={CX} y1={CY} x2={x} y2={y} stroke="rgba(255,255,255,0.28)" strokeWidth="1" />); }
    return <g>{rays}</g>;
  }
}
