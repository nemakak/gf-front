import { useState, useEffect, useRef, useMemo, useCallback } from 'react';

// ============================================================================
// 🎡 Колесо бонусов — src/components/WheelScreen.jsx (полностью новый компонент, раньше жил внутри ReferralsScreen.jsx)
//
// СИСТЕМА КООРДИНАТ (везде в этом файле и на сервере, wheel.js → SECTORS):
//   • углы в градусах, отсчёт ПО ЧАСОВОЙ СТРЕЛКЕ от 12 часов (θ = 0 — верх колеса);
//   • сектор i занимает [i·60°, (i+1)·60°) в системе самого колеса (до поворота): SECTORS = [1, 50, 0, 2, 5, 10];
//   • указатель неподвижен сверху (12 часов; в математической системе с осью y вверх это −90° / 270°);
//   • колесо повёрнуто на R° по часовой (CSS rotate(R)) → под указателем сектор с углом θ = (−R) mod 360.
//   Чтобы под указателем оказался угол θ, нужно R ≡ −θ (mod 360).
//
// ЧЕСТНОСТЬ: приз выбирает ТОЛЬКО сервер. Колесо НЕ крутится, пока не пришёл ответ POST /api/wheel/spin.
//   Один клик = один запрос = одна анимация = одна остановка. Ошибка/лимит/бан → колесо стоит, кнопка разблокирована, тост.
//   Джекпот 👑50 нарисован, но сервер его никогда не выдаёт (вес 0). Проценты шансов пользователю не показываются.
// ============================================================================

// ---------- общее: запросы, кэш статуса, конфетти (импортируют App.jsx и ReferralsScreen.jsx) ----------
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
  cache = { at: Date.now(), p: wheelPost(backend, '/api/wheel/info').then((d) => (d.success ? d : null)).catch(() => null) };
  return cache.p;
}
export function invalidateWheelStatus() { cache = { at: 0, p: null }; }

const COLORS = ['#F7E2A6', '#D4AF37', '#C42B45', '#2E7A56', '#FFF3C4', '#F08A24'];
export function Confetti({ count = 36 }) {
  const items = useMemo(() => Array.from({ length: count }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 0.5, dur: 1.8 + Math.random() * 1.6,
    dx: (Math.random() - 0.5) * 120, rot: 360 + Math.random() * 540, bg: COLORS[i % COLORS.length], w: 6 + Math.random() * 5,
  })), [count]);
  return (
    <div className="sr-confetti" aria-hidden="true">
      {items.map((c, i) => (
        <i key={i} style={{ left: `${c.left}%`, width: c.w, background: c.bg, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, '--dx': `${c.dx}px`, '--rot': `${c.rot}deg` }} />
      ))}
    </div>
  );
}

// ---------- математика колеса (чистые функции) ----------
export const SECTORS = [1, 50, 0, 2, 5, 10];       // ДОЛЖНО совпадать с WHEEL_CONFIG.SECTORS в wheel.js
export const JACKPOT = 50;
const SEC = 360 / SECTORS.length;                  // 60°
export const norm = (a) => ((a % 360) + 360) % 360;

// Сектор под указателем при повороте колеса на R° (по часовой)
export const prizeUnderPointer = (R) => SECTORS[Math.floor(norm(-R) / SEC)];

// θ — угол колеса, который должен оказаться под указателем.
//  • обычный приз: центр сектора ± jitter (jitter ∈ [−20°, 20°]);
//  • near-miss: указатель стоит ВНУТРИ сектора приза, в 2–4° от границы с золотым сектором 50
//    (знак near_miss_offset_deg с сервера случаен, значение — только модуль; призы, чей сектор не граничит с 50, near-miss не получают).
export function targetTheta(prize, { nearMiss = false, offsetDeg = 0, jitter = 0 } = {}) {
  const i = SECTORS.indexOf(prize);
  if (i < 0) return 30;
  if (nearMiss) {
    const j = SECTORS.indexOf(JACKPOT), n = SECTORS.length;
    const mag = Math.min(4, Math.max(2, Math.abs(Number(offsetDeg)) || 3));
    if ((i + 1) % n === j) return (i + 1) * SEC - mag;     // 50 идёт сразу после сектора: граница на его конце
    if ((i - 1 + n) % n === j) return i * SEC + mag;       // 50 стоит перед сектором: граница на его начале
  }
  return i * SEC + SEC / 2 + Math.max(-20, Math.min(20, jitter));
}

// Финальный угол = текущий + turns·360 + доворот до θ (доворот 0..360, учитывает near-miss через θ)
export function finalAngle(current, theta, turns) {
  const delta = norm(norm(-theta) - norm(current));
  return current + turns * 360 + delta;
}

// Плавное затухание: короткий разгон (скорость растёт от 0, без рывка) + easeOutCubic без разрыва по скорости
const T_ACC = 0.06;
const E_ACC = (1.5 * T_ACC) / (1 + 0.5 * T_ACC);
export function easeSpin(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < T_ACC) { const v = (3 * (1 - E_ACC)) / (1 - T_ACC); return 0.5 * v * t * t / T_ACC; }
  const s = (t - T_ACC) / (1 - T_ACC);
  return E_ACC + (1 - E_ACC) * (1 - Math.pow(1 - s, 3));
}

// ---------- утилиты ----------
const pluralRu = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; if (x > 10 && x < 20) return c; if (y > 1 && y < 5) return b; if (y === 1) return a; return c; };
const bonusWord = (n) => pluralRu(n, 'бонус', 'бонуса', 'бонусов');
const triesWord = (n) => pluralRu(n, 'примерка', 'примерки', 'примерок');
const fmtAgo = (s) => (s < 60 ? 'только что' : s < 3600 ? `${Math.floor(s / 60)} мин назад` : s < 86400 ? `${Math.floor(s / 3600)} ч назад` : `${Math.floor(s / 86400)} дн назад`);
const pad = (n) => String(n).padStart(2, '0');
const hap = (t = 'light') => { try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {} };
const hapN = (t) => { try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(t); } catch {} };
const reqId = () => (crypto?.randomUUID?.() || `${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40).padEnd(8, '0');
const rnd = (a, b) => a + Math.random() * (b - a);
const ask = (text) => (window.Telegram?.WebApp?.showConfirm ? new Promise((ok) => window.Telegram.WebApp.showConfirm(text, ok)) : Promise.resolve(window.confirm(text)));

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
  const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
const sTick = () => tone(1100 + Math.random() * 120, 0.03, 'square', 0.02);
const sDing = () => { tone(1320, 0.5, 'sine', 0.07); tone(1980, 0.6, 'sine', 0.04, 0.06); };
const sPuff = () => tone(220, 0.28, 'triangle', 0.05, 0, 90);
const sFanfare = () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.38, 'sawtooth', 0.04, i * 0.12));

// ---------- оформление колеса ----------
const CX = 150, CY = 150, R_OUT = 148, R_TXT = 98;
const SECTOR_STYLE = {
  0:  { fill: '#0b2e24', text: '#7fa898' },
  1:  { fill: '#1f7a5c', text: '#F7E2A6' },
  2:  { fill: '#176a51', text: '#F7E2A6' },
  5:  { fill: '#0f4d3a', text: '#F7E2A6' },
  10: { fill: '#8c1a2d', text: '#FFE9B0' },
  50: { fill: 'url(#wxGold)', text: '#4a2c00' },
};
const polar = (r, deg) => { const a = (deg * Math.PI) / 180; return [CX + r * Math.sin(a), CY - r * Math.cos(a)]; };
const sectorPath = (i) => {
  const [x0, y0] = polar(R_OUT, i * SEC), [x1, y1] = polar(R_OUT, (i + 1) * SEC);
  return `M ${CX} ${CY} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R_OUT} ${R_OUT} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
};

const CSS = `
.wx-page{background:radial-gradient(120% 70% at 50% 0%,#0f3a2c 0%,#0a2219 45%,#07140f 100%);min-height:100vh}
.wx-stage{position:relative;width:min(88vw,340px);aspect-ratio:1/1;margin:18px auto 20px}
.wx-glow{position:absolute;inset:-8%;border-radius:50%;background:radial-gradient(closest-side,rgba(212,175,55,.28),rgba(212,175,55,0) 70%);pointer-events:none}
.wx-glow.wx-wait{animation:wxWait 1s ease-in-out infinite}
.wx-rim{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 10px 26px rgba(0,0,0,.55))}
.wx-rotor{position:absolute;inset:7.5%;will-change:transform;transform:translateZ(0);backface-visibility:hidden}
.wx-bulb{animation:wxTw 1.6s ease-in-out infinite}
.wx-fast .wx-bulb{animation-duration:.35s}
.wx-ptr{position:absolute;left:50%;top:-3.5%;width:12%;transform:translateX(-50%);filter:drop-shadow(0 4px 5px rgba(0,0,0,.6));z-index:4;pointer-events:none}
.wx-hub{position:absolute;left:50%;top:50%;width:25%;aspect-ratio:1/1;transform:translate(-50%,-50%);border-radius:50%;z-index:5;border:3px solid #F7E2A6;
 background:radial-gradient(circle at 32% 26%,#ff8a7a 0,#c42b45 38%,#7d1124 78%,#4d0916 100%);color:#FFF3C4;font-weight:800;font-size:clamp(10px,3.1vw,13px);letter-spacing:.04em;
 box-shadow:0 6px 16px rgba(0,0,0,.55),inset 0 2px 6px rgba(255,255,255,.45),inset 0 -6px 10px rgba(0,0,0,.35),0 0 0 4px rgba(184,144,31,.65);text-shadow:0 1px 2px rgba(0,0,0,.6);font-family:Onest,system-ui,sans-serif}
.wx-hub::after{content:"";position:absolute;left:16%;top:8%;width:68%;height:34%;border-radius:50%;background:linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,0));pointer-events:none}
.wx-hub.wx-ready{animation:wxPulse 1.6s ease-in-out infinite}
.wx-hub.wx-off{filter:saturate(.45) brightness(.85)}
.wx-hub:disabled{cursor:default}
.wx-flash{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:6;padding:10px 18px;border-radius:16px;font-weight:800;font-size:20px;color:#3a2200;
 background:linear-gradient(135deg,#FFF3C4,#E9C03F);box-shadow:0 8px 26px rgba(0,0,0,.5),0 0 30px rgba(247,226,166,.6);animation:wxPop 1.6s ease both;white-space:nowrap;pointer-events:none}
@keyframes wxTw{0%,100%{opacity:.45}50%{opacity:1}}
@keyframes wxPulse{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.07)}}
@keyframes wxWait{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes wxPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}30%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%) scale(1)}}
`;

export default function WheelScreen({ backend, user, onBack, onToast, onUserPatch, onInfo }) {
  const [info, setInfo] = useState(null);
  const [isRequesting, setIsRequesting] = useState(false);   // идёт запрос к серверу (колесо стоит)
  const [isSpinning, setIsSpinning] = useState(false);       // идёт анимация
  const [result, setResult] = useState(null);
  const [flash, setFlash] = useState(null);
  const [sound, setSound] = useState(() => { try { return localStorage.getItem('sr_wheel_sound') !== '0'; } catch { return true; } });
  const [now, setNow] = useState(Date.now());
  const [feedI, setFeedI] = useState(0);
  const [history, setHistory] = useState(null);
  const [sim, setSim] = useState(null);
  const [testPrize, setTestPrize] = useState(null);
  const [converting, setConverting] = useState(false);

  const rotorRef = useRef(null);
  const rotRef = useRef(Math.random() * 360);          // стартовый угол — случайный
  const reqLock = useRef(false), spinLock = useRef(false);   // защита от двойного клика (синхронные флаги, не ждут setState)
  const rafRef = useRef(0), timers = useRef([]), alive = useRef(true);
  const soundRef = useRef(sound); soundRef.current = sound;
  const cvId = useRef(null);

  const later = (fn, ms) => { const t = setTimeout(() => { if (alive.current) fn(); }, ms); timers.current.push(t); return t; };
  useEffect(() => { alive.current = true; return () => { alive.current = false; cancelAnimationFrame(rafRef.current); timers.current.forEach(clearTimeout); }; }, []);

  const apply = (deg) => { rotRef.current = deg; const el = rotorRef.current; if (el) el.style.transform = `rotate(${deg}deg)`; };
  useEffect(() => { apply(rotRef.current); }, []);

  const load = useCallback(() => wheelPost(backend, '/api/wheel/info').then((d) => { if (d.success && alive.current) setInfo(d); return d; }).catch(() => null), [backend]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!info?.feed?.length) return; const t = setInterval(() => setFeedI((i) => i + 1), 3500); return () => clearInterval(t); }, [info?.feed?.length]);

  const refreshReferral = () => fetch(`${backend}/api/referral/info`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initData: window.Telegram?.WebApp?.initData || '' }),
  }).then((r) => r.json()).then((d) => { if (d.success) onInfo?.(d); }).catch(() => {});

  // ---------- ОДНА анимация: rAF, 8–14 оборотов, 4.5–5.5 сек, плавное затухание ----------
  const runAnimation = (d) => new Promise((resolve) => {
    const from = rotRef.current;
    const theta = targetTheta(d.prize, { nearMiss: d.near_miss === true, offsetDeg: d.near_miss_offset_deg, jitter: rnd(-20, 20) });
    const turns = 8 + Math.floor(Math.random() * 7);                     // 8..14 полных оборотов
    const to = finalAngle(from, theta, turns);
    const ms = rnd(4500, 5500);
    let t0 = null;                                                       // отсчёт — от первого кадра rAF (одни и те же часы)
    let lastSector = Math.floor(norm(-from) / SEC);
    const step = (ts) => {
      if (!alive.current) return resolve();
      if (t0 === null) t0 = ts;
      const t = Math.min(1, (ts - t0) / ms);
      const a = from + (to - from) * easeSpin(t);
      apply(a);
      const sec = Math.floor(norm(-a) / SEC);
      if (sec !== lastSector) { lastSector = sec; if (soundRef.current && t < 0.97) sTick(); }
      if (t < 1) rafRef.current = requestAnimationFrame(step);
      else { apply(to); resolve(); }
    };
    rafRef.current = requestAnimationFrame(step);
  });

  const finish = (d) => {
    const big = d.prize >= 5;
    if (soundRef.current) { if (d.prize >= 10) sFanfare(); else if (d.prize > 0) sDing(); else sPuff(); }
    if (d.prize > 0) hapN('success'); else hapN('warning');
    if (big) hap('heavy');
    const show = () => setResult({ ...d, big });
    if (d.near_miss) { setFlash('Ой, почти! 👑'); later(() => setFlash(null), 1700); later(show, 1200); }
    else later(show, 350);
  };

  // Единый вход: клик → блокировка → запрос → ждём ответ → ТОЛЬКО ПОТОМ анимация.
  const doSpin = async ({ endpoint, body = {}, test = false }) => {
    if (reqLock.current || spinLock.current) return;           // двойной клик
    reqLock.current = true; setIsRequesting(true); setResult(null);
    if (soundRef.current) audio();
    hap('medium');
    let d;
    try {
      d = await wheelPost(backend, endpoint, { ...body, ...(test ? {} : { requestId: reqId() }) });
    } catch {
      reqLock.current = false; setIsRequesting(false);
      onToast?.('Нет связи. Попробуй ещё раз'); hapN('error'); return;   // колесо НЕ крутим
    }
    if (!alive.current) return;
    if (!d.success || typeof d.prize !== 'number') {
      reqLock.current = false; setIsRequesting(false);
      onToast?.(d.error || 'Не получилось. Попробуй ещё раз'); hapN('error'); load(); return;   // 400/403/429/500 — колесо НЕ крутим
    }
    spinLock.current = true; setIsSpinning(true);
    reqLock.current = false; setIsRequesting(false);
    await runAnimation(d);                                       // приз только из ответа сервера
    if (!alive.current) return;
    spinLock.current = false; setIsSpinning(false);
    if (d.info) setInfo(d.info);
    if (!d.test) {
      invalidateWheelStatus();
      if (typeof d.balance === 'number') onUserPatch?.({ balance: d.balance });
      refreshReferral();
    }
    finish(d);
  };

  const spinFree = () => doSpin({ endpoint: '/api/wheel/spin', body: { pay_with: 'free' } });
  const spinFriend = () => doSpin({ endpoint: '/api/wheel/claim-friend-spin' });
  const spinPaid = async (kind) => {
    if (reqLock.current || spinLock.current) return;
    const ok = await ask(kind === 'tries' ? 'Потратить 1 примерку на ещё один спин?' : 'Потратить 10 бонусов на ещё один спин?');
    if (ok) doSpin({ endpoint: '/api/wheel/spin', body: { pay_with: kind } });
  };

  const msLeft = info ? Math.max(0, new Date(info.next_reset).getTime() - now) : 0;
  const timer = `${Math.floor(msLeft / 3600000)}:${pad(Math.floor(msLeft / 60000) % 60)}:${pad(Math.floor(msLeft / 1000) % 60)}`;
  const busy = isRequesting || isSpinning;
  const ready = !!info?.can_spin && !busy;

  // Центральная кнопка: бесплатный → за друга → иначе причина отказа (колесо не крутим)
  const primary = () => {
    if (!info || busy) return;
    if (info.free_available) return spinFree();
    if (info.friend_available > 0) return spinFriend();
    if (info.reason_text) return onToast?.(`🎡 ${info.reason_text}`);
    if (info.can_buy_tries || info.can_buy_bonuses) return onToast?.('🎡 Бесплатный спин уже был. Ещё один можно купить — кнопки ниже');
    onToast?.(`🎡 Следующий бесплатный спин через ${timer}`);
  };

  const convert = async () => {
    if (converting || busy) return;
    setConverting(true); hap('medium');
    cvId.current = cvId.current || reqId();
    try {
      const d = await wheelPost(backend, '/api/referral/convert', { requestId: cvId.current });
      cvId.current = null;
      if (d.success) {
        if (typeof d.balance === 'number') onUserPatch?.({ balance: d.balance });
        if (d.info) onInfo?.(d.info);
        if (!d.duplicate) onToast?.(`✨ +${d.tries_added} ${triesWord(d.tries_added)} на балансе`);
        hapN('success'); invalidateWheelStatus(); load();
      } else onToast?.(d.error || 'Не получилось');
    } catch { onToast?.('Нет связи. Попробуй ещё раз'); }
    finally { setConverting(false); }
  };

  const toggleSound = () => {
    const v = !sound; setSound(v);
    try { localStorage.setItem('sr_wheel_sound', v ? '1' : '0'); } catch {}
    if (v) { audio(); sTick(); }
  };
  const openHistory = () => {
    if (history) return setHistory(null);
    wheelPost(backend, '/api/wheel/history').then((d) => setHistory(d.success ? d.items : [])).catch(() => setHistory([]));
  };

  // ---------- админ (скрыто внизу, только is_admin) ----------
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
  const forceSpin = () => testPrize !== null && doSpin({ endpoint: '/api/admin/wheel/force-spin', body: { prize: testPrize }, test: true });

  // ---------- производные ----------
  const avail = info?.bonus_available ?? 0, held = info?.bonus_held ?? 0;
  const canEx = avail >= 10;
  const feed = info?.feed?.length ? info.feed[feedI % info.feed.length] : null;
  const heldDays = held > 0 && info?.held_next_unlock_at ? Math.max(1, Math.ceil((new Date(info.held_next_unlock_at).getTime() - now) / 86400000)) : 0;
  const heldWhen = heldDays > 1 ? `через ${heldDays} ${pluralRu(heldDays, 'день', 'дня', 'дней')}` : 'в течение суток';
  const bulbs = useMemo(() => Array.from({ length: 24 }, (_, i) => { const [x, y] = polar(139, i * 15); return { x, y, d: (i % 3) * 0.5 }; }), []);
  const hubLabel = isRequesting ? '…' : isSpinning ? 'КРУТИМ' : 'КРУТИТЬ';

  return (
    <main className="px-5 pt-5 pb-28 animate-fade-in sr-font wx-page">
      <style>{CSS}</style>

      <div className="flex items-center justify-between mb-3">
        <button onClick={onBack} className="sr-back">← Назад</button>
        <button onClick={toggleSound} className="sr-back" aria-label="Звук" style={{ padding: '6px 11px' }}>{sound ? '🔊' : '🔇'}</button>
      </div>

      <div className="text-center mb-1">
        <div className="sr-eyebrow mb-1">Колесо бонусов</div>
        <h1 className="sr-h1">Крути — выигрывай</h1>
        <div className="sr-text mt-1">Крути колесо раз в день. 10 бонусов = 1 примерка.</div>
        <div className="sr-small mt-1">До 50 бонусов — но джекпот пока никому не выпадал 😉</div>
      </div>

      {/* ---------- колесо ---------- */}
      <div className={`wx-stage ${isSpinning ? 'wx-fast' : ''}`}>
        <div className={`wx-glow ${isRequesting ? 'wx-wait' : ''}`} />

        {/* обод: тёмный изумруд + золото + лампочки */}
        <svg className="wx-rim" viewBox="0 0 300 300" aria-hidden="true">
          <defs>
            <linearGradient id="wxRim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFF3C4" /><stop offset=".35" stopColor="#C99A22" /><stop offset=".7" stopColor="#F3D77A" /><stop offset="1" stopColor="#8a6a14" />
            </linearGradient>
            <radialGradient id="wxBulb"><stop offset="0" stopColor="#FFFBE6" /><stop offset=".6" stopColor="#FFD86B" /><stop offset="1" stopColor="#C99A22" /></radialGradient>
          </defs>
          <circle cx="150" cy="150" r="149" fill="url(#wxRim)" />
          <circle cx="150" cy="150" r="145" fill="#06211a" />
          <circle cx="150" cy="150" r="131" fill="none" stroke="url(#wxRim)" strokeWidth="2.5" />
          {bulbs.map((b, i) => <circle key={i} className="wx-bulb" cx={b.x} cy={b.y} r="3.2" fill="url(#wxBulb)" style={{ animationDelay: `${b.d}s`, filter: 'drop-shadow(0 0 3px rgba(255,216,107,.9))' }} />)}
        </svg>

        {/* вращающиеся сектора */}
        <div ref={rotorRef} className="wx-rotor">
          <svg viewBox="0 0 300 300" width="100%" height="100%" style={{ display: 'block' }}>
            <defs>
              <linearGradient id="wxGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#FFF3C4" /><stop offset=".5" stopColor="#F0CF6A" /><stop offset="1" stopColor="#CFA32C" />
              </linearGradient>
              <radialGradient id="wxShade" cx="50%" cy="50%" r="50%"><stop offset=".6" stopColor="rgba(0,0,0,0)" /><stop offset="1" stopColor="rgba(0,0,0,.35)" /></radialGradient>
            </defs>
            {SECTORS.map((p, i) => <path key={i} d={sectorPath(i)} fill={SECTOR_STYLE[p].fill} stroke="#D4AF37" strokeWidth="1.4" />)}
            <circle cx={CX} cy={CY} r={R_OUT} fill="url(#wxShade)" />
            {SECTORS.map((p, i) => (
              // подпись по радиусу: группа повёрнута на угол центра сектора, цифра стоит «головой» наружу (не кривая)
              <g key={`t${i}`} transform={`rotate(${i * SEC + SEC / 2} ${CX} ${CY})`}>
                {p === JACKPOT && <text x={CX} y={CY - R_TXT - 18} textAnchor="middle" dominantBaseline="central" fontSize="22">👑</text>}
                <text x={CX} y={CY - R_TXT + (p === JACKPOT ? 8 : 0)} textAnchor="middle" dominantBaseline="central"
                  fontFamily="Unbounded, Onest, sans-serif" fontWeight="800" fontSize={p >= 10 ? 26 : 30} fill={SECTOR_STYLE[p].text}
                  stroke={p === JACKPOT ? 'none' : 'rgba(0,0,0,.35)'} strokeWidth=".6">{p}</text>
              </g>
            ))}
          </svg>
        </div>

        {/* указатель сверху (12 часов) */}
        <svg className="wx-ptr" viewBox="0 0 40 54" aria-hidden="true">
          <defs><linearGradient id="wxPg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF3C4" /><stop offset="1" stopColor="#B8901F" /></linearGradient></defs>
          <path d="M20 52 L4 14 Q20 -4 36 14 Z" fill="url(#wxPg)" stroke="#6b4a08" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="20" cy="15" r="5.5" fill="#C42B45" stroke="#F7E2A6" strokeWidth="1.5" />
        </svg>

        <button className={`wx-hub ${ready ? 'wx-ready' : ''} ${!info?.can_spin && !busy ? 'wx-off' : ''}`} disabled={busy || !info} onClick={primary} aria-label="Крутить колесо">{hubLabel}</button>
        {flash && <div className="wx-flash">{flash}</div>}
      </div>

      {/* ---------- статус и кнопки ---------- */}
      {!info ? (
        <div className="sr-panel p-5 text-center sr-text">Загружаем колесо…</div>
      ) : (
        <>
          <div className="flex items-center justify-center gap-3 flex-wrap mb-3">
            <span className="sr-small">Спинов сегодня: <b style={{ color: '#FFF8E7' }}>{info.spins_today}/{info.spins_cap ?? 3}</b></span>
            {!info.free_available && <span className="sr-small">Следующий бесплатный через <b style={{ color: '#F7E2A6' }}>{timer}</b></span>}
          </div>

          {info.free_available && <button className="sr-btn sr-btn-ruby mb-3" disabled={busy} onClick={spinFree}>{isRequesting ? 'Крутим…' : '🎡 Бесплатный спин'}</button>}
          {info.friend_available > 0 && <button className="sr-btn sr-btn-gold mb-3" disabled={busy} onClick={spinFriend}>{isRequesting ? 'Крутим…' : `👥 Спин за друга · ${info.friend_available}`}</button>}
          {info.paid_enabled && !info.free_available && !(info.friend_available > 0) && info.spins_left > 0 && (
            <div className="grid grid-cols-2 gap-2.5 mb-3">
              <button className="sr-btn sr-btn-ghost sr-btn-sm" disabled={busy || !info.can_buy_tries} onClick={() => spinPaid('tries')}>Спин за 1 примерку</button>
              <button className="sr-btn sr-btn-ghost sr-btn-sm" disabled={busy || !info.can_buy_bonuses} onClick={() => spinPaid('bonuses')}>Спин за 10 бонусов</button>
            </div>
          )}
          {!info.can_spin && info.reason_text && <div className="sr-small text-center mb-3">{info.reason_text}</div>}

          {/* ---------- бонусы и обмен ---------- */}
          <div className={`${canEx ? 'sr-panel-hot' : 'sr-panel'} p-4 mb-4`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="sr-small" style={{ color: canEx ? '#f6d9b0' : undefined }}>Твои бонусы</div>
                <div className="sr-num" style={{ fontSize: 28, lineHeight: 1.1 }}>🪙 {info.bonus_balance}</div>
              </div>
              <button className="sr-btn sr-btn-gold sr-btn-sm" style={{ width: 'auto' }} disabled={!canEx || busy || converting} onClick={convert}>10 → 1 примерка</button>
            </div>
            <div className="sr-text mt-2">Доступно: <b style={{ color: '#FFF8E7' }}>{avail}</b>{held > 0 && <> · В холде: <b style={{ color: '#FFF8E7' }}>{held}</b> <span className="sr-small">(разблокируются {heldWhen})</span></>}</div>
            {!canEx && <div className="sr-small mt-1">Не хватает {10 - avail} {bonusWord(10 - avail)} до обмена{held > 0 ? '. Бонусы в холде пока не тратятся' : ''}</div>}
            {info.monthly_won >= info.monthly_limit && <div className="sr-small mt-2">Месячный лимит с колеса ({info.monthly_limit}) достигнут — новые выигрыши не начисляются</div>}
          </div>

          {/* ---------- «Сегодня крутили…» (без шансов) ---------- */}
          <div className="sr-panel p-4 mb-4">
            <div className="sr-text">Сегодня крутили: <b style={{ color: '#FFF8E7' }}>{info.today_winners_count}</b> {pluralRu(info.today_winners_count, 'человек', 'человека', 'человек')}. Выиграли: <b style={{ color: '#F7E2A6' }}>{info.today_won_total}</b> {bonusWord(info.today_won_total)}.</div>
            {feed && <div className="sr-ticker mt-2.5"><span key={feedI} className="sr-small" style={{ color: '#E9D79A' }}>🎉 Кто-то выиграл {feed.amount} {bonusWord(feed.amount)} · {fmtAgo(feed.ago_sec)}</span></div>}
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

          <div className="sr-small text-center mt-2">Бонусы — внутренняя валюта, не выводятся в деньги</div>

          {/* ---------- админ: тест (скрыто внизу) ---------- */}
          {info.is_admin && (
            <details className="sr-panel p-4 mt-6" style={{ borderColor: 'rgba(232,115,26,.5)' }}>
              <summary className="sr-eyebrow" style={{ color: '#FFB066', cursor: 'pointer' }}>🧪 Админ · тест колеса</summary>
              <div className="sr-small mt-3 mb-2">Форс-спин — только визуальный тест: приз выбирается вручную, ничего не списывается и не начисляется (даже 50).</div>
              <div className="grid grid-cols-6 gap-1.5 mb-3">
                {[0, 1, 2, 5, 10, 50].map((p) => (
                  <button key={p} disabled={busy} className={`sr-chip ${testPrize === p ? 'sr-chip-on' : ''}`} style={{ justifyContent: 'center', padding: '8px 0' }} onClick={() => setTestPrize(testPrize === p ? null : p)}>{p}</button>
                ))}
              </div>
              <button className="sr-btn sr-btn-ghost sr-btn-sm mb-2" disabled={busy || testPrize === null} onClick={forceSpin}>Крутить выбранный приз (тест)</button>
              <div className="sr-small mb-1">Симуляция распределения (50 = 0), в базу не пишется:</div>
              <div className="grid grid-cols-3 gap-1.5 mb-2">
                {[100, 1000, 10000].map((n) => <button key={n} className="sr-btn sr-btn-ghost sr-btn-sm" onClick={() => runSim(n)}>{n}</button>)}
              </div>
              <button className="sr-btn sr-btn-ghost sr-btn-sm" onClick={resetLimits}>Сбросить мои суточные лимиты</button>
              {sim && (
                <div className="sr-small mt-3">
                  <div style={{ color: '#FFF8E7' }}>{sim.spins} спинов · среднее {sim.avg} (ожид. {sim.expected_avg}) · 50 выпало: {sim.jackpot_count}</div>
                  {sim.distribution.map((x) => <div key={x.amount}>{x.amount}: {x.count} · {x.fact_pct}% (ожид. {x.expected_pct}%)</div>)}
                </div>
              )}
            </details>
          )}
        </>
      )}

      {/* ---------- результат ---------- */}
      {result && (() => {
        const r = result;
        const t = r.prize >= 10 ? { e: '💥', h: `+${r.prize} бонусов!`, s: 'Это уже примерка!' }
          : r.prize >= 5 ? { e: '🔥', h: `+${r.prize} бонусов!`, s: 'Отличный спин!' }
          : r.prize === 2 ? { e: '😊', h: '+2 бонуса', s: 'Уже теплее!' }
          : r.prize === 1 ? { e: '🙂', h: '+1 бонус', s: 'Немного, но начало положено.' }
          : { e: '😌', h: 'Пусто. Попробуй ещё', s: '' };
        const left = info?.spins_left ?? 0;
        const canMore = left > 0 && (info?.free_available || info?.friend_available > 0 || info?.can_buy_tries || info?.can_buy_bonuses);
        return (
          <div className="sr-overlay" onClick={() => setResult(null)}>
            <div className="sr-modal" onClick={(e) => e.stopPropagation()}>
              {r.big && <Confetti count={60} />}
              <div style={{ position: 'relative', zIndex: 3 }}>
                {r.near_miss && <div className="sr-eyebrow mb-1" style={{ color: '#F7E2A6' }}>Ой, почти! 👑</div>}
                <div className="sr-modal-emoji">{t.e}</div>
                <div className="sr-h1" style={{ fontSize: 22 }}>{t.h}</div>
                {t.s && <p className="sr-text mt-2">{t.s}</p>}
                {r.test && <p className="sr-small mt-2">🧪 Тест: ничего не начислено</p>}
                {!r.test && r.credited > 0 && <p className="sr-small mt-2">Бонусы разблокируются через 24 часа</p>}
                {!r.test && r.capped && <p className="sr-small mt-1">Месячный лимит с колеса достигнут: начислено {r.credited} из {r.prize}</p>}
                <div className="mt-4 space-y-2">
                  {canMore && !r.test && <button className="sr-btn sr-btn-ruby" onClick={() => { setResult(null); primary(); }}>Крутить ещё</button>}
                  <button className="sr-btn sr-btn-gold" onClick={() => setResult(null)}>Закрыть</button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
