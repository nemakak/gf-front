import Wishes from './components/Wishes'
import {motion} from 'framer-motion';
import {Avatar,Crown,Offers,Page,spring} from './components/StyleRoom';
import PromoModal from './components/PromoModal.jsx';
import { createPortal } from 'react-dom';
import React, { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from 'react';
import StudioIcon from './components/StudioIcon.jsx';
import { api, postApi, tryOnJob } from './api.js';
import ReferralsScreen from './components/ReferralsScreen.jsx';
import BonusClub from './components/BonusClub.jsx';
const SubscriptionsXmas = lazy(() => import('./components/SubscriptionsXmas.jsx'));

const PROXY_URL = 'https://gf-images.maxgamingbrawlstars.workers.dev';

// ============================================================
// 👥 РЕФЕРАЛЬНАЯ СИСТЕМА (утилиты и компоненты встроены в этот файл)
// ============================================================
const BOT_USERNAME = 'GFstyleroom_bot';

// Формат ссылки: https://t.me/{bot}?start=ref_{user_id}
const makeRefLink = (tgId) => `https://t.me/${BOT_USERNAME}?start=ref_${tgId || 0}`;


// Копирование в буфер: современный API, а если WebView не даёт — запасной способ
async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch { return false; }
}

// Открыть окно «Поделиться» в Telegram
function shareLink(link, text = 'Зацени — можно примерять одежду прямо на себя ✨') {
  const url = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
  try {
    if (window.Telegram?.WebApp?.openTelegramLink) window.Telegram.WebApp.openTelegramLink(url);
    else window.open(url, '_blank');
  } catch { window.open(url, '_blank'); }
}

function pluralRu(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
const triesWord = (n) => pluralRu(n, 'примерка', 'примерки', 'примерок');
const peopleWord = (n) => pluralRu(n, 'человек', 'человека', 'человек');

const BUY_STARS_URL = 'https://buynstars.com/?ref=5wsgoi6fjrn2';

const CATEGORIES = [
  { key: 'personal',  label: 'Для тебя',       emoji: '💫' },
  { key: 'winter',    label: 'Зима',           emoji: '❄️' }, // Заменили autumn на winter
  { key: 'top',       label: 'Верх',           emoji: '👕' },
  { key: 'bottom',    label: 'Низ',            emoji: '👖' },
  { key: 'shoes', label: 'Обувь' },
  { key: 'outerwear', label: 'Верхняя одежда', emoji: '🧥' },
  { key: 'suit',      label: 'Костюмы',        emoji: '🥼' },
  { key: 'dress',     label: 'Платья',         emoji: '👗' },
  { key: 'all',       label: 'Все',            emoji: '✨' },
];


// ============ ОНБОРДИНГ-ТЕСТ ============
const ONBOARD_QUESTIONS = [
  { id: 'style', q: 'Какой стиль тебе ближе?', options: [
    { text: 'Романтичный', emoji: '🌸', value: 'romantic', cat: 'dress' },
    { text: 'Кэжуал', emoji: '👕', value: 'casual', cat: 'top' },
    { text: 'Строгий / деловой', emoji: '🥼', value: 'formal', cat: 'suit' },
    { text: 'Y2K / уличный', emoji: '🎨', value: 'y2k', cat: 'top' },
  ]},
  { id: 'season', q: 'Что сейчас носишь?', options: [
    { text: 'Осеннее / тёплое', emoji: '🍂', value: 'autumn', cat: 'autumn' },
    { text: 'Лёгкое / летнее', emoji: '☀️', value: 'summer', cat: 'top' },
    { text: 'Универсальное', emoji: '🌤', value: 'all', cat: 'all' },
  ]},
  { id: 'color', q: 'Любимые цвета?', options: [
    { text: 'Тёплые (беж, коричневый)', emoji: '🤎', value: 'warm' },
    { text: 'Тёмные (чёрный, серый)',   emoji: '🖤', value: 'dark' },
    { text: 'Яркие',                    emoji: '❤️', value: 'bright' },
  ]},
];

const STYLE_QUESTIONS = [
  { q: 'Какой образ тебе ближе?', options: [
    { text: 'Романтичный и нежный', emoji: '🌸', cat: 'dress' },
    { text: 'Удобный на каждый день', emoji: '👕', cat: 'top' },
    { text: 'Строгий и элегантный', emoji: '🥼', cat: 'suit' },
  ]},
  { q: 'Что чаще носишь?', options: [
    { text: 'Платья и юбки', emoji: '👗', cat: 'dress' },
    { text: 'Джинсы и брюки', emoji: '👖', cat: 'bottom' },
    { text: 'Худи и футболки', emoji: '🧥', cat: 'top' },
  ]},
  { q: 'Любимый сезон?', options: [
    { text: 'Осень (уютный)', emoji: '🍂', cat: 'autumn' },
    { text: 'Лето (легкий)', emoji: '☀️', cat: 'top' },
    { text: 'Зима (тёплый)', emoji: '❄️', cat: 'outerwear' },
  ]},
  { q: 'Что главное в образе?', options: [
    { text: 'Комфорт', emoji: '😌', cat: 'top' },
    { text: 'Стиль', emoji: '✨', cat: 'suit' },
    { text: 'Уникальность', emoji: '🎨', cat: 'dress' },
  ]},
  { q: 'Твой цвет?', options: [
    { text: 'Бежевый / тёплый', emoji: '🤎', cat: 'autumn' },
    { text: 'Чёрный / классика', emoji: '🖤', cat: 'top' },
    { text: 'Яркий / акцентный', emoji: '❤️', cat: 'dress' },
  ]},
];

let lastTap=-Infinity
function haptic(t = 'light') { if(performance.now()-lastTap<65)return; lastTap=performance.now();try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {} }

function playReadySound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.15, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.3);
    });
  } catch {}
}

async function compressImage(file) {
  const img = new Image();
  const url = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    for (const [size, quality] of [[720, 0.7], [720, 0.58], [640, 0.54], [512, 0.5]]) {
      const k = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', quality);
      // Conservative client budget including the base64 overhead.
      if (data.startsWith('data:image/jpeg;base64,') && data.length <= 440000) return data;
    }
    throw new Error('Не удалось сжать фото.');
  } finally { URL.revokeObjectURL(url); }
}

async function downloadImage(url, filename = 'style-room.jpg') {
  haptic('medium');
  if (!url) return;
  try {
    const tg = window.Telegram?.WebApp;
    if (tg?.downloadFile) {
      const maybe = tg.downloadFile({ url, file_name: filename });
      if (maybe && typeof maybe.then === 'function') { await maybe; return; }
      return;
    }
  } catch (e) {}
  const tryFetch = async (u) => {
    const res = await fetch(u, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.blob();
  };
  let blob = null;
  const urls = [url];
  if (!url.startsWith('data:')) urls.push(`${PROXY_URL}/?url=${encodeURIComponent(url)}`);
  for (const u of urls) {
    try { blob = await tryFetch(u); if (blob) break; } catch {}
  }
  if (blob) {
    try {
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl; a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objUrl), 1500);
      return;
    } catch {}
  }
  try {
    if (window.Telegram?.WebApp?.openLink) {
      window.Telegram.WebApp.openLink(url, { try_instant_view: false });
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  } catch {}
}

function fixDrive(u) {
  if (!u) return u;
  const m = u.match(/drive\.google\.com\/(?:uc\?.*id=|file\/d\/)([a-zA-Z0-9_-]+)/);
  return m && m[1] ? `https://lh3.googleusercontent.com/d/${m[1]}` : u;
}

function wbUrl(wbId) { return `https://www.wildberries.ru/catalog/${wbId}/detail.aspx`; }

const SHARE_TEXT = 'Смотри что померяла в @GFstyleroom_bot';

function tgShare(url, text = SHARE_TEXT) {
  const u = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  try {
    if (window.Telegram?.WebApp?.openTelegramLink) window.Telegram.WebApp.openTelegramLink(u);
    else window.open(u, '_blank');
  } catch { window.open(u, '_blank'); }
}

// 🔗 Ссылка, которая открывает приложение сразу на нужной вещи.
// Формат startapp: ref_<кто пригласил>_p<артикул WB>_s<источник>  (всё необязательно)
function makeDeepLink({ tgId, wbId, src } = {}) {
  const parts = [];
  if (tgId) parts.push(`ref_${tgId}`);
  if (wbId) parts.push(`p${wbId}`);
  if (src) parts.push(`s${src}`);
  return `https://t.me/${BOT_USERNAME}/app${parts.length ? `?startapp=${parts.join('_')}` : ''}`;
}
// 📤 Поделиться: друг откроет приложение прямо на этой вещи, а ты получишь приглашение
function shareTryOn(resultUrl, product, tgId) {
  const link = makeDeepLink({ tgId, wbId: product?.wb_id, src: 'sh' });
  tgShare(link, 'Смотри, как на мне сидит эта вещь 😍 Примерь и ты — первая примерка бесплатно!');
}
// 📸 Сторис с кнопкой-ссылкой (кнопка в сторис работает у Telegram Premium; без неё просто картинка)
function shareToStory(resultUrl, product, tgId) {
  const link = makeDeepLink({ tgId, wbId: product?.wb_id, src: 'st' });
  try {
    window.Telegram.WebApp.shareToStory(resultUrl, {
      text: '👗 Примерила онлайн до покупки — @' + BOT_USERNAME,
      widget_link: { url: link, name: 'Примерить самой' },
    });
  } catch { tgShare(link, 'Смотри, как на мне сидит эта вещь 😍'); }
}

// ============ IMAGE ============
const photoCache=new Map()
function ProductImage({src,fallback,...props}){
  return <Photo key={JSON.stringify([src,fallback])} src={src} fallback={fallback} {...props}/>
}
function Photo({src,fallback,alt,className='',priority=false,thumb=false}){
  const [i,setI]=useState(0)
  const [loaded,setLoaded]=useState(false)
  const urls=useMemo(()=>{
    const main=fixDrive(src),backup=fixDrive(fallback)
    const choices=[main,backup].filter(Boolean)
    const proxy=u=>PROXY_URL+'/?url='+encodeURIComponent(u)
    const small=main?.replace(/\/images\/(hq|big)\//,'/images/c516x688/')
    const candidates=[photoCache.get(src),...choices,...choices.map(proxy),small]
    if(main?.includes('/images/'))for(const size of ['big','c246x328'])
      candidates.push(main.replace(/\/images\/[^/]+\//,'/images/'+size+'/'))
    return [...new Set(candidates.filter(Boolean))]
  },[src,fallback])
  const url=urls[i]
  useEffect(()=>{
    if(!priority||loaded||!url||i>=urls.length-1)return
    const t=setTimeout(()=>setI(i+1),4500)
    return ()=>clearTimeout(t)
  },[priority,loaded,url,i,urls])
  if(!url)return <span className="missing-photo" role="img" aria-label="Фото недоступно"><StudioIcon name="hanger" size={40}/>Нет фото</span>
  return <div className="relative w-full h-full overflow-hidden">
    {!loaded&&<div className="photo-pending"><StudioIcon name="hanger" size={28}/></div>}
    <img key={url} src={url} alt={alt} loading={priority||!thumb?'eager':'lazy'} decoding="async"
      fetchpriority={priority?'high':'auto'}
      onLoad={()=>{
        if(photoCache.size>=240)photoCache.delete(photoCache.keys().next().value)
        if(src)photoCache.set(src,url)
        setLoaded(true)
      }}
      onError={()=>setI(i+1)}
      className={`object-cover w-full h-full transition-opacity duration-150 ${loaded?'opacity-100':'opacity-0'} ${className}`}/>
  </div>
}

function ProductGrid({items,likedIds,onPick,onLike}){
  const [count,show]=useState(8)
  const end=useRef(null)
  useEffect(()=>{
    if(!end.current)return
    if(!window.IntersectionObserver){show(items.length);return}
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting)show(n=>n+8)
    },{rootMargin:'520px'})
    observer.observe(end.current)
    return ()=>observer.disconnect()
  },[count,items.length])
  return <div className="grid grid-cols-2 gap-3">
    {items.slice(0,count).map((item,index)=><ProductCard key={item.id} index={index} item={item} onPick={onPick} liked={likedIds.has(item.id)} onLike={onLike}/>)}
    {count<items.length&&<div ref={end} aria-hidden="true"/>}
  </div>
}

function ProductCard({ index=99, item, onPick, selected, onToggle, liked, onLike, onTryon }) {
  const title = item.name || item.description || 'Товар';
  const price = item.price ? `≈ ${String(item.price).replace(/^≈\s*/, '')}` : 'Цена на WB';
  return (
    <article className="studio-product" data-selected={!!selected}>
      <button className="studio-product-open" onClick={() => { haptic(); (onToggle || onPick)(item); }}>
        <span className="studio-photo">
          <ProductImage thumb priority={index<4} src={item.image_url} fallback={item.fallback_url} alt={title} className="w-full h-full" />
          <span className="studio-price">{CATEGORIES.find(c=>c.key===item.category)?.label||'Образ'}</span>
          {onToggle && <span className="studio-like">{selected ? '✓' : '+'}</span>}
        </span>
        <span className="studio-product-title line-clamp-2">{title}</span>
      </button>
      {onLike && !onToggle && (
        <button className="studio-like" aria-pressed={!!liked}
          aria-label={liked ? 'Убрать из избранного' : 'Добавить в избранное'}
          onClick={() => { haptic(); onLike(item.id); }}>
          <motion.span key={String(liked)} initial={{scale:.8}} animate={{scale:1}} transition={spring}><StudioIcon name="heart" size={19} filled={liked}/></motion.span>
        </button>
      )}
      <div className="studio-product-actions">
        <a aria-label="Открыть товар на Wildberries" href={wbUrl(item.wb_id)} target="_blank" rel="noreferrer">
          {price} ↗︎
        </a>
        <button onClick={() => { haptic('medium'); (onTryon || onPick)(item); }}>Примерить</button>
      </div>
    </article>
  );
}

// ============ BEFORE/AFTER ============
function BeforeAfter({ before, after }) {
  const [pos, setPos] = useState(50);
  const [afterLoaded, setAfterLoaded] = useState(false);
  const [beforeLoaded, setBeforeLoaded] = useState(false);
  const ref = useRef(null);

  const handleMove = (clientX) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const p = Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100));
    setPos(p);
  };

  const ready = afterLoaded && beforeLoaded;

  return (
    <div ref={ref} className="relative w-full rounded-2xl overflow-hidden select-none border border-border1 bg-card aspect-[3/4]"
      onMouseMove={(e) => e.buttons === 1 && handleMove(e.clientX)}
      onMouseDown={(e) => handleMove(e.clientX)}
      onTouchMove={(e) => handleMove(e.touches[0].clientX)}
      onTouchStart={(e) => handleMove(e.touches[0].clientX)}>

      {/* Лоадер пока грузятся обе картинки */}
      {!ready && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-bgSoft via-card to-bgSoft z-20">
          <div className="absolute inset-0 shimmer" />
          <div className="relative z-10 flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-accent/30 border-t-accent animate-spin" />
            <div className="text-xs text-muted font-btn">Загружаем результат…</div>
          </div>
        </div>
      )}

      {/* After — фон */}
      <img
        src={after}
        alt="after"
        onLoad={() => setAfterLoaded(true)}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Before — обрезается по width */}
      <div className="absolute inset-0 overflow-hidden transition-opacity duration-500" style={{ width: `${pos}%`, opacity: ready ? 1 : 0 }}>
        <img
          src={before}
          alt="before"
          onLoad={() => setBeforeLoaded(true)}
          className="absolute inset-0 h-full object-cover"
          style={{ width: ref.current?.offsetWidth || '100vw', maxWidth: 'none' }}
        />
      </div>

      {/* Ползунок и метки — только после загрузки */}
      {ready && (
        <>
          <div className="absolute top-0 bottom-0 w-0.5 bg-white/80 pointer-events-none" style={{ left: `${pos}%` }}>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white shadow-lg flex items-center justify-center text-black text-sm font-bold">⇆</div>
          </div>
          <div className="absolute top-3 left-3 px-2 py-1 rounded-full bg-black/60 backdrop-blur text-white text-[9px] uppercase tracking-wider2 pointer-events-none font-btn">До</div>
          <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-black/60 backdrop-blur text-white text-[9px] uppercase tracking-wider2 pointer-events-none font-btn">После</div>
        </>
      )}
    </div>
  );
}

// ============ LOADING ============
function StudioLoading({ label = 'Открываем гардероб', splash = false }) {
  return (
    <section className={`studio-wait${splash ? ' studio-wait--launch' : ''}`} role="status" aria-live="polite">
      <div className="studio-center">
        <svg viewBox="0 0 220 222" aria-hidden="true" className="studio-mirror" fill="none">
          <defs>
            <linearGradient id="studio-gold" x1="0" x2="1" y1=".1" y2=".9">
              <stop stopColor="#b58a47" /><stop offset=".45" stopColor="#fff3c9" />
              <stop offset=".7" stopColor="#edcd85" /><stop offset="1" stopColor="#b18547" />
            </linearGradient>
            <linearGradient id="studio-glass" x1="0" x2="1" y1="0" y2="1">
              <stop stopColor="#fff0b5" stopOpacity=".16" /><stop offset=".42" stopColor="#fff0b5" stopOpacity=".02" />
              <stop offset=".43" stopColor="#fff0b5" stopOpacity=".06" /><stop offset="1" stopColor="#fff0b5" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M37 196V91a73 73 0 01146 0v105Z" stroke="url(#studio-gold)" strokeWidth="1.25" fill="url(#studio-glass)" />
          <path d="M43 190V91a67 67 0 01134 0v99Z" stroke="#f4dc9e" strokeOpacity=".44" strokeWidth=".7" />
          <path d="M24 196h172M69 202h82" stroke="#cead6f" strokeOpacity=".6" strokeLinecap="round" />
          <g className="studio-hanger" stroke="url(#studio-gold)" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M97 84a13 13 0 1120 11c-5 3-7 6-7 11v4l45 25q9 7-1 10H66q-10-3-1-10l45-25" />
            <path d="M77 128l4 4 4-2M143 128l-4 4-4-2" strokeWidth="1.5" />
          </g>
          <g fill="#fbe8b6" className="studio-light">
            <path d="M169 39q1 14 12 15-11 1-12 15-1-14-12-15 11-1 12-15M49 140q1 10 9 11-8 1-9 11-1-10-9-11 8-1 9-11" />
            <circle cx="184" cy="36" r="1.75" /><circle cx="26" cy="134" r="1.6" />
          </g>
        </svg>
        <h1>GF Style Room</h1>
        <p className="studio-caption">ИИ-примерочная</p>
        <span className="studio-track" aria-hidden="true" />
        <p className="studio-status">{label}…</p>
      </div>
    </section>
  );
}

function EmptyState({ icon, title, text, cta, onCta }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center animate-fade-in">
      <div className="section-art"><StudioIcon name={icon} size={36}/></div>
      <div className="text-lg font-btn font-bold text-title mb-2">{title}</div>
      <div className="text-xs text-muted max-w-xs mb-6 leading-relaxed">{text}</div>
      {cta && <button onClick={onCta} className="px-6 py-3 rounded-2xl bg-accent text-bg text-xs font-bold uppercase tracking-wider2 active:scale-[0.98] font-btn">{cta}</button>}
    </div>
  );
}

// ============ SUBSCRIPTION SUCCESS ANIMATION ============
function SubscriptionSuccess({ sub, subscription, onClose }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    // Анимация появления — 3 стадии
    const t1 = setTimeout(() => setStage(1), 100);
    const t2 = setTimeout(() => setStage(2), 600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const formatDate = (isoStr) => {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const accent = sub?.accent || '#D4AF37';

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-5"
      style={{ background: 'rgba(12, 10, 8, 0.95)', backdropFilter: 'blur(20px)' }}>

      {/* Конфетти/частицы */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div key={i}
            className="absolute text-2xl"
            style={{
              left: `${Math.random() * 100}%`,
              top: '-50px',
              animation: `fall ${2 + Math.random() * 2}s linear ${Math.random() * 0.5}s forwards`,
              opacity: 0,
            }}>
            {['✨', '👑', '⭐️', '🎉', '🔥'][i % 5]}
          </div>
        ))}
      </div>

      <div className="relative w-full max-w-sm text-center"
        style={{
          transform: stage >= 1 ? 'scale(1)' : 'scale(0.8)',
          opacity: stage >= 1 ? 1 : 0,
          transition: 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        }}>

        {/* Верхний огонёк / галочка */}
        <div className="mb-6 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 rounded-full animate-ping" style={{ background: `${accent}40` }} />
            <div className="relative w-24 h-24 rounded-full flex items-center justify-center text-5xl font-bold"
              style={{
                background: `linear-gradient(135deg, ${accent} 0%, ${accent}CC 100%)`,
                boxShadow: `0 0 60px ${accent}80, 0 0 100px ${accent}40`,
              }}>
              <span style={{ animation: 'pop 0.6s ease-out 0.3s both' }}>✓</span>
            </div>
          </div>
        </div>

        {/* Заголовок */}
        <div
          className="text-3xl font-btn font-bold mb-3"
          style={{
            color: accent,
            transform: stage >= 2 ? 'translateY(0)' : 'translateY(10px)',
            opacity: stage >= 2 ? 1 : 0,
            transition: 'all 0.5s ease-out 0.2s',
          }}>
          Подписка активирована!
        </div>

        {/* Подписка */}
        <div
          className="mb-6 rounded-2xl p-5 border"
          style={{
            background: `linear-gradient(135deg, ${accent}15 0%, transparent 100%)`,
            borderColor: `${accent}40`,
            transform: stage >= 2 ? 'translateY(0)' : 'translateY(10px)',
            opacity: stage >= 2 ? 1 : 0,
            transition: 'all 0.5s ease-out 0.3s',
          }}>
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="text-4xl">{sub.emoji || '👑'}</div>
            <div className="text-2xl font-btn font-bold" style={{ color: accent }}>
              {sub.name}
            </div>
          </div>

          {subscription ? (
            <div className="space-y-2 text-sm font-btn">
              <div className="flex justify-between items-center">
                <span className="text-muted">Примерок начислено</span>
                <span className="font-bold text-title">{subscription.tries_left}</span>
              </div>
              {subscription.tries_total > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-muted">Всего доступно</span>
                  <span className="font-bold text-title">{subscription.tries_total}</span>
                </div>
              )}
              {subscription.expires_at && (
                <div className="flex justify-between items-center pt-2 border-t border-border1">
                  <span className="text-muted">Действует до</span>
                  <span className="font-bold text-title">{formatDate(subscription.expires_at)}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-muted font-btn py-2">
              Подписка успешно оформлена
            </div>
          )}
        </div>

        {/* Кнопка */}
        <button
          onClick={onClose}
          className="w-full py-4 rounded-2xl text-sm font-bold uppercase font-btn active:scale-[0.98] transition"
          style={{
            background: `linear-gradient(135deg, ${accent} 0%, ${accent}CC 100%)`,
            color: '#0C0A08',
            opacity: stage >= 2 ? 1 : 0,
            transition: 'all 0.5s ease-out 0.5s',
          }}>
          Продолжить
        </button>
      </div>

      <style>{`
        @keyframes fall {
          0% { top: -50px; opacity: 0; transform: rotate(0deg); }
          10% { opacity: 1; }
          100% { top: 110vh; opacity: 1; transform: rotate(360deg); }
        }
        @keyframes pop {
          0% { transform: scale(0); }
          50% { transform: scale(1.3); }
          100% { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

// ============ ONBOARDING ============
const SLIDES = [
  { icon: 'spark', title: 'Примерь любой образ', text: 'Загрузите фото в полный рост, выберите вещь — ИИ покажет, как она сидит именно на вас' },
  { icon: 'bag', title: 'Готовый гардероб', text: 'Свежие находки с Wildberries каждый день' },
  { icon: 'heart', title: 'Сохраняй любимое', text: 'Тапни ❤️ на товаре — он уйдёт в избранное' },
];
function Onboarding({ onDone }) {
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  return (
    <div className="min-h-screen flex flex-col px-8 pt-16 pb-10 bg-bg">
      <div className="flex justify-center gap-2 mb-12">
        {SLIDES.map((_, k) => <div key={k} className={`h-[3px] rounded-full transition-all duration-300 ${k === i ? 'w-8 bg-accent' : 'w-2 bg-border2'}`} />)}
      </div>
      <div key={i} className="flex-1 flex flex-col items-center justify-center text-center animate-slide-up">
        <div className="section-art"><StudioIcon name={SLIDES[i].icon} size={44}/></div>
        <h2 className="text-2xl font-btn font-bold mb-4">{SLIDES[i].title}</h2>
        <p className="text-sm text-muted2 max-w-xs leading-relaxed">{SLIDES[i].text}</p>
      </div>
      <button onClick={() => { haptic('medium'); last ? onDone() : setI(i + 1); }} className="w-full bg-accent text-bg py-4 rounded-2xl text-sm font-medium uppercase font-btn">
        {last ? 'Продолжить' : 'Далее'}
      </button>
    </div>
  );
}

// ============ ОБЯЗАТЕЛЬНЫЙ ТЕСТ ПЕРСОНАЛИЗАЦИИ ============
function PersonalizationTest({ user, onDone, onToast }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);

  const choose = (q, opt) => {
    haptic('medium');
    const next = { ...answers, [q.id]: opt.value, [`${q.id}_cat`]: opt.cat };
    setAnswers(next);

    if (step < ONBOARD_QUESTIONS.length - 1) {
      setStep(step + 1);
    } else {
      setSaving(true);
      postApi('/api/save-personalization', { answers: next })
        .then(d => { if (d.success) onDone(); else onToast('Ошибка сохранения'); })
        .catch(() => onToast('Нет связи'))
        .finally(() => setSaving(false));
    }
  };

  if (saving) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-bg">
      <div className="spinner mb-6" />
      <div className="text-sm text-muted font-btn">Подбираем для тебя…</div>
    </div>
  );

  const q = ONBOARD_QUESTIONS[step];
  return (
    <div className="min-h-screen flex flex-col px-6 pt-12 pb-8 bg-bg">
      <div className="text-center mb-8">
        <div className="text-[10px] uppercase tracking-wider2 text-accent mb-2 font-btn">Шаг {step + 1} из {ONBOARD_QUESTIONS.length}</div>
        <h2 className="text-xl font-btn font-bold">Немного о тебе</h2>
        <p className="text-xs text-muted mt-2 font-btn">Чтобы подобрать вещи именно под тебя</p>
      </div>
      <div className="flex gap-1.5 mb-8">
        {ONBOARD_QUESTIONS.map((_, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-border2'} transition-all`} />
        ))}
      </div>
      <div className="text-base font-btn font-bold mb-6">{q.q}</div>
      <div className="space-y-3 flex-1">
        {q.options.map((opt, i) => (
          <button key={i} onClick={() => choose(q, opt)}
            className="w-full bg-card border border-border1 rounded-2xl p-4 flex items-center gap-4 active:scale-[0.98] transition hover:border-accent animate-slide-up"
            style={{ animationDelay: `${i * 0.08}s` }}>
            <div className="text-3xl">{opt.emoji}</div>
            <div className="text-left flex-1 font-btn font-bold text-sm">{opt.text}</div>
            <div className="text-accent text-xl">→</div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ============ BOTTOM NAV ============
function BottomNav({ active, onChange }) {
  const tabs = [
    ['catalog', 'Каталог', 'hanger'],
    ['search', 'Поиск', 'search'],
    ['subs', 'Клуб', 'diamond'],
    ['profile', 'Профиль', 'user'],
  ];
  return createPortal(
    <nav className="studio-nav" aria-label="Разделы приложения">
      {tabs.map(([key, label, icon]) => (
        <button key={key} aria-current={active === key ? 'page' : undefined}
          onClick={() => { haptic(); onChange(key); }}>
          {active===key && <motion.span layoutId="currentTab" className="tab-light" transition={spring}/>}
          <StudioIcon name={icon} size={22}/>
          {label}
        </button>
      ))}
    </nav>,
    document.body
  );
}

function MaintenanceScreen({ text }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-8 text-center bg-bg">
      <div className="text-7xl mb-8 animate-float">🚧</div>
      <h1 className="text-2xl font-btn font-bold mb-4 text-title">Ведутся работы</h1>
      <p className="text-sm text-muted2 max-w-xs leading-relaxed font-btn">{text || 'Скоро вернёмся, заходите чуть позже ✨'}</p>
      <div className="mt-10 text-[10px] uppercase tracking-wider2 text-muted font-btn">GF Style Room</div>
    </div>
  );
}

// ============ ЗАГЛУШКА В РАЗРАБОТКЕ ============
function ComingSoonScreen({ onBack, title = 'В разработке', description = 'Эта функция скоро появится' }) {
  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
      <div className="flex flex-col items-center justify-center py-16 text-center animate-fade-in">
        <div className="text-7xl mb-6 animate-float">🚧</div>
        <h1 className="text-2xl font-btn font-bold mb-3">{title}</h1>
        <p className="text-sm text-muted max-w-xs leading-relaxed font-btn mb-6">{description}</p>
        <div className="text-[10px] uppercase tracking-wider2 text-accent font-btn">GF Style Room · скоро</div>
      </div>
    </main>
  );
}

// ============ SUBSCRIPTIONS ============
function SubscriptionsScreen({ onBack, onBuy, subs = [], user, triesPrice = 10, onSubscriptionChange }) {
  const [expanded, setExpanded] = useState('secret');
  const [mySub, setMySub] = useState(null);
  const [loadingMy, setLoadingMy] = useState(true);
  const [confirmModal, setConfirmModal] = useState(null);

    // Загружаем текущую подписку юзера
  useEffect(() => {
    if (!user?.tg_id) return;
    setLoadingMy(true);
    postApi('/api/my-subscription')
      .then(d => { if (d.success) setMySub(d.subscription); })
      .catch(() => {})
      .finally(() => setLoadingMy(false));
  }, [user?.tg_id]);
    
  // Форматирование даты: "6 ноября 2025"
  const formatDate = (isoStr) => {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  // Считаем выгоду: сколько было бы поштучно vs цена подписки
  const calcSaving = (sub) => {
  if (!sub.tries || sub.tries === 0) return null;
  const byPiece = sub.tries * triesPrice;
  const saving = byPiece - sub.price;
  return { byPiece, saving };
};

  // Клик по подписке
  const handleBuy = (sub) => {
    // Если есть активная подписка и это НЕ она — показываем предупреждение
    if (mySub && mySub.id !== sub.id && mySub.tries_left > 0) {
      setConfirmModal({
        sub,
        warning: {
          oldName: mySub.name,
          oldEmoji: mySub.emoji,
          oldTries: mySub.tries_left,
        },
      });
      return;
    }
    onBuy(sub.id);
  };

  const confirmBuy = () => {
    if (!confirmModal) return;
    const subId = confirmModal.sub.id;
    setConfirmModal(null);
    onBuy(subId);
  };

  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted">←</button>
        <div>
          <div className="text-[10px] uppercase text-muted font-btn">GF Style Room</div>
          <div className="text-2xl font-btn font-bold">Подписки</div>
        </div>
      </div>

      {/* ============ БЛОК «ВЫ СЕЙЧАС НА...» ============ */}
      {!loadingMy && mySub && (
        <div className="mb-6 rounded-3xl overflow-hidden animate-slide-up"
          style={{
            background: `linear-gradient(135deg, ${mySub.accent || '#D4AF37'} 20%, #1A1412 100%)`,
            border: `1px solid ${mySub.accent || '#D4AF37'}`,
            boxShadow: `0 8px 30px ${(mySub.accent || '#D4AF37')}30`,
          }}>
          <div className="p-5">
            <div className="text-[10px] uppercase tracking-wider2 text-white/70 font-btn mb-2">
              ✅ Вы сейчас на подписке
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="text-4xl">{mySub.emoji}</div>
              <div className="flex-1">
                <div className="text-xl font-btn font-bold text-white">{mySub.name}</div>
                <div className="text-xs text-white/80 font-btn">
  👑 Подписка на месяц · до {formatDate(mySub.expires_at)}
</div>
              </div>
            </div>

            {/* Прогресс-бар */}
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

            {/* Дни */}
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

            {/* Плашка заканчивается */}
            {mySub.days_left <= 3 && mySub.days_left > 0 && (
              <div className="mt-3 rounded-xl bg-red-500/20 border border-red-500/40 p-3 flex items-start gap-2">
                <span className="text-base">⏰</span>
                <div className="flex-1">
                  <div className="text-[11px] font-btn font-bold text-red-300">
                    Заканчивается через {mySub.days_left} {mySub.days_left === 1 ? 'день' : 'дня'}
                  </div>
                  <div className="text-[10px] text-white/70 font-btn mt-0.5">
                    Продли подписку, чтобы сохранить доступ
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============ СПИСОК ПОДПИСОК ============ */}
            <div className="space-y-4">
        {subs.filter(sub => !(sub.id === 'secret' && user?.secret_bought)).map(sub => {
          const isOpen = expanded === sub.id;
          const isSecret = sub.id === 'secret';
          const isActive = mySub && mySub.id === sub.id;
          const saving = calcSaving(sub);

          return (
            <div key={sub.id}
              className={`bg-card rounded-3xl overflow-hidden transition-all duration-300 ${isActive ? 'ring-2 ring-accent' : ''}`}
              style={{
                border: `1px solid ${isOpen ? sub.accent : '#2a1f1a'}`,
                boxShadow: isOpen ? `0 0 30px ${sub.accent}20` : 'none',
              }}>
              <button onClick={() => { haptic('light'); setExpanded(isOpen ? null : sub.id); }}
                className="w-full flex items-center justify-between px-5 py-5 text-left">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl ${isSecret ? 'animate-pulse-glow' : ''}`}
                    style={{ background: `${sub.accent}20`, border: `1px solid ${sub.accent}40` }}>
                    {sub.emoji}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="text-[10px] uppercase mb-0.5 font-btn" style={{ color: sub.accent }}>{sub.subtitle}</div>
                      {isActive && (
                        <div className="text-[9px] uppercase tracking-wider2 bg-accent text-bg px-1.5 py-0.5 rounded font-btn font-bold">
                          Активна
                        </div>
                      )}
                    </div>
                    <div className="text-base font-btn font-bold">{sub.name}</div>
                    <div className="flex items-center gap-2 mt-1 font-btn">
                      {sub.price_old > 0 && <span className="text-xs text-muted line-through">{sub.price_old}⭐️</span>}
                      <span className="text-base font-bold" style={{ color: sub.accent }}>   {sub.price}⭐️{sub.duration_days > 0 ? <span className="text-[11px] text-muted font-normal ml-0.5">/мес</span> : null} </span>
                    </div>
                  </div>
                </div>
                {!isSecret && <span className="text-lg" style={{ color: sub.accent, transform: isOpen ? 'rotate(180deg)' : 'rotate(0)' }}>⌄</span>}
              </button>

              {!isSecret && (
                <div className="overflow-hidden" style={{ maxHeight: isOpen ? 600 : 0 }}>
                  <div className="border-t border-border1 px-5 py-4">
                    {/* Выгода */}
                    {saving && saving.saving > 0 && (
                      <div className="mb-4 rounded-xl bg-green-500/10 border border-green-500/30 px-3 py-2.5">
                        <div className="text-[10px] uppercase text-green-400 font-btn font-bold mb-1">
                          💰 Выгода
                        </div>
                        <div className="text-[11px] text-title font-btn">
                          Поштучно: <span className="text-muted line-through">{saving.byPiece}⭐️</span>
                        </div>
                        <div className="text-[11px] text-title font-btn">
                          Экономия: <span className="text-green-400 font-bold">{saving.saving}⭐️</span>
                        </div>
                      </div>
                    )}

                    {/* Фичи */}
                    {sub.features && sub.features.length > 0 && (
                      <ul className="space-y-3 mb-5">
                        {(Array.isArray(sub.features) ? sub.features : []).map((f, i) => (
                          <li key={i} className="flex items-start gap-3 text-xs font-btn">
                            <span>{f.icon}</span>
                            <span>{f.text}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Кнопка */}
                    <button
                      onClick={() => handleBuy(sub)}
                      className="w-full py-4 rounded-2xl text-xs font-bold uppercase text-bg active:scale-[0.98] transition font-btn mb-2"
                      style={{ background: sub.accent }}>
                      {isActive   ? `👑 Продлить за ${sub.price}⭐️${sub.duration_days > 0 ? '/мес' : ''}`   : `Оформить за ${sub.price}⭐️${sub.duration_days > 0 ? '/мес' : ''}` }
                    </button>

                    <a href={BUY_STARS_URL} target="_blank" rel="noreferrer"
                      className="block w-full text-center border border-border2 text-muted2 py-3 rounded-2xl text-[11px] font-btn uppercase active:scale-95">
                      💰 Купить звёзды
                    </a>
                  </div>
                </div>
              )}

              {isSecret && (
                <div className="border-t border-border1 px-5 py-4">
                  <div className="text-xs text-muted mb-4 italic font-btn">Секретное предложение. Внутри — сюрприз 🎁</div>
                  <button onClick={() => handleBuy(sub)}
                    className="w-full py-4 rounded-2xl text-xs font-bold uppercase text-bg active:scale-[0.98] transition font-btn mb-2"
                    style={{ background: sub.accent }}>
                    Оформить за {sub.price}⭐️
                  </button>
                  <a href={BUY_STARS_URL} target="_blank" rel="noreferrer"
                    className="block w-full text-center border border-border2 text-muted2 py-3 rounded-2xl text-[11px] font-btn uppercase active:scale-95">
                    💰 Купить звёзды
                  </a>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ============ МОДАЛКА ПОДТВЕРЖДЕНИЯ ============ */}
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
            <button onClick={confirmBuy}
              className="w-full py-3.5 rounded-2xl text-xs font-bold uppercase text-bg font-btn mb-2"
              style={{ background: confirmModal.sub.accent }}>
              Продолжить
            </button>
            <button onClick={() => setConfirmModal(null)}
              className="w-full py-3 rounded-2xl text-xs font-btn text-muted border border-border2">
              Отмена
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

// ============ BUY TRIES ============
function BuyTriesScreen({ onBack, onBuy, user, triesPrice = 10 }) {
  const [count, setCount] = useState(5);
  const price = triesPrice;
  const total = count * price;
  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
      <h1 className="text-2xl font-btn font-bold mb-5">Попытки</h1>

      <div className="bg-card border border-border1 rounded-3xl p-6 mb-5 text-center">
        <div className="flex items-center justify-center gap-5 mb-5">
          <button onClick={() => setCount(c => Math.max(1, c - 1))} className="w-12 h-12 rounded-full border border-border2 text-2xl text-accent font-light">−</button>
          <div className="text-6xl font-btn font-bold text-title min-w-[120px]">{count}</div>
          <button onClick={() => setCount(c => Math.min(500, c + 1))} className="w-12 h-12 rounded-full border border-accentSoft text-2xl text-accent font-light">+</button>
        </div>
        <div className="flex gap-2 justify-center mb-6">
          {[5, 10, 25, 50].map(n => (
            <button key={n} onClick={() => setCount(n)}
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold font-btn ${count === n ? 'bg-accent text-bg border-accent' : 'border-border2 text-muted'}`}>
              {n}
            </button>
          ))}
        </div>
        <div className="text-[10px] uppercase text-muted mb-2 font-btn">Итого</div>
        <div className="text-4xl font-btn font-bold">{total}<span className="text-accent text-2xl ml-1">⭐️</span></div>
      </div>

      <div className="bg-card border border-border1 rounded-2xl p-4 mb-5">
        <div className="flex items-center justify-between">
          <div className="text-[10px] uppercase text-muted font-btn">Сейчас у тебя</div>
          <div className="flex items-center gap-2">
            <span className="text-3xl font-btn font-bold text-accent">{user?.balance ?? 0}</span>
            <span className="text-accent text-xl">✨</span>
          </div>
        </div>
      </div>

      <button onClick={() => onBuy(count)}
        className="w-full bg-accent text-bg py-4 rounded-2xl text-xs font-bold uppercase tracking-wider2 font-btn">
        Купить {count} за {total}⭐️
      </button>

      <a href={BUY_STARS_URL} target="_blank" rel="noreferrer"
        className="block w-full mt-2 text-center border border-border2 text-muted2 py-3 rounded-2xl text-xs font-btn uppercase active:scale-95">
        💰 Купить звёзды
      </a>
    </main>
  );
}

// ============ OWN TRIES ============
function OwnTriesScreen({ tries, unlimited, onBack, onToast, onUsed, onNoTries }) {
  const [humanImg, setHumanImg] = useState('');
  const [wbLink, setWbLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultImage, setResultImage] = useState(null);
  const fileRef = useRef(null);

  const onPickFile = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try {
      setHumanImg('');
      onToast('Обрабатываю фото…');
      const compressed = await compressImage(f);
      await new Promise(r => setTimeout(r, 150));
      setHumanImg(compressed);
      onToast('Фото загружено ✓');
    } catch { onToast('Не удалось прочитать фото. Выбери другое.'); }
  };
  const article = (wbLink.match(/catalog\/(\d{5,12})/i) || wbLink.match(/[?&]nm=(\d{5,12})/i) || wbLink.match(/(?<!\d)(\d{6,12})(?!\d)/))?.[1];
  const run = async () => {
    if (!unlimited && tries <= 0) return onNoTries();
    if (!humanImg) return onToast('Загрузите фото');
    if (!wbLink.trim()) return onToast('Вставьте ссылку или артикул');
    if (!article) return onToast('Не вижу артикула в этом тексте');
    setLoading(true);
    try {
      const d = await tryOnJob('/api/tryon-by-link', { humanImg, wbLink: wbLink.trim() });
      onUsed(d);
      if (d.success && d.resultUrl) { setResultImage(d.resultUrl); playReadySound(); haptic('medium'); }
      else onToast(d.error || 'Не получилось. Попробуй другое фото');
    } catch { onToast('Не удалось получить ответ. Проверь историю примерок.'); }
    finally { setLoading(false); }
  };

  if (loading) return <StudioLoading label="Создаём образ по фото" />;
  if (resultImage) return (
    <main className="px-5 pt-5 pb-28 animate-fade-in sr-font">
      <div className="sr-eyebrow mb-3">Результат</div>
      <img src={resultImage} alt="result" className="w-full mb-4" style={{ borderRadius: 22, border: '1px solid rgba(212,175,55,0.35)' }} onError={(e) => { e.target.src = 'https://placehold.co/600x800/1A1412/D4AF37?text=Фото'; }} />
      <div className="grid grid-cols-2 gap-2.5 mb-2.5">
        <button onClick={() => downloadImage(resultImage, 'style-room-own.jpg')} className="sr-btn sr-btn-gold">📥 Скачать</button>
        <button onClick={() => tgShare(resultImage)} className="sr-btn sr-btn-ghost">📤 Поделиться</button>
      </div>
      <button onClick={() => { setResultImage(null); setHumanImg(''); setWbLink(''); }} className="sr-btn sr-btn-ruby mb-2">Ещё раз</button>
      <button onClick={onBack} className="sr-btn sr-btn-ghost sr-btn-sm">← Назад</button>
    </main>
  );

  return (
    <main className="px-5 pt-5 pb-28 animate-fade-in sr-font">
      <button onClick={onBack} className="sr-back mb-4">← Назад</button>

      <div className="flex items-end justify-between gap-3 mb-5">
        <div>
          <div className="sr-eyebrow mb-1">Примерка по ссылке</div>
          <h1 className="sr-h1"><span className="section-name"><StudioIcon name="bag" size={23}/>Вещь мечты</span></h1>
        </div>
        <div className="sr-chip" style={{ padding: '7px 12px' }}>✨ <span className="sr-num" style={{ fontSize: 15, color: '#F7E2A6' }}>{unlimited ? '∞' : tries}</span></div>
      </div>

      <div className="sr-panel p-4 mb-3">
        <div className="sr-h2 mb-2">1 · Ссылка или артикул</div>
        <textarea rows={2} value={wbLink} onChange={(e) => setWbLink(e.target.value)} placeholder="Вставь ссылку Wildberries или артикул" className="sr-input" style={{ resize: 'none' }} />
        <div className="sr-small mt-1.5" style={article ? { color: '#F7E2A6' } : undefined}>{article ? `Артикул: ${article}` : 'Можно вместе с текстом — артикул найдём сами'}</div>
      </div>

      <div className="sr-panel p-4 mb-4">
        <div className="sr-h2 mb-2">2 · Твоё фото</div>
        <button onClick={() => fileRef.current?.click()} className="w-full flex items-center gap-3 text-left" style={{ padding: 10, borderRadius: 16, border: '1.5px dashed rgba(212,175,55,0.4)', background: 'rgba(4,22,15,0.5)' }}>
          {humanImg
            ? <img src={humanImg} alt="" className="shrink-0" style={{ width: 56, height: 72, objectFit: 'cover', borderRadius: 12, border: '1px solid rgba(212,175,55,0.5)' }} />
            : <span className="sr-row-ico shrink-0" style={{ width: 56, height: 56, fontSize: 24, borderRadius: 16 }}>📷</span>}
          <span className="flex-1">
            <span className="sr-text block" style={{ color: '#FFF8E7', fontWeight: 700 }}>{humanImg ? 'Фото загружено ✓' : 'Загрузить фото'}</span>
            <span className="sr-small block">{humanImg ? 'Нажми, чтобы заменить' : 'Хороший свет · полный рост · без фильтров'}</span>
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" onChange={onPickFile} className="hidden" />
      </div>

      <button onClick={run} disabled={!humanImg || !wbLink.trim()} className="sr-btn sr-btn-ruby">Примерить · 1 примерка</button>
    </main>
  );
}

// ============ HISTORY ============
function HistoryScreen({ onBack }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    postApi('/api/history').then(d => { if (d.success) setItems(d.items || []); }).catch(() => {}).finally(() => setLoading(false));
  }, []);
  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
      <h1 className="text-2xl font-btn font-bold mb-5"><span className="section-name"><StudioIcon name="history" size={23}/>Мои примерки</span></h1>
      {loading && <div className="text-center py-16 text-muted text-sm font-btn">Загрузка…</div>}
      {!loading && items.length === 0 && <EmptyState icon="dress" title="Пока пусто" text="Сделай первую примерку — она появится здесь" />}
      <div className="grid grid-cols-2 gap-3">
        {items.map(it => (
          <div key={it.id} className="bg-card border border-border1 rounded-2xl overflow-hidden">
            <div className="aspect-[3/4]">
              <img src={it.result_url} alt="" className="w-full h-full object-cover" onError={(e) => { e.target.src = 'https://placehold.co/400x500/1A1412/D4AF37?text=Style+Room'; }} />
            </div>
            <div className="p-2.5">
              <div className="text-[10px] text-muted line-clamp-2 h-[26px] mb-2">{it.product_name || 'Товар'}</div>
              <div className="grid grid-cols-3 gap-1">
                <button onClick={() => downloadImage(it.result_url, `style-room-${it.id}.jpg`)} className="bg-accent text-bg text-[10px] py-2 rounded-xl font-bold active:scale-95 transition">📥</button>
                <button onClick={() => tgShare(it.result_url)} className="bg-bgSoft border border-border2 text-accent text-[10px] py-2 rounded-xl active:scale-95 transition">📤</button>
                {it.product_wb_id ? <a href={wbUrl(it.product_wb_id)} target="_blank" rel="noreferrer" className="bg-bgSoft border border-border2 text-accent text-[10px] py-2 rounded-xl text-center">🛍</a> : <div />}
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

// ============ FAVORITES ============
function FavoritesScreen({ onBack, onPick, onToast }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState('all');
  const load = useCallback((c) => {
    setLoading(true);
    postApi('/api/favorites/list', { category: c === 'personal' ? 'all' : c }).then(d => { if (d.success) setItems(d.items || []); }).catch(() => {}).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(cat); }, [cat, load]);
  const unlike = async (productId) => {
    setItems(items.filter(x => x.id !== productId));
    try { await postApi('/api/favorites/toggle', { productId }); onToast('Убрано'); } catch {}
  };
  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
      <h1 className="text-2xl font-btn font-bold mb-5"><span className="section-name"><StudioIcon name="heart" size={23}/>Избранное</span></h1>
      <div className="relative -mx-5 mb-5">
  <div
    className="flex gap-2 overflow-x-auto no-scrollbar px-5 pb-1"
    style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
  >
    {CATEGORIES.map(c => {
      const active = cat === c.key;
      return (
        <button
          key={c.key}
          onClick={() => { haptic('light'); setCat(c.key); }}
          className={`shrink-0 whitespace-nowrap text-xs px-3.5 py-2 rounded-full border flex items-center gap-1.5 transition-all font-btn ${active ? 'bg-accent text-bg border-accent font-bold shadow-soft' : 'border-border2 text-muted2'}`}
        >
          <span>{c.emoji}</span>{c.label}
        </button>
      );
    })}
  </div>
</div>
      {loading && <div className="text-center py-16 text-muted text-sm font-btn">Загрузка…</div>}
      {!loading && items.length === 0 && <EmptyState icon="heart" title="Пока пусто" text="Нажимай ❤️ на товары — они появятся здесь" />}
      <div className="grid grid-cols-2 gap-3">
        {items.map(item => <ProductCard key={item.id} item={item} onPick={onPick} liked={true} onLike={unlike} />)}
      </div>
    </main>
  );
}

// ============ ACHIEVEMENTS ============
function AchievementsScreen({ onBack }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    postApi('/api/achievements').then(d => { if (d.success) setItems(d.items || []); }).catch(() => {}).finally(() => setLoading(false));
  }, []);
  const earned = items.filter(x => x.earned).length;
  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
      <h1 className="text-2xl font-btn font-bold mb-1"><span className="section-name"><StudioIcon name="medal" size={23}/>Достижения</span></h1>
      <p className="text-xs text-muted mb-5 font-btn">Открыто {earned} из {items.length}</p>
      {loading && <div className="text-center py-16 text-muted text-sm font-btn">Загрузка…</div>}
      <div className="grid grid-cols-2 gap-3">
        {items.map(a => (
          <div key={a.code} className={`rounded-2xl border p-4 text-center transition-all ${a.earned ? 'bg-card border-accentSoft shadow-soft' : 'bg-bgSoft border-border1 opacity-50'}`}>
            <div className="medal-art" data-earned={a.earned}>
              <StudioIcon name={({first_tryon:'medal',ten_tryons:'hanger',fifty_tryons:'spark',hundred:'crown',first_ref:'friends',three_refs:'gift',first_pay:'diamond',multi_tryon:'layers',own_product:'bag'})[a.code]||'medal'} size={26}/>
            </div>
            <div className="text-xs font-bold text-title mb-1 font-btn">{a.name}</div>
            <div className="text-[10px] text-muted leading-snug font-btn">{a.desc}</div>
            {a.earned && <div className="text-[9px] text-accent uppercase tracking-wider2 mt-2 font-btn">✓ Открыто</div>}
          </div>
        ))}
      </div>
    </main>
  );
}

// ============ LEADERBOARD ============
function LeaderboardScreen({ onBack, onPick, user, myRank }) {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([
      api(`/api/top-products`).then(r => r.body).catch(() => ({ items: [] })),
      api(`/api/leaderboard`).then(r => r.body).catch(() => ({ items: [] })),
    ]).then(([p, u]) => { setProducts(p.items || []); setUsers(u.items || []); }).finally(() => setLoading(false));
  }, []);
  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
      <h1 className="text-2xl font-btn font-bold mb-4"><span className="section-name"><StudioIcon name="crown" size={23}/>Лидеры</span></h1>

      {myRank && myRank.rank && (
        <div className="bg-gradient-to-r from-accent/20 to-accent/5 border border-accent rounded-2xl p-4 mb-5 animate-scale-in">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-accent text-bg flex items-center justify-center text-lg font-bold font-btn">#{myRank.rank}</div>
            <div className="flex-1">
              <div className="text-xs font-bold text-accent font-btn">Твоё место</div>
              <div className="text-[11px] text-muted font-btn">{myRank.my_count} примерок · из {myRank.total}</div>
            </div>
            <div className="text-2xl">🌟</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 mb-5">
        <button onClick={() => setTab('products')} className={`py-3 rounded-2xl border text-xs font-bold font-btn ${tab === 'products' ? 'bg-accent text-bg border-accent' : 'border-border2 text-muted'}`}>🔥 Товары</button>
        <button onClick={() => setTab('users')} className={`py-3 rounded-2xl border text-xs font-bold font-btn ${tab === 'users' ? 'bg-accent text-bg border-accent' : 'border-border2 text-muted'}`}>👥 Юзеры</button>
      </div>
      {loading && <div className="text-center py-16 text-muted text-sm font-btn">Загрузка…</div>}
      {!loading && tab === 'products' && (
        products.length === 0 ? <EmptyState icon="medal" title="Пока нет данных" text="Топы появятся после примерок" /> :
        <div className="grid grid-cols-2 gap-3">
          {products.map((p, i) => (
            <div key={p.id} className="relative animate-slide-up" style={{ animationDelay: `${i*0.05}s` }}>
              <div className="absolute top-2 left-2 z-10 w-7 h-7 rounded-full bg-accent text-bg flex items-center justify-center text-xs font-bold font-btn">#{i+1}</div>
              <ProductCard item={p} onPick={onPick} />
              <div className="absolute bottom-[70px] right-3 text-[10px] text-accent font-bold font-btn">🔥 {p.tryons}</div>
            </div>
          ))}
        </div>
      )}
      {!loading && tab === 'users' && (
        users.length === 0 ? <EmptyState icon="friends" title="Пока пусто" text="Юзеры с примерками появятся здесь" /> :
        <div className="space-y-2">
          {users.map((u, i) => {
            const isMe = u.tg_id === user?.tg_id;
            return (
              <div key={u.tg_id} className={`rounded-2xl p-3 flex items-center gap-3 animate-slide-up ${isMe ? 'bg-accent/15 border-2 border-accent' : 'bg-card border border-border1'}`}>
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold font-btn ${i === 0 ? 'bg-yellow-400 text-black' : i === 1 ? 'bg-gray-300 text-black' : i === 2 ? 'bg-amber-600 text-white' : 'bg-bgSoft text-muted'}`}>#{i+1}</div>
                <img src={u.photo_url || 'https://placehold.co/60x60/1A1412/D4AF37?text=U'} alt="" className="w-10 h-10 rounded-full object-cover border border-border2" />
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-medium truncate font-btn ${isMe ? 'text-accent' : ''}`}>{u.first_name || '—'} {isMe && '· ты'}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-btn font-bold text-accent">{u.tryons}</div>
                  <div className="text-[9px] uppercase text-muted font-btn">примерок</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

// ============ GIFT ============
function GiftScreen({ onBack, onToast, user }) {
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [giftUrl, setGiftUrl] = useState('');
  const total = count * 10;
  const create = async () => {
    setLoading(true);
    try {
      const d = await postApi('/api/gift/create', { tries: count });
      if (!d.invoiceLink) throw new Error(d.error || 'Ошибка');
      window.Telegram.WebApp.openInvoice(d.invoiceLink, (s) => {
        if (s === 'paid') {
          const link = `https://t.me/GFstyleroom_bot/app?startapp=gift_${d.giftCode}`;
          setGiftUrl(link);
          onToast('🎁 Подарок создан!');
        }
      });
    } catch (e) { onToast('Ошибка: ' + e.message); }
    finally { setLoading(false); }
  };
  const shareGift = () => {
    const text = `🎁 Дарю тебе ${count} примерок в GF Style Room! Открой:`;
    const url = `https://t.me/share/url?url=${encodeURIComponent(giftUrl)}&text=${encodeURIComponent(text)}`;
    window.Telegram?.WebApp?.openTelegramLink?.(url) || window.open(url, '_blank');
  };
  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
      <h1 className="text-2xl font-btn font-bold mb-2"><span className="section-name"><StudioIcon name="gift" size={23}/>Подарить подруге</span></h1>
      <p className="text-xs text-muted mb-5 font-btn">Купи примерки и отправь ссылку</p>
      {!giftUrl ? (
        <>
          <div className="bg-card border border-border1 rounded-3xl p-6 mb-5 text-center">
            <div className="flex items-center justify-center gap-5 mb-5">
              <button onClick={() => setCount(c => Math.max(1, c - 1))} className="w-12 h-12 rounded-full border border-border2 text-2xl text-accent font-light">−</button>
              <div className="text-5xl font-btn font-bold min-w-[100px]">{count}</div>
              <button onClick={() => setCount(c => Math.min(50, c + 1))} className="w-12 h-12 rounded-full border border-accentSoft text-2xl text-accent font-light">+</button>
            </div>
            <div className="text-[10px] uppercase text-muted mb-1 font-btn">Итого</div>
            <div className="text-3xl font-btn font-bold">{total}<span className="text-accent text-xl ml-1">⭐️</span></div>
          </div>
          <button onClick={create} disabled={loading} className="btn-shine w-full text-bg py-4 rounded-2xl text-xs font-bold uppercase disabled:opacity-40 font-btn">
            {loading ? 'Создаю…' : `Оплатить ${total}⭐️`}
          </button>
          <a href={BUY_STARS_URL} target="_blank" rel="noreferrer"
            className="block w-full mt-2 text-center border border-border2 text-muted2 py-3 rounded-2xl text-xs font-btn uppercase active:scale-95">
            💰 Купить звёзды
          </a>
        </>
      ) : (
        <div className="bg-card border border-accentSoft rounded-3xl p-6 text-center animate-bounce-in">
          <div className="text-5xl mb-4">🎉</div>
          <div className="text-xl font-btn font-bold mb-2">Подарок готов!</div>
          <div className="text-xs text-muted mb-5 font-btn">Отправь ссылку подруге</div>
          <div className="bg-bg border border-border1 rounded-2xl p-3 mb-4 break-all text-[10px] text-muted">{giftUrl}</div>
          <button onClick={shareGift} className="btn-shine w-full text-bg py-4 rounded-2xl text-xs font-bold uppercase font-btn">📤 Поделиться</button>
          <button onClick={() => setGiftUrl('')} className="w-full mt-3 text-xs text-muted py-2 font-btn">Создать ещё один</button>
        </div>
      )}
    </main>
  );
}

// ============ ADMIN SCREEN ============
function AdminScreen({ user, onBack, onToast, onCatalogRefreshed }) {
  const [tab, setTab] = useState('refresh');
  const [loading, setLoading] = useState(null);
  const [last, setLast] = useState(null);

  const CATS = [
    { key: 'autumn',    label: 'Осень',           emoji: '🍂' },
    { key: 'top',       label: 'Верх',            emoji: '👕' },
    { key: 'bottom',    label: 'Низ',             emoji: '👖' },
    { key: 'outerwear', label: 'Верхняя одежда',  emoji: '🧥' },
    { key: 'suit',      label: 'Костюмы',         emoji: '🥼' },
    { key: 'dress',     label: 'Платья',          emoji: '👗' },
  ];

  const refresh = (category) => {
    if (!user?.is_admin) return onToast('Нет доступа');
    if (loading) return onToast('Уже идёт пополнение');

    setLoading(category);
    setLast(null);
    const startedAt = Date.now();
    localStorage.setItem('admin_refresh_started', JSON.stringify({ category, startedAt }));
    onToast(`🔄 Пополняю…`);
    haptic('medium');

    postApi('/api/admin/refresh-catalog', { category })
      .then((d) => {
        const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
        const result = { category, elapsed, ...d };
        setLast(result);
        setLoading(null);
        localStorage.removeItem('admin_refresh_started');
        localStorage.setItem('admin_last_refresh', JSON.stringify(result));

        if (d.success) {
          onToast(`✅ +${d.added || 0} за ${elapsed}с`);
          onCatalogRefreshed?.();
        } else {
          onToast(`❌ ${d.reason || d.error || 'Ошибка'}`);
        }
      })
      .catch((e) => {
        setLast({ category, success: false, reason: 'Ошибка сети: ' + e.message });
        setLoading(null);
        localStorage.removeItem('admin_refresh_started');
        onToast('❌ Ошибка сети');
      });
  };

  useEffect(() => {
    try {
      const started = localStorage.getItem('admin_refresh_started');
      if (started) {
        const { category, startedAt } = JSON.parse(started);
        if (Date.now() - startedAt > 60000) localStorage.removeItem('admin_refresh_started');
        else setLoading(category);
      }
      const lastStr = localStorage.getItem('admin_last_refresh');
      if (lastStr) setLast(JSON.parse(lastStr));
    } catch {}
  }, []);

  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
      <div className="text-[10px] uppercase text-accent mb-1 font-btn">👑 Только для админа</div>
      <h1 className="text-2xl font-btn font-bold mb-2">Админка</h1>
      <p className="text-xs text-muted mb-5 font-btn">Пополнение и подчистка</p>

     <div className="grid grid-cols-2 gap-2 mb-6">
  <button onClick={() => setTab('refresh')} className={`py-3 rounded-2xl border text-xs font-bold uppercase tracking-wider2 font-btn ${tab === 'refresh' ? 'bg-accent text-bg border-accent' : 'border-border2 text-muted'}`}>🔄 Пополнение</button>
  <button onClick={() => setTab('cleanup')} className={`py-3 rounded-2xl border text-xs font-bold uppercase tracking-wider2 font-btn ${tab === 'cleanup' ? 'bg-accent text-bg border-accent' : 'border-border2 text-muted'}`}>🧹 Подчистка</button>
  <button onClick={() => setTab('banner')} className={`py-3 rounded-2xl border text-xs font-bold uppercase tracking-wider2 font-btn ${tab === 'banner' ? 'bg-accent text-bg border-accent' : 'border-border2 text-muted'}`}>📢 Баннер</button>
  <button onClick={() => setTab('subs')} className={`py-3 rounded-2xl border text-xs font-bold uppercase tracking-wider2 font-btn ${tab === 'subs' ? 'bg-accent text-bg border-accent' : 'border-border2 text-muted'}`}>👑 Тарифы</button>               <button onClick={() => setTab('usersubs')} className={`py-3 rounded-2xl border text-xs font-bold uppercase tracking-wider2 font-btn ${tab === 'usersubs' ? 'bg-accent text-bg border-accent' : 'border-border2 text-muted'}`}>👥 Юзеры</button>
</div>

      {tab === 'refresh' && (
        <>
          <button
            onClick={() => refresh('all')}
            disabled={!!loading}
            className="w-full bg-accent text-bg py-5 rounded-3xl text-xs font-bold uppercase tracking-wider2 mb-2 active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 font-btn"
          >
            {loading === 'all'
              ? <><span className="inline-block w-4 h-4 border-2 border-bg/40 border-t-bg rounded-full animate-spin" /> Пополняю…</>
              : <>🚀 Пополнить всё разом</>}
          </button>
          <p className="text-[10px] text-muted text-center mb-5 font-btn">Можно уйти — пополнение продолжится</p>

          <div className="text-[10px] uppercase text-muted mb-3 font-btn">Отдельные разделы</div>
          <div className="grid grid-cols-2 gap-3 mb-5">
            {CATS.map(c => (
              <button key={c.key} onClick={() => refresh(c.key)} disabled={!!loading}
                className="bg-card border border-border1 rounded-2xl p-4 text-left active:scale-[0.98] disabled:opacity-50 transition">
                <div className="text-3xl mb-2">{c.emoji}</div>
                <div className="text-xs font-bold mb-1 text-title font-btn">{c.label}</div>
                <div className="text-[10px] text-accent font-semibold font-btn">
                  {loading === c.key ? '⏳ Загрузка…' : '🔄 Пополнить'}
                </div>
              </button>
            ))}
          </div>

          {loading && (
            <div className="rounded-2xl p-4 border border-accent bg-accent/10 mb-5 animate-pulse">
              <div className="flex items-center gap-3">
                <span className="inline-block w-4 h-4 border-2 border-accent/40 border-t-accent rounded-full animate-spin" />
                <div className="text-xs font-bold text-accent font-btn">Идёт пополнение…</div>
              </div>
            </div>
          )}

          {last && !loading && (
            <div className={`rounded-2xl p-4 border mb-5 ${last.success ? 'bg-card border-accentSoft' : 'bg-card border-red-500/40'}`}>
              <div className="text-xs font-bold mb-2 font-btn">
                {last.success ? '✅ Готово' : '❌ Ошибка'} · {last.category === 'all' ? 'всё разом' : last.category}
                {last.elapsed && <span className="text-muted font-normal"> · {last.elapsed}с</span>}
              </div>
              {last.success ? (
                <div className="text-[11px] text-muted2 space-y-0.5 font-btn">
                  <div>➕ Новых: <b className="text-accent">{last.added || 0}</b></div>
                  <div>🔄 Обновлено: <b>{last.updated || 0}</b></div>
                  <div>⊘ Пропущено: <b>{last.failed || 0}</b></div>
                </div>
              ) : (
                <div className="text-[11px] text-muted2 leading-relaxed break-words font-btn">{last.reason || 'Не удалось'}</div>
              )}
            </div>
          )}
        </>
      )}

      {tab === 'cleanup' && <AdminCleanup onToast={onToast} onCatalogRefreshed={onCatalogRefreshed} />}
{tab === 'banner' && <AdminBanner onToast={onToast} />}
{tab === 'subs' && <AdminSubscriptions onToast={onToast} />}
      {tab === 'usersubs' && <AdminUserSubs onToast={onToast} />}
</main>
  );
}

// ============ ADMIN USER SUBS ============
function AdminUserSubs({ onToast }) {
  const [users, setUsers] = useState([]);
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [userSub, setUserSub] = useState(null);
  const [loadingSub, setLoadingSub] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, sRes] = await Promise.all([
        postApi('/api/admin/users-list', { query: q, limit: 50 }),
        postApi('/api/admin/subscriptions/list'),
      ]);
      if (uRes.success) setUsers(uRes.users || []);
      if (sRes.success) setSubs(sRes.items || []);
    } catch { onToast('Ошибка загрузки'); }
    finally { setLoading(false); }
  }, [q, onToast]);

  useEffect(() => { load(); }, [load]);

  const openUser = async (u) => {
    setSelectedUser(u);
    setLoadingSub(true);
    try {
      const d = await postApi('/api/admin/user-sub/get', { tgId: u.tg_id });
      if (d.success) setUserSub(d.sub);
    } catch {}
    finally { setLoadingSub(false); }
  };

  const refreshSub = () => { if (selectedUser) openUser(selectedUser); };

  const grant = async (subId) => {
    if (!selectedUser) return;
    if (!confirm(`Выдать «${subId}» юзеру ${selectedUser.first_name || selectedUser.tg_id}?`)) return;
    setBusy(true);
    try {
      const d = await postApi('/api/admin/user-sub/grant', { tgId: selectedUser.tg_id, subId });
      if (d.success) { onToast('✅ Выдано'); refreshSub(); }
      else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка сети'); }
    finally { setBusy(false); }
  };

  const revoke = async () => {
    if (!selectedUser) return;
    if (!confirm(`Забрать подписку у ${selectedUser.first_name || selectedUser.tg_id}?`)) return;
    setBusy(true);
    try {
      const d = await postApi('/api/admin/user-sub/revoke', { tgId: selectedUser.tg_id });
      if (d.success) { onToast('🗑 Забрано'); refreshSub(); }
      else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка сети'); }
    finally { setBusy(false); }
  };

  const addTries = async (count) => {
    if (!selectedUser) return;
    setBusy(true);
    try {
      const d = await postApi('/api/admin/user-sub/add-tries', { tgId: selectedUser.tg_id, count });
      if (d.success) { onToast(count > 0 ? `+${count}` : `${count}`); refreshSub(); }
      else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка сети'); }
    finally { setBusy(false); }
  };

  // ============ КАРТОЧКА ЮЗЕРА ============
  if (selectedUser) {
    const activeSub = userSub?.sub_id;
    return (
      <div>
        <button onClick={() => { setSelectedUser(null); setUserSub(null); }} className="text-xs text-muted mb-4 font-btn">← К списку</button>

        <div className="bg-card border border-border1 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-3">
            <img src={selectedUser.photo_url || 'https://placehold.co/60x60/1A1412/D4AF37?text=U'} alt="" className="w-12 h-12 rounded-full object-cover border border-border2" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-btn font-bold truncate">{selectedUser.first_name || '—'}</div>
              <div className="text-[10px] text-muted font-btn truncate">@{selectedUser.username || '—'} · <code>{selectedUser.tg_id}</code></div>
            </div>
          </div>
        </div>

        {/* Текущая подписка */}
        <div className="bg-card border border-border1 rounded-2xl p-4 mb-4">
          <div className="text-[10px] uppercase text-muted mb-2 font-btn">Текущая подписка</div>
          {loadingSub ? (
            <div className="text-center py-4 text-muted text-xs font-btn">Загрузка…</div>
          ) : userSub && userSub.sub_id ? (
            <div>
              <div className="text-lg font-btn font-bold text-accent mb-1">{userSub.sub_id}</div>
              <div className="text-[10px] text-muted font-btn mb-2">
                До {new Date(userSub.sub_expires_at).toLocaleDateString('ru-RU')}
              </div>
              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="bg-bgSoft rounded-xl p-2 text-center">
                  <div className="text-[9px] text-muted font-btn">Осталось</div>
                  <div className="text-lg font-btn font-bold text-accent">{userSub.sub_tries_left}</div>
                </div>
                <div className="bg-bgSoft rounded-xl p-2 text-center">
                  <div className="text-[9px] text-muted font-btn">Всего</div>
                  <div className="text-lg font-btn font-bold">{userSub.sub_tries_total}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-4 text-muted text-xs font-btn">Подписки нет</div>
          )}
        </div>

        {/* Управление примерками */}
        {userSub && userSub.sub_id && (
          <div className="bg-card border border-border1 rounded-2xl p-4 mb-4">
            <div className="text-[10px] uppercase text-muted mb-2 font-btn">Изменить примерки в подписке</div>
            <div className="grid grid-cols-3 gap-2 mb-2">
              <button onClick={() => addTries(5)} disabled={busy} className="bg-accent/15 border border-accent/40 text-accent py-2 rounded-xl text-xs font-btn">+5</button>
              <button onClick={() => addTries(10)} disabled={busy} className="bg-accent/15 border border-accent/40 text-accent py-2 rounded-xl text-xs font-btn">+10</button>
              <button onClick={() => addTries(25)} disabled={busy} className="bg-accent/15 border border-accent/40 text-accent py-2 rounded-xl text-xs font-btn">+25</button>
              <button onClick={() => addTries(-5)} disabled={busy} className="bg-red-500/15 border border-red-500/40 text-red-300 py-2 rounded-xl text-xs font-btn">−5</button>
              <button onClick={() => addTries(-10)} disabled={busy} className="bg-red-500/15 border border-red-500/40 text-red-300 py-2 rounded-xl text-xs font-btn">−10</button>
              <button onClick={() => {
                const n = prompt('Своё число (можно −):');
                if (n && !isNaN(Number(n))) addTries(Number(n));
              }} disabled={busy} className="bg-bgSoft border border-border2 py-2 rounded-xl text-xs font-btn">Своё</button>
            </div>
          </div>
        )}

        {/* Выдать новую подписку */}
        <div className="bg-card border border-border1 rounded-2xl p-4 mb-4">
          <div className="text-[10px] uppercase text-muted mb-2 font-btn">{userSub && userSub.sub_id ? 'Заменить подписку на:' : 'Выдать подписку:'}</div>
          <div className="space-y-2">
            {subs.map(s => (
              <button key={s.id} onClick={() => grant(s.id)} disabled={busy}
                className={`w-full py-3 rounded-xl text-xs font-btn font-bold active:scale-[0.98] disabled:opacity-50`}
                style={{ background: `${s.accent}20`, border: `1px solid ${s.accent}60`, color: s.accent }}>
                {s.emoji} {s.name} · {s.tries} примерок
              </button>
            ))}
          </div>
        </div>

        {/* Забрать */}
        {userSub && userSub.sub_id && (
          <button onClick={revoke} disabled={busy} className="w-full bg-red-500/10 border border-red-500/40 text-red-400 py-3 rounded-2xl text-xs font-bold uppercase font-btn">
            🗑 Забрать подписку
          </button>
        )}
      </div>
    );
  }

  // ============ СПИСОК ЮЗЕРОВ ============
  return (
    <div>
      <div className="bg-card border border-border2 rounded-2xl p-3 mb-3 flex items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по имени, @username или ID…"
          className="flex-1 bg-bg border border-border1 rounded-xl px-3 py-2.5 text-xs outline-none font-btn" />
        <button onClick={load} className="px-3 py-2.5 rounded-xl border border-border2 text-xs font-btn">🔄</button>
      </div>

      {loading && <div className="text-center py-8 text-muted text-xs font-btn">Загрузка…</div>}
      {!loading && users.length === 0 && <div className="text-center py-8 text-muted text-xs font-btn">Никого не найдено</div>}

      <div className="space-y-2">
        {users.map(u => (
          <button key={u.tg_id} onClick={() => openUser(u)}
            className="w-full bg-card border border-border1 rounded-2xl p-3 flex items-center gap-3 text-left active:scale-[0.99]">
            <img src={u.photo_url || 'https://placehold.co/40x40/1A1412/D4AF37?text=U'} alt="" className="w-10 h-10 rounded-full object-cover border border-border2" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-btn font-bold truncate">{u.first_name || '—'}</div>
              <div className="text-[10px] text-muted font-btn truncate">@{u.username || '—'} · <code>{u.tg_id}</code></div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-muted font-btn">✨ {u.balance}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ============ ADMIN SUBSCRIPTIONS ============
function AdminSubscriptions({ onToast }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // объект подписки или null
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await postApi('/api/admin/subscriptions/list');
      if (d.success) setItems(d.items || []);
      else onToast(d.error || 'Ошибка загрузки');
    } catch { onToast('Ошибка сети'); }
    finally { setLoading(false); }
  }, [onToast]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!editing) return;
    if (!editing.id || !editing.name) return onToast('Заполни ID и название');
    if (!Number.isFinite(editing.price)) return onToast('Некорректная цена');

    setSaving(true);
    try {
      const d = await postApi('/api/admin/subscriptions/update', { sub: editing });
      if (d.success) {
        onToast('✅ Сохранено');
        setEditing(null);
        load();
      } else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка сети'); }
    finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm(`Удалить подписку «${id}»?\nЭто необратимо.`)) return;
    try {
      const d = await postApi('/api/admin/subscriptions/delete', { id });
      if (d.success) { onToast('🗑 Удалено'); load(); }
      else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка сети'); }
  };

  const move = async (id, dir) => {
    const idx = items.findIndex(x => x.id === id);
    if (idx < 0) return;
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= items.length) return;
    const newItems = [...items];
    [newItems[idx], newItems[target]] = [newItems[target], newItems[idx]];
    const orders = newItems.map((x, i) => ({ id: x.id, sort_order: i }));
    setItems(newItems.map((x, i) => ({ ...x, sort_order: i })));
    try {
      await postApi('/api/admin/subscriptions/reorder', { orders });
    } catch {}
  };

  const createNew = () => {
    setEditing({
      id: 'new_' + Date.now().toString(36),
      name: 'Новая подписка',
      subtitle: '',
      emoji: '⭐',
      price: 100,
      price_old: 0,
      tries: 10,
      own_tries: 0,
      duration_days: 30,
      features: [],
      accent: '#D4AF37',
      image_url: '',
      bg_from: '#1A1412',
      bg_to: '#2A1F1A',
      sort_order: items.length,
      enabled: true,
    });
  };

  // ============ РЕДАКТОР ============
  if (editing) {
    return (
      <div>
        <button onClick={() => setEditing(null)} className="text-xs text-muted mb-4 font-btn">← Назад к списку</button>

        <div className="bg-card border border-border1 rounded-2xl p-4 mb-4">
          <div className="text-sm font-btn font-bold mb-4">Редактировать тариф</div>

          <label className="block mb-3">
            <div className="text-[10px] uppercase text-muted mb-1 font-btn">ID (латиница, без пробелов)</div>
            <input value={editing.id} onChange={(e) => setEditing({ ...editing, id: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
              className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
          </label>

          <label className="block mb-3">
            <div className="text-[10px] uppercase text-muted mb-1 font-btn">Название (видит юзер)</div>
            <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
          </label>

          <label className="block mb-3">
            <div className="text-[10px] uppercase text-muted mb-1 font-btn">Подзаголовок</div>
            <input value={editing.subtitle} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
              className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
          </label>

          <div className="grid grid-cols-3 gap-2 mb-3">
            <label className="block">
              <div className="text-[10px] uppercase text-muted mb-1 font-btn">Эмодзи</div>
              <input value={editing.emoji} onChange={(e) => setEditing({ ...editing, emoji: e.target.value })}
                className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn text-center" />
            </label>
            <label className="block">
              <div className="text-[10px] uppercase text-muted mb-1 font-btn">Цена ⭐️</div>
              <input type="number" min="0" value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) || 0 })}
                className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
            </label>
            <label className="block">
              <div className="text-[10px] uppercase text-muted mb-1 font-btn">Старая ⭐️</div>
              <input type="number" min="0" value={editing.price_old} onChange={(e) => setEditing({ ...editing, price_old: Number(e.target.value) || 0 })}
                className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            <label className="block">
              <div className="text-[10px] uppercase text-muted mb-1 font-btn">Примерок</div>
              <input type="number" min="0" value={editing.tries} onChange={(e) => setEditing({ ...editing, tries: Number(e.target.value) || 0 })}
                className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
            </label>
            <label className="block">
              <div className="text-[10px] uppercase text-muted mb-1 font-btn">Своих</div>
              <input type="number" min="0" value={editing.own_tries} onChange={(e) => setEditing({ ...editing, own_tries: Number(e.target.value) || 0 })}
                className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
            </label>
            <label className="block">
              <div className="text-[10px] uppercase text-muted mb-1 font-btn">Дней</div>
              <input type="number" min="0" value={editing.duration_days} onChange={(e) => setEditing({ ...editing, duration_days: Number(e.target.value) || 0 })}
                className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            <label className="block">
              <div className="text-[10px] uppercase text-muted mb-1 font-btn">Цвет акцента</div>
              <input type="color" value={editing.accent} onChange={(e) => setEditing({ ...editing, accent: e.target.value })}
                className="w-full h-10 bg-bg border border-border1 rounded-xl outline-none" />
            </label>
            <label className="block">
              <div className="text-[10px] uppercase text-muted mb-1 font-btn">Фон 1</div>
              <input type="color" value={editing.bg_from} onChange={(e) => setEditing({ ...editing, bg_from: e.target.value })}
                className="w-full h-10 bg-bg border border-border1 rounded-xl outline-none" />
            </label>
            <label className="block">
              <div className="text-[10px] uppercase text-muted mb-1 font-btn">Фон 2</div>
              <input type="color" value={editing.bg_to} onChange={(e) => setEditing({ ...editing, bg_to: e.target.value })}
                className="w-full h-10 bg-bg border border-border1 rounded-xl outline-none" />
            </label>
          </div>

          <label className="block mb-4">
            <div className="text-[10px] uppercase text-muted mb-1 font-btn">Картинка (URL, необязательно)</div>
            <input value={editing.image_url} onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
              placeholder="https://..."
              className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
          </label>

          {/* ФИЧИ */}
          <div className="mb-4">
            <div className="text-[10px] uppercase text-muted mb-2 font-btn">Фичи (что входит)</div>
            <div className="space-y-2 mb-2">
              {(editing.features || []).map((f, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input value={f.icon} onChange={(e) => {
                    const nf = [...editing.features]; nf[i] = { ...nf[i], icon: e.target.value };
                    setEditing({ ...editing, features: nf });
                  }} className="w-12 bg-bg border border-border1 rounded-xl px-2 py-2 text-sm text-center font-btn" />
                  <input value={f.text} onChange={(e) => {
                    const nf = [...editing.features]; nf[i] = { ...nf[i], text: e.target.value };
                    setEditing({ ...editing, features: nf });
                  }} className="flex-1 bg-bg border border-border1 rounded-xl px-3 py-2 text-sm font-btn" />
                  <button onClick={() => setEditing({ ...editing, features: editing.features.filter((_, j) => j !== i) })}
                    className="w-8 h-8 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-btn">✕</button>
                </div>
              ))}
            </div>
            <button onClick={() => setEditing({ ...editing, features: [...(editing.features || []), { icon: '✨', text: '' }] })}
              className="w-full py-2 rounded-xl border border-dashed border-border2 text-xs text-muted font-btn">
              + Добавить фичу
            </button>
          </div>

          <div className="flex items-center justify-between mb-4 bg-bgSoft border border-border1 rounded-xl p-3">
            <span className="text-xs font-btn">Показывать юзерам</span>
            <button onClick={() => setEditing({ ...editing, enabled: !editing.enabled })}
              className={`px-3 py-1.5 rounded-full text-[10px] font-bold font-btn ${editing.enabled ? 'bg-accent text-bg' : 'bg-bg border border-border2 text-muted'}`}>
              {editing.enabled ? '✓ ВКЛ' : 'ВЫКЛ'}
            </button>
          </div>

          <button onClick={save} disabled={saving}
            className="w-full bg-accent text-bg py-3.5 rounded-2xl text-xs font-bold uppercase font-btn mb-2 disabled:opacity-50">
            {saving ? '⏳ Сохраняю…' : '💾 Сохранить'}
          </button>

          {/* Кнопка удаления — только для существующих (не new_) */}
          {!editing.id.startsWith('new_') && (
            <button onClick={() => del(editing.id)}
              className="w-full bg-red-500/10 border border-red-500/40 text-red-400 py-3 rounded-2xl text-xs font-bold uppercase font-btn">
              🗑 Удалить тариф
            </button>
          )}
        </div>
      </div>
    );
  }

  // ============ СПИСОК ============
  if (loading) return <div className="text-center py-12 text-muted text-sm font-btn">Загрузка…</div>;

  return (
    <div>
      <p className="text-xs text-muted mb-4 font-btn">Тарифы подписок. Тапни — редактировать.</p>

      <button onClick={createNew}
        className="w-full mb-4 py-3 rounded-2xl border border-dashed border-accent/60 text-accent text-xs font-bold uppercase font-btn">
        + Создать новый тариф
      </button>

      <div className="space-y-3">
        {items.map((sub, idx) => (
          <div key={sub.id} className={`bg-card border rounded-2xl p-4 ${sub.enabled ? 'border-border1' : 'border-red-500/30 opacity-60'}`}
            style={{ background: `linear-gradient(135deg, ${sub.bg_from || '#1A1412'} 0%, ${sub.bg_to || '#2A1F1A'} 100%)` }}>
            <div className="flex items-center gap-3 mb-2">
              <div className="text-2xl">{sub.emoji}</div>
              <div className="flex-1">
                <div className="text-sm font-btn font-bold" style={{ color: sub.accent }}>{sub.name}</div>
                <div className="text-[10px] text-muted font-btn">{sub.subtitle}</div>
              </div>
              <div className="text-right">
                <div className="text-base font-btn font-bold">{sub.price}⭐️</div>
                {sub.price_old > 0 && <div className="text-[10px] text-muted line-through font-btn">{sub.price_old}⭐️</div>}
              </div>
            </div>
            <div className="text-[10px] text-muted mb-2 font-btn">
              {sub.tries} примерок · {sub.duration_days > 0 ? `${sub.duration_days} дней` : 'бессрочно'}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setEditing({ ...sub, features: sub.features || [] })}
                className="flex-1 bg-accent/20 border border-accent/40 text-accent py-2 rounded-xl text-[10px] font-btn uppercase">✏️ Изменить</button>
              <button onClick={() => move(sub.id, 'up')} disabled={idx === 0}
                className="w-9 py-2 rounded-xl border border-border2 text-muted text-xs disabled:opacity-30 font-btn">↑</button>
              <button onClick={() => move(sub.id, 'down')} disabled={idx === items.length - 1}
                className="w-9 py-2 rounded-xl border border-border2 text-muted text-xs disabled:opacity-30 font-btn">↓</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ ADMIN BANNER ============
function AdminBanner({ onToast }) {
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api(`/api/banner`).then(r => r.body).then(d => {
      setBanner(d.banner || { title: 'Ограниченное предложение', subtitle: 'СЕКРЕТНАЯ подписка', sub_id: 'secret', bg_from: '#E91E63', bg_to: '#880E4F', emoji: '🎁', enabled: true });
    }).catch(() => {
      setBanner({ title: 'Ограниченное предложение', subtitle: 'СЕКРЕТНАЯ подписка', sub_id: 'secret', bg_from: '#E91E63', bg_to: '#880E4F', emoji: '🎁', enabled: true });
    }).finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const d = await postApi('/api/admin/banner/update', { ...banner });
      if (d.success) onToast('✅ Сохранено');
      else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка сети'); }
    finally { setSaving(false); }
  };

  if (loading || !banner) return <div className="text-center py-12 text-muted text-sm font-btn">Загрузка…</div>;

  return (
    <div>
      <p className="text-xs text-muted mb-4 font-btn">Баннер в каталоге. Нажми — откроются подписки.</p>

      {/* Превью */}
      <div className="rounded-2xl overflow-hidden mb-4 p-4"
        style={{ background: `linear-gradient(135deg, ${banner.bg_from} 0%, ${banner.bg_to} 100%)` }}>
        <div className="flex items-center gap-3">
          <div className="text-3xl">{banner.emoji}</div>
          <div className="flex-1">
            <div className="text-[10px] uppercase text-white/70 font-btn">{banner.title}</div>
            <div className="text-sm font-btn font-bold text-white">{banner.subtitle}</div>
          </div>
          <div className="text-white text-2xl">→</div>
        </div>
      </div>

      <label className="block mb-3">
        <div className="text-[10px] uppercase text-muted mb-1 font-btn">Заголовок</div>
        <input value={banner.title} maxLength={100}
          onChange={(e) => setBanner({ ...banner, title: e.target.value })}
          className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
      </label>

      <label className="block mb-3">
        <div className="text-[10px] uppercase text-muted mb-1 font-btn">Подзаголовок</div>
        <input value={banner.subtitle} maxLength={100}
          onChange={(e) => setBanner({ ...banner, subtitle: e.target.value })}
          className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
      </label>

      <label className="block mb-3">
        <div className="text-[10px] uppercase text-muted mb-1 font-btn">Подписка (sub_id)</div>
        <select value={banner.sub_id}
          onChange={(e) => setBanner({ ...banner, sub_id: e.target.value })}
          className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn">
          <option value="secret">🎁 СЕКРЕТНАЯ</option>
          <option value="start">👌 START</option>
          <option value="medium">💥 MEDIUM</option>
          <option value="pro">👑 PRО</option>
        </select>
      </label>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <label className="block">
          <div className="text-[10px] uppercase text-muted mb-1 font-btn">Цвет 1</div>
          <input type="color" value={banner.bg_from}
            onChange={(e) => setBanner({ ...banner, bg_from: e.target.value })}
            className="w-full h-10 bg-bg border border-border1 rounded-xl outline-none" />
        </label>
        <label className="block">
          <div className="text-[10px] uppercase text-muted mb-1 font-btn">Цвет 2</div>
          <input type="color" value={banner.bg_to}
            onChange={(e) => setBanner({ ...banner, bg_to: e.target.value })}
            className="w-full h-10 bg-bg border border-border1 rounded-xl outline-none" />
        </label>
      </div>

      <label className="block mb-3">
        <div className="text-[10px] uppercase text-muted mb-1 font-btn">Эмодзи</div>
        <input value={banner.emoji} maxLength={4}
          onChange={(e) => setBanner({ ...banner, emoji: e.target.value })}
          className="w-full bg-bg border border-border1 rounded-xl px-3 py-2.5 text-sm outline-none font-btn" />
      </label>

      <div className="flex items-center justify-between mb-4 bg-card border border-border1 rounded-2xl p-3">
        <span className="text-xs font-btn">Показывать баннер</span>
        <button onClick={() => setBanner({ ...banner, enabled: !banner.enabled })}
          className={`px-3 py-1.5 rounded-full text-[10px] font-bold font-btn ${banner.enabled ? 'bg-accent text-bg' : 'bg-bgSoft border border-border2 text-muted'}`}>
          {banner.enabled ? '✓ ВКЛ' : 'ВЫКЛ'}
        </button>
      </div>

      <button onClick={save} disabled={saving}
        className="w-full bg-accent text-bg py-4 rounded-2xl text-xs font-bold uppercase font-btn disabled:opacity-50">
        {saving ? '⏳ Сохраняю…' : 'Сохранить баннер'}
      </button>
    </div>
  );
}

// ============ ADMIN CLEANUP ============
function AdminCleanup({ onToast, onCatalogRefreshed }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(null);

  const CATS = [
    { key: 'all',       label: 'Все',             emoji: '✨' },
    { key: 'autumn',    label: 'Осень',           emoji: '🍂' },
    { key: 'top',       label: 'Верх',            emoji: '👕' },
    { key: 'bottom',    label: 'Низ',             emoji: '👖' },
    { key: 'outerwear', label: 'Верх.одежда',     emoji: '🧥' },
    { key: 'suit',      label: 'Костюмы',         emoji: '🥼' },
    { key: 'dress',     label: 'Платья',          emoji: '👗' },
  ];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await postApi('/api/admin/products/list', { category: filter === 'all' ? null : filter });
      if (d.success) setItems(d.items || []);
      else onToast(d.error || 'Ошибка загрузки');
    } catch { onToast('Ошибка сети'); }
    finally { setLoading(false); }
  }, [filter, onToast]);

  useEffect(() => { load(); }, [load]);

  const act = async (action, productId, wbId) => {
    setBusy(productId);
    try {
      const d = await postApi('/api/admin/products/action', { action, productId, wbId });
      if (d.success) {
        onToast(d.message || '✅ Готово');
        haptic('medium');
        onCatalogRefreshed?.();
        if (action === 'delete') setItems(prev => prev.filter(x => x.id !== productId));
        else if (action === 'hide') setItems(prev => prev.map(x => x.id === productId ? { ...x, is_active: false } : x));
        else if (action === 'unhide') setItems(prev => prev.map(x => x.id === productId ? { ...x, is_active: true } : x));
        else if (action === 'pin') setItems(prev => prev.map(x => x.id === productId ? { ...x, is_pinned: true } : x));
        else if (action === 'unpin') setItems(prev => prev.map(x => x.id === productId ? { ...x, is_pinned: false } : x));
      } else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка сети'); }
    finally { setBusy(null); }
  };

  const rename = async (item) => {
    const newName = prompt('Новое название:', item.name);
    if (!newName || newName === item.name) return;
    setBusy(item.id);
    try {
      const d = await postApi('/api/admin/products/rename', { productId: item.id, newName });
      if (d.success) {
        setItems(prev => prev.map(x => x.id === item.id ? { ...x, name: d.name } : x));
        onToast('✏️ Переименовано');
        onCatalogRefreshed?.();
      } else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка сети'); }
    finally { setBusy(null); }
  };

  const clearCategory = async (mode) => {
    if (filter === 'all') return;
    const label = CATS.find(c => c.key === filter)?.label || filter;
    if (mode === 'delete') {
      if (!confirm(`УДАЛИТЬ ВСЕ товары из раздела «${label}»?`)) return;
      if (!confirm('Точно? Это необратимо.')) return;
    } else {
      if (!confirm(`Скрыть все товары из раздела «${label}»?`)) return;
    }
    setBusy('category');
    try {
      const d = await postApi('/api/admin/products/clear-category', { category: filter, mode });
      if (d.success) {
        onToast(mode === 'delete' ? `🗑 Удалено: ${d.affected}` : `🙈 Скрыто: ${d.affected}`);
        load();
        onCatalogRefreshed?.();
      } else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка сети'); }
    finally { setBusy(null); }
  };

  const filtered = q.trim()
    ? items.filter(x => (x.name || '').toLowerCase().includes(q.toLowerCase().trim()))
    : items;

  return (
    <div>
      <div className="bg-card border border-border2 rounded-2xl p-3 mb-3 flex items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по названию…"
          className="flex-1 bg-bg border border-border1 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-accentSoft font-btn" />
        <button onClick={load} className="px-3 py-2.5 rounded-xl border border-border2 text-xs font-btn">🔄</button>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-4 -mx-5 px-5">
        {CATS.map(c => {
          const active = filter === c.key;
          return (
            <button key={c.key} onClick={() => setFilter(c.key)}
              className={`whitespace-nowrap text-xs px-3 py-2 rounded-full border flex items-center gap-1.5 font-btn ${active ? 'bg-accent text-bg border-accent font-bold' : 'border-border2 text-muted2'}`}>
              <span>{c.emoji}</span>{c.label}
            </button>
          );
        })}
      </div>

      {filter !== 'all' && (
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button onClick={() => clearCategory('hide')} disabled={busy === 'category'}
            className="bg-card border border-orange-500/40 text-orange-300 py-3 rounded-2xl text-[10px] font-bold uppercase active:scale-[0.98] disabled:opacity-50 font-btn">
            🙈 Скрыть раздел
          </button>
          <button onClick={() => clearCategory('delete')} disabled={busy === 'category'}
            className="bg-card border border-red-500/40 text-red-400 py-3 rounded-2xl text-[10px] font-bold uppercase active:scale-[0.98] disabled:opacity-50 font-btn">
            🗑 Удалить раздел
          </button>
        </div>
      )}

      <div className="text-[10px] text-muted mb-3 font-btn">Товаров: <b className="text-title">{filtered.length}</b></div>

      {loading && <div className="text-center py-12 text-muted text-sm font-btn">Загрузка…</div>}
      {!loading && filtered.length === 0 && <div className="text-center py-12 text-muted text-sm font-btn">Пусто</div>}

      <div className="space-y-2">
        {filtered.map(item => (
          <div key={item.id} className={`bg-card border rounded-2xl overflow-hidden flex gap-3 ${item.is_active ? 'border-border1' : 'border-red-500/30 opacity-60'}`}>
            <div className="w-20 h-24 flex-shrink-0 bg-bgSoft">
              <ProductImage src={item.image_url} fallback={item.fallback_url} alt={item.name} className="w-full h-full" />
            </div>
            <div className="flex-1 min-w-0 py-2.5 pr-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[9px] uppercase text-accentSoft font-btn">{CATS.find(c => c.key === item.category)?.label || item.category}</span>
                {item.is_pinned && <span className="text-[9px] text-yellow-400">📌</span>}
                {!item.is_active && <span className="text-[9px] text-red-400 font-btn">СКРЫТ</span>}
              </div>
              <div className="text-[11px] text-title line-clamp-2 leading-snug mb-1">{item.name}</div>
              <div className="text-[10px] text-muted mb-1.5 font-btn">{item.price || '—'} · WB {item.wb_id}</div>
              <div className="flex flex-wrap gap-1">
                <button onClick={() => act(item.is_pinned ? 'unpin' : 'pin', item.id, item.wb_id)} disabled={busy === item.id}
                  className="text-[9px] px-2 py-1 rounded-lg border border-border2 text-muted2 disabled:opacity-40 font-btn">
                  {item.is_pinned ? '📌 Убрать' : '📌 Пин'}
                </button>
                {item.is_active ? (
                  <button onClick={() => act('hide', item.id, item.wb_id)} disabled={busy === item.id}
                    className="text-[9px] px-2 py-1 rounded-lg border border-border2 text-muted2 disabled:opacity-40 font-btn">🙈 Скрыть</button>
                ) : (
                  <button onClick={() => act('unhide', item.id, item.wb_id)} disabled={busy === item.id}
                    className="text-[9px] px-2 py-1 rounded-lg border border-accentSoft text-accent disabled:opacity-40 font-btn">👁 Вернуть</button>
                )}
                <button onClick={() => rename(item)} disabled={busy === item.id}
                  className="text-[9px] px-2 py-1 rounded-lg border border-border2 text-muted2 disabled:opacity-40 font-btn">✏️ Имя</button>
                <a href={wbUrl(item.wb_id)} target="_blank" rel="noreferrer"
                  className="text-[9px] px-2 py-1 rounded-lg border border-border2 text-muted2 font-btn">🛍 WB</a>
                <button onClick={() => { if (confirm('Удалить товар насовсем?')) act('delete', item.id, item.wb_id); }} disabled={busy === item.id}
                  className="text-[9px] px-2 py-1 rounded-lg border border-red-500/40 text-red-400 disabled:opacity-40 font-btn">🗑 Удалить</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ PROFILE ============
function ProfRow({icon,label,hint,onClick}){
  return <button className="account-row" onClick={onClick}>
    <StudioIcon name={icon} size={20}/><span>{label}</span>
    {hint&&<small>{hint}</small>}<StudioIcon name="chevron" size={16}/>
  </button>
}
const ProfGroup = ({ title, children }) => (
  <div className="mb-4">
    <div className="sr-eyebrow mb-2 px-1">{title}</div>
    <div className="sr-panel overflow-hidden" style={{ padding: 0 }}>{children}</div>
  </div>
);

function ProfileScreen({
  user, myRank, referral, onToast, onOpenTree, mySub,
  onOpenSubs, onOpenBuyTries, onOpenHistory, onOpenOwn, onOpenMulti, onOpenAchievements,
  onOpenLeaderboard, onOpenFavorites, onOpenAdmin, onOpenReferrals, onOpenClub,
}) {
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [ideaOpen, setIdeaOpen] = useState(false);
  const [ideaText, setIdeaText] = useState('');
  const [ideaLoading, setIdeaLoading] = useState(false);

  const redeemPromo = async () => {
    if (!promoCode.trim()) return;
    setPromoLoading(true);
    try {
      const d = await postApi('/api/redeem-promo', { code: promoCode.trim() });
      if (d.success) { onToast(d.unlimited ? '🎁 Безлимит!' : `🎁 +${d.tries}!`); setPromoOpen(false); setPromoCode(''); setTimeout(() => window.location.reload(), 1500); }
      else onToast(d.error || 'Ошибка');
    } catch { onToast('Ошибка'); } finally { setPromoLoading(false); }
  };
  const sendIdea = async () => {
    if (!ideaText.trim()) return;
    setIdeaLoading(true);
    try {
      const d = await postApi('/api/idea', { text: ideaText.trim() });
      if (d.success) { onToast('💡 Спасибо!'); setIdeaText(''); setIdeaOpen(false); } else onToast(d.error || 'Ошибка');
    } catch { onToast('Нет связи'); } finally { setIdeaLoading(false); }
  };

  const invited = referral ? (referral.referralCount || 0) + (referral.pendingReferrals || 0) : null;

  return (
    <main className="wardrobe">
      <div className="profile-id">
        <Avatar user={user}/>
        <div className="min-w-0 flex-1">
          <h1 className="truncate">{user?.first_name || 'Гость'}</h1>
          <p className="truncate">{user?.username?'@'+user.username:'GF Style Room'}</p>
        </div>
        <button className="profile-rank" onClick={onOpenLeaderboard}>
          <StudioIcon name="medal" size={18}/>{myRank?.rank?'№ '+myRank.rank+' из '+myRank.total:'Лидеры'}
        </button>
      </div>
      <section className="fitting-pass" aria-label="Баланс">
        <svg viewBox="0 0 180 170" aria-hidden="true" fill="none">
          {Array.from({length:8},(_,i)=><path key={i} d="M-25 178Q72 160 82 66T200-9" transform={'translate('+i*9+' '+i*4+')'} stroke="#e9cf89" strokeOpacity={.29-i*.024}/>)}
          <path d="M127 0v34m-8 9v-9h16v9" stroke="#f3d697" strokeWidth="2"/>
          <circle cx="127" cy="82" r="41" fill="#882325" stroke="#dfbc73"/>
          <circle cx="127" cy="82" r="36" stroke="#fbc783" strokeDasharray="1 4"/>
          <path d="M121 71a6 6 0 1 1 8 6q-2 .8-2 4l-20 12q-4 3 2 3h36q6 0 2-3l-20-12" stroke="#ffe0a2" strokeWidth="2.4" strokeLinecap="round"/>
          <path d="M74 23q1 10 9 11-8 1-9 11-1-10-9-11 8-1 9-11m86 94q1 8 7 9-6 1-7 9-1-8-7-9 6-1 7-9" fill="#ffe1a0"/>
        </svg>
        <span>Доступно примерок</span>
        <strong>{Date.parse(user?.unlimited_until)>Date.now()?'∞':Number(user?.balance||0)+Number(mySub?.tries_left||0)}</strong>
        <button onClick={onOpenBuyTries}><StudioIcon name="plus" size={16}/>Пополнить</button>
      </section>
      <div className="profile-library">
        <button onClick={onOpenHistory}><StudioIcon name="history" size={24}/>Мои примерки<StudioIcon name="chevron" size={15}/></button>
        <button onClick={onOpenFavorites}><StudioIcon name="heart" size={24}/>Избранное<StudioIcon name="chevron" size={15}/></button>
      </div>
      <section className="profile-perks">
        <button onClick={onOpenClub}>
          <span><StudioIcon name="gift"/>Бонусный клуб</span>
          <strong>{referral?.bonus_available ?? referral?.bonus_balance ?? user?.bonus_balance ?? '—'}</strong>
          <small>{referral?.bonuses_per_try || 10} бонусов = 1 примерка</small>
        </button>
        <button onClick={onOpenReferrals}>
          <span><StudioIcon name="friends"/>Друзья</span>
          <strong>{invited ?? '—'}</strong>
          <small>Пригласить ↗</small>
        </button>
      </section>
      <ProfGroup title="Гардероб">
        <ProfRow icon="bag" label="Вещь мечты" hint="по ссылке" onClick={onOpenOwn}/>
        <ProfRow icon="layers" label="Мульти" hint="скоро" onClick={onOpenMulti}/>
        <ProfRow icon="diamond" label="Подписки" onClick={onOpenSubs}/>
      </ProfGroup>
      <ProfGroup title="Личное">
        <ProfRow icon="fir" label="Ёлка желаний" onClick={onOpenTree}/>
        <ProfRow icon="medal" label="Достижения" onClick={onOpenAchievements}/>
        <ProfRow icon="idea" label="Предложить идею" onClick={() => setIdeaOpen(true)}/>
        {user?.is_admin && <ProfRow icon="admin" label="Админка" onClick={onOpenAdmin}/>}
      </ProfGroup>
      {/* Промокод */}
      {!promoOpen ? (
        <button onClick={() => setPromoOpen(true)} className="sr-btn sr-btn-ghost"><StudioIcon name="ticket" size={18}/>Ввести промокод</button>
      ) : (
        <div className="sr-panel p-4 animate-scale-in">
          <div className="flex gap-2">
            <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} aria-label="Промокод" enterKeyHint="done" autoComplete="off" autoCorrect="off" onKeyDown={e=>{if(e.key==='Enter'&&promoCode.trim()&&!promoLoading){e.currentTarget.blur();redeemPromo()}}} placeholder="Промокод" disabled={promoLoading} className="sr-input" style={{ textTransform: 'uppercase' }} />
            <button onClick={redeemPromo} disabled={promoLoading || !promoCode.trim()} className="sr-btn sr-btn-gold sr-btn-sm" style={{ width: 'auto' }}>{promoLoading ? '…' : 'OK'}</button>
          </div>
          <button onClick={() => { setPromoOpen(false); setPromoCode(''); }} className="sr-small mt-3">Отмена</button>
        </div>
      )}

      {/* Идея */}
      {ideaOpen && (
        <div className="sr-overlay" onClick={() => setIdeaOpen(false)}>
          <div className="sr-modal" style={{ textAlign: 'left' }} onClick={(e) => e.stopPropagation()}>
            <div className="sr-eyebrow mb-2">Идея</div>
            <div className="sr-h2 mb-3" style={{ fontSize: 18 }}>Что хочешь предложить?</div>
            <textarea value={ideaText} onChange={(e) => setIdeaText(e.target.value)} placeholder="Опиши идею…" rows={5} maxLength={2000} className="sr-input mb-3" style={{ resize: 'none' }} />
            <button onClick={sendIdea} disabled={ideaLoading || !ideaText.trim()} className="sr-btn sr-btn-gold mb-2">{ideaLoading ? '…' : 'Отправить'}</button>
            <button onClick={() => setIdeaOpen(false)} className="sr-btn sr-btn-ghost sr-btn-sm">Отмена</button>
          </div>
        </div>
      )}
    </main>
  );
}
// ============ SEARCH ============
function SearchScreen({ onPick, likedIds, onLike }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);


  const hideKeyboard = () => { try { inputRef.current?.blur(); } catch {} haptic('light'); };

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) { setResults([]); setLoading(false); setError(null); return; }
    setLoading(true);
    setError(null);

    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await api(`/api/search?q=${encodeURIComponent(query)}&limit=60`, { signal: ctrl.signal });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = r.body;
        if (d.success) setResults(d.items || []);
        else setError(d.error || 'Ошибка поиска');
      } catch (e) {
        if (e.name !== 'AbortError') { setError('Не удалось найти'); setResults([]); }
      } finally { if (!ctrl.signal.aborted) setLoading(false); }
    }, 300);

    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in">
      <h1 className="text-2xl font-btn font-bold mb-5"><span className="section-name"><StudioIcon name="search" size={23}/>Поиск</span></h1>

      <div className="relative mb-5">
        <input ref={inputRef} type="search" enterKeyHint="search" autoComplete="off" value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); hideKeyboard(); } }}
          placeholder="Найти одежду…"
          className="w-full bg-card border border-border1 rounded-2xl pl-11 pr-12 py-3.5 text-sm outline-none focus:border-accentSoft font-btn" />
        <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" />
        </svg>
        {q && (
          <button type="button" onClick={() => setQ('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border border-border2 text-muted flex items-center justify-center text-xs">✕</button>
        )}
      </div>

      {!q.trim() && <EmptyState icon="search" title="Что ищем?" text="Введи название: пальто, костюм, джинсы…" />}

      {loading && (
        <div className="flex items-center justify-center gap-3 py-16 text-muted text-sm font-btn">
          <span className="inline-block w-4 h-4 border-2 border-muted/30 border-t-accent rounded-full animate-spin" />
          Ищу…
        </div>
      )}

      {!loading && error && <EmptyState icon="spark" title="Ошибка" text={error} />}

      {!loading && !error && q.trim().length >= 2 && results.length === 0 && (
        <EmptyState icon="search" title="Ничего не найдено" text={`По запросу «${q.trim()}» ничего нет.`} />
      )}

      {!loading && results.length > 0 && (
        <>
          <div className="text-[10px] uppercase text-muted mb-3 font-btn">Найдено: <b className="text-title">{results.length}</b></div>
          <ProductGrid key={q.trim()} items={results} onPick={onPick} likedIds={likedIds} onLike={onLike}/>
        </>
      )}
    </main>
  );
}

// ============ STYLE TEST ============
function StyleTestScreen({ onBack, onPick }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const answer = (opt) => {
    haptic('medium');
    const newAnswers = [...answers, opt.cat];
    if (step < STYLE_QUESTIONS.length - 1) { setAnswers(newAnswers); setStep(step + 1); }
    else {
      const counts = {};
      newAnswers.forEach(c => counts[c] = (counts[c] || 0) + 1);
      const topCat = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      setLoading(true);
      api(`/api/catalog?category=${encodeURIComponent(topCat)}&limit=12`)
        .then(r => r.body)
        .then(d => setProducts(d.success ? d.items : []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  };

  if (loading) return <StudioLoading label="Подбираем одежду" />;

  if (products.length > 0) {
    return (
      <main className="px-5 pt-6 pb-24 animate-fade-in">
        <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
        <div className="text-center mb-6 animate-bounce-in">
          <div className="text-5xl mb-3">🎉</div>
          <h1 className="text-2xl font-btn font-bold mb-2">Твой стиль найден!</h1>
          <p className="text-xs text-muted font-btn">Мы подобрали вещи для тебя</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {products.slice(0, 12).map(item => <ProductCard key={item.id} item={item} onPick={onPick} />)}
        </div>
      </main>
    );
  }

  const q = STYLE_QUESTIONS[step];
  return (
    <main className="px-5 pt-6 pb-24 animate-fade-in min-h-[80vh] flex flex-col">
      <button onClick={onBack} className="w-8 h-8 rounded-full border border-border2 flex items-center justify-center text-muted mb-5">←</button>
      <div className="flex gap-1.5 mb-6">
        {STYLE_QUESTIONS.map((_, i) => <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-border2'} transition-all`} />)}
      </div>
      <div className="text-[10px] uppercase tracking-wider2 text-accent mb-2 font-btn">Тест · {step + 1} из {STYLE_QUESTIONS.length}</div>
      <h1 className="text-2xl font-btn font-bold mb-8">{q.q}</h1>
      <div className="space-y-3 flex-1">
        {q.options.map((opt, i) => (
          <button key={i} onClick={() => answer(opt)}
            className="w-full bg-card border border-border1 rounded-2xl p-4 flex items-center gap-4 active:scale-[0.98] transition hover:border-accent animate-slide-up"
            style={{ animationDelay: `${i * 0.1}s` }}>
            <div className="text-4xl">{opt.emoji}</div>
            <div className="text-left flex-1 font-medium font-btn text-sm">{opt.text}</div>
            <div className="text-accent text-xl">→</div>
          </button>
        ))}
      </div>
    </main>
  );
}

// ============ КАТАЛОГ ============
function CatalogTop({
  category, setCategory, referral, banner, hasActiveSub,
  onOpenTree, onOpenClub, onOpenOwn, onOpenReferrals, onOpenSubs,
}) {
  return (
    <div>
      <Offers {...{referral,banner,hasActiveSub,onOpenTree,onOpenClub,onOpenOwn,onOpenReferrals,onOpenSubs}}/>
      <nav className="studio-categories no-scrollbar" aria-label="Категории одежды">
        {CATEGORIES.map(c => (
          <button key={c.key} aria-pressed={category === c.key} onClick={(event) => {
            haptic();
            setCategory(c.key);
            event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }}><StudioIcon name={c.key==='personal'?'spark':c.key} size={16}/>{c.label}</button>
        ))}
      </nav>
    </div>
  );
}

function CatalogInvite({ link }) {
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const inputRef = useRef(null);
  const panelRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    panelRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [open]);
  const message = 'Давай подберём образ вместе! В GF Style Room можно примерять одежду с Wildberries на своём фото.';
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(message)}`;

  const send = (event) => {
    const tg = window.Telegram?.WebApp;
    if (!tg?.openTelegramLink) return;
    try {
      tg.openTelegramLink(shareUrl);
      event.preventDefault();
    } catch { /* Ссылка откроется в браузере. */ }
  };

  const copy = async () => {
    const ok = await copyText(link);
    if (!ok) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
    setFeedback(ok ? 'Ссылка скопирована' : 'Выдели и скопируй ссылку вручную');
  };

  return (
    <section className="catalog-invite">
      <div className="catalog-invite-line">
        <button aria-expanded={open} aria-controls="catalog-invite" onClick={() => { setOpen(!open); setFeedback(''); }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <circle cx="9" cy="8" r="4" /><path d="M2 21v-1a7 6 0 0114 0v1M20 6v6M17 9h6" />
          </svg>
          Пригласить друзей
        </button>
      </div>
      <div ref={panelRef} id="catalog-invite" hidden={!open}>
        <h2>Примеряйте вместе</h2>
        <p>В приглашении будет ссылка на каталог без твоих фотографий.</p>
        <input ref={inputRef} readOnly aria-label="Ссылка на каталог" value={link} onFocus={e => e.currentTarget.select()} />
        <div className="catalog-invite-actions">
          <a target="_blank" rel="noopener noreferrer" href={shareUrl} onClick={send}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M21 3 2 10q-2 1 0 2l5 2 11-7-8 8v5l3-3 5 4q1 1 2-1l3-16q0-2-2-1" />
            </svg>
            В Telegram
          </a>
          <button onClick={copy}>Копировать</button>
        </div>
        <p role="status">{feedback}</p>
      </div>
    </section>
  );
}

function BonusNotice({onOpen}){
  const [closed,setClosed]=useState(()=>sessionStorage.getItem('bonus_notice')==='closed')
  if(closed)return null
  return <aside className="bonus-notice">
    <button onClick={onOpen}><StudioIcon name="gift" size={19}/>10 бонусов = 1 примерка →</button>
    <button aria-label="Закрыть" onClick={()=>{sessionStorage.setItem('bonus_notice','closed');setClosed(true)}}>×</button>
  </aside>
}

function CatalogScreen({ onOpenTree, catalog, loading, error, retry, category, setCategory, onPick, likedIds, onLike, onOpenSubs, banner, inviteLink, hasActiveSub, onOpenOwn, referral, onOpenReferrals, onOpenClub }) {
  return (
    <main className="studio-page studio-catalog animate-fade-in">
      <CatalogTop
        category={category} setCategory={setCategory}
        referral={referral} banner={banner} hasActiveSub={hasActiveSub}
        onOpenTree={onOpenTree} onOpenClub={onOpenClub} onOpenOwn={onOpenOwn} onOpenReferrals={onOpenReferrals} onOpenSubs={onOpenSubs}
      />

      {loading ? (
        <div className="grid grid-cols-2 gap-3">{Array.from({length: 6}).map((_,i)=><div key={i} className="aspect-[3/4] shimmer rounded-2xl" />)}</div>
      ) : error ? (
        <div className="club-panel text-center" role="alert">
          <p>Не удалось загрузить каталог.</p>
          <button onClick={retry} className="club-action">Попробовать ещё раз</button>
        </div>
      ) : catalog.length === 0 ? (
        <EmptyState icon="bag" title={category === 'personal' ? 'Пока нечего показать' : 'Каталог пуст'}
          text={category === 'personal' ? 'Посмотри несколько товаров — мы подберём похожие' : 'Заходи чуть позже'} />
      ) : (
        <ProductGrid key={category} items={catalog} onPick={onPick} likedIds={likedIds} onLike={onLike}/>
      )}
      <BonusNotice onOpen={onOpenClub}/>
      <CatalogInvite link={inviteLink} />
    </main>
  );
}


// ============ APP ============
export default function App() {
  useEffect(()=>{
    const touch=e=>{if(e.target.closest?.('button:not(:disabled)'))haptic()}
    document.addEventListener('click',touch)
    return ()=>document.removeEventListener('click',touch)
  },[])
  const [user, setUser] = useState(null);
  const [maintenance, setMaintenance] = useState({ on: false, text: '' });
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showPersonalization, setShowPersonalization] = useState(false);
  const [oneTimeMsg, setOneTimeMsg] = useState(null);
  const [tab, setTab] = useState('catalog');
  const [tree,setTree]=useState(()=>new URLSearchParams(location.search).get('tree')||'')
  const [screen, setScreen] = useState(tree||location.search.includes('santa=1')?'tree':null);
  const [promoModal, setPromoModal] = useState(false);
  const [previousTab, setPreviousTab] = useState('catalog');
  const [catalog, setCatalog] = useState([]);
  const [catalogError, setCatalogError] = useState(false);
  const [startupError, setStartupError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => { window.scrollTo(0, 0); }, [screen, tab]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('personal');
  const [selected, setSelected] = useState(null);
  const [humanImg, setHumanImg] = useState('');
  const [resultImage, setResultImage] = useState(null);
  const [likedIds, setLikedIds] = useState(new Set());
  const [toast, setToast] = useState('');
  const [welcomeBonus, setWelcomeBonus] = useState(null);
  const [deepItem, setDeepItem] = useState(null); // вещь из ссылки соцсетей
  const [myRank, setMyRank] = useState(null);
  const [successAnimation, setSuccessAnimation] = useState(null);
  const [banner, setBanner] = useState(null);
  const [mySub, setMySub] = useState(null);
  const [mySubLoaded, setMySubLoaded] = useState(false);
const [subs, setSubs] = useState([]);
const [triesPrice, setTriesPrice] = useState(10);
const fileRef = useRef(null);

  const seed = useMemo(() => Math.random().toString(36).slice(2, 10), []);

  const showToast = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 3000); }, []);

  // 👥 Реферальная система
  const [referral, setReferral] = useState(null);      // сводка: счётчики, прогресс, ссылка
  const shownRewardIds = useRef(new Set());
  const exchangeId = useRef(null);
  const applyClubBalance = useCallback((data) => {
    setReferral(previous => ({
      ...previous, bonus_balance: data.balance, bonus_available: data.available,
      bonus_held: data.held, bonus_held_next_unlock: data.nextUnlock,
    }));
  }, []);
  const applyTries = useCallback(balance => setUser(u => u && { ...u, balance }), []);

  const applyReferral = useCallback((info) => {
    if (!info) return;
    setReferral(info);
    if (typeof info.balance === 'number') setUser(u => (u ? { ...u, balance: info.balance } : u));
    const freshFriends = (info.unseen || []).filter(x => !shownRewardIds.current.has('f' + x.id));
    const freshEvents = (info.unseen_events || []).filter(x => !shownRewardIds.current.has('e' + x.id));
    if (!freshFriends.length && !freshEvents.length) return;
    freshFriends.forEach(x => shownRewardIds.current.add('f' + x.id));
    freshEvents.forEach(x => shownRewardIds.current.add('e' + x.id));
    const toasts = [...freshFriends, ...freshEvents].map(x => x.text).filter(Boolean);
    if (toasts.length) {
      setToast(toasts[toasts.length - 1]);
      setTimeout(() => setToast(''), 4500);
    }
    postApi('/api/referral/seen', { ids: freshFriends.map(x => x.id), event_ids: freshEvents.map(x => x.id) }).catch(() => {});
  }, []);
  
  useEffect(() => {
    if (!user?.tg_id) return;
    const load = () => postApi('/api/referral/info').then(d => { if (d.success) applyReferral(d); }).catch(() => {});
    if (!referral?.link) load();
    const t = setInterval(load, 60000);
    const onVis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, [user?.tg_id, applyReferral, referral?.link]);
  const closeScreen = () => {
    setScreen(null);
    setTab(previousTab);
  };

  useEffect(() => {
    api(`/api/settings`).then(r => r.body).then(d => { if (d.maintenance) setMaintenance({ on: true, text: d.maintenance_text || '' }); }).catch(() => {});
    const t = setInterval(() => { api(`/api/settings`).then(r => r.body).then(d => setMaintenance({ on: d.maintenance, text: d.maintenance_text || '' })).catch(() => {}); }, 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    for (const [action, arg] of [
      ['setHeaderColor', '#071814'], ['setBackgroundColor', '#071814'], ['setBottomBarColor', '#071814'],
      ['ready'], ['expand'], ['disableVerticalSwipes'],
    ]) {
      try { tg?.[action]?.(arg); } catch { /* Older clients may lack a cosmetic method. */ }
    }
    const controller = new AbortController();
    postApi('/api/auth', { refCode: tg?.initDataUnsafe?.start_param }, controller.signal).then(d => {
      if (d.success && d.user?.tg_id) {
        setUser(d.user);
        if (d.referral) applyReferral(d.referral);
        if (d.is_new_user && d.first_free_tries > 0) { setWelcomeBonus(`🎁 +${d.first_free_tries} бесплатная примерка!`); setTimeout(() => setWelcomeBonus(null), 4500); }
                // 🎁 Обработка подарочной ссылки
        const sp = tg?.initDataUnsafe?.start_param || '';
        // 🔗 Ссылка на конкретную вещь из соцсетей
        const deepWb = (sp.match(/(?:^|_)p(\d{5,12})(?:_|$)/) || [])[1];
        if (deepWb) api(`/api/product-by-wb?wb=${deepWb}`).then(r => r.body).then(pd => { if (pd.success && pd.item) setDeepItem(pd.item); }).catch(() => {});
        if (sp.startsWith('gift_')) {
          postApi('/api/gift/claim', { giftCode: sp.replace('gift_', '') })
            .then(gd => {
              if (gd.success) {
                setUser(u => u ? { ...u, balance: (u.balance || 0) + gd.tries } : u);
                setToast(`🎁 +${gd.tries} примерок!`);
                setTimeout(() => setToast(''), 3000);
              } else {
                setToast(gd.error || 'Подарок не активирован');
                setTimeout(() => setToast(''), 3000);
              }
            })
            .catch(() => {});
        }
        api(`/api/banner`).then(r => r.body).then(b => { if (b.success && b.banner) setBanner(b.banner); }).catch(() => {});
        api(`/api/subscriptions`).then(r => r.body).then(s => { if (s.success && s.items) setSubs(s.items); }).catch(() => {});
        if (d.one_time_message) setOneTimeMsg(d.one_time_message);
        if (!tree && !d.user.onboarded && localStorage.getItem('gf_onboarded') !== '1') setShowOnboarding(true);
        else if (!tree && !d.user.personalized && !/(?:^|_)p\d{5,12}(?:_|$)/.test(sp)) setShowPersonalization(true); // у пришедших по ссылке на вещь тест не мешает
      } else setStartupError(d.error || 'Не удалось войти в GF Style Room.');
    }).catch(error => {
      if (controller.signal.aborted) return;
      setStartupError(!tg?.Serverless?.call || error.type === 'UNAUTHORIZED'
        ? 'Открой GF Style Room в обновлённом Telegram.'
        : 'Не удалось подключиться. Проверь интернет и попробуй ещё раз.');
    });
    return () => controller.abort();
  }, [retry, applyReferral]);

  useEffect(() => {
    if (!user?.tg_id) return;
    postApi('/api/favorites/list').then(d => { if (d.success && d.items) setLikedIds(new Set(d.items.map(x => x.id))); }).catch(() => {});
  }, [user?.tg_id]);

    useEffect(() => {
    if (!user?.tg_id) return;
    setMySubLoaded(false);
    const loadSub = () => {
      postApi('/api/my-subscription')
        .then(d => { if (d.success) setMySub(d.subscription); })
        .catch(() => {})
        .finally(() => setMySubLoaded(true));
    };
    loadSub();
    const t = setInterval(loadSub, 60000);
    return () => clearInterval(t);
  }, [user?.tg_id]);
  
    useEffect(() => {
    if (!user?.tg_id) return;
    postApi('/api/my-rank').then(d => { if (d.success) setMyRank(d); }).catch(() => {});
  }, [user?.tg_id]);

  const buySubscription = async (subId) => {
    haptic('medium');
    if (!user?.tg_id) return showToast('Откройте в Telegram');

    // Получаем данные подписки для анимации
    const subData = subs.find(s => s.id === subId);

    try {
      const d = await postApi('/api/create-invoice', { productType: `sub_${subId}` });
      if (!d.invoiceLink) throw new Error(d.error);

      window.Telegram.WebApp.openInvoice(d.invoiceLink, async (s) => {
        if (s === 'paid') {
          haptic('medium');
          // Ждём пока бэк обработает вебхук (2-3 сек) — делаем ретраи
          let newSub = null;
          for (let i = 0; i < 5; i++) {
            await new Promise(r => setTimeout(r, 1000));
            try {
              const md = await postApi('/api/my-subscription');
              if (md.success && md.subscription && md.subscription.id === subId) {
                newSub = md.subscription;
                break;
              }
            } catch {}
          }

          // Показываем анимацию
          setSuccessAnimation({
            sub: subData || { name: subId, emoji: '👑', accent: '#D4AF37' },
            subscription: newSub,
            isRenew: !!newSub,
          });

          // Обновляем user если нужно
          if (newSub) {
            setUser(u => u ? { ...u, sub_active: true } : u);
            setMySub(newSub);
          }

                              // Если купили secret — помечаем как купленный
          if (subId === 'secret') {
            setUser(u => u ? { ...u, secret_bought: true } : u);
            postApi('/api/auth').then(d => {
              if (d.success && d.user) setUser(d.user);
            }).catch(() => {});
          }
        }   // ← закрываем if (s === 'paid')
      });   // ← закрываем колбэк openInvoice
    } catch { showToast('Ошибка оплаты'); }
  };

  const buyTries = async (count) => {
    haptic('medium');
    if (!user?.tg_id) return showToast('Откройте в Telegram');
    try {
      const d = await postApi('/api/create-invoice', { productType: 'custom_tries', tries: count });
      if (!d.invoiceLink) throw new Error(d.error || 'Ошибка');
      window.Telegram.WebApp.openInvoice(d.invoiceLink, (s) => {
        if (s === 'paid') {
          showToast('Зачислено ✨');
          setTimeout(() => window.location.reload(), 1500);
        }
      });
    } catch (e) { showToast('Ошибка: ' + (e.message || '')); }
  };
  
  const buyOwnTries = async (count) => {
    haptic('medium');
    if (!user?.tg_id) return showToast('Откройте в Telegram');
    try {
      const d = await postApi('/api/create-invoice', { productType: 'custom_own_tries', ownTries: count });
      if (!d.invoiceLink) throw new Error(d.error);
      window.Telegram.WebApp.openInvoice(d.invoiceLink, (s) => { if (s === 'paid') { showToast('Зачислено ✨'); setTimeout(() => window.location.reload(), 1500); } });
    } catch { showToast('Ошибка'); }
  };

  const hasTries = () => (user?.balance || 0) > 0 || (mySub?.tries_left || 0) > 0 || (user?.unlimited_until && new Date(user.unlimited_until) > new Date());

  const updateTryBalance = (data) => {
    if (Number.isFinite(data.balance)) {
      setUser(u => ({ ...u, balance: data.balance, unlimited_until: data.unlimited_until ?? u.unlimited_until }));
    }
    if (Number.isFinite(data.sub_tries_left)) {
      setMySub(sub => sub ? { ...sub, tries_left: data.sub_tries_left } : sub);
    }
  };

  const runTryOn = async () => {
    if (!selected) return showToast('Выберите товар');
    if (!humanImg) return showToast('Загрузите фото');
    if (!hasTries()) return setPromoModal(true);
    haptic('medium');
    setTab('loading');
    try {
      const d = await tryOnJob('/api/tryon', { humanImg, itemId: selected.id });
      updateTryBalance(d);
      if (d.success && d.resultUrl) {
        setResultImage(d.resultUrl);
        setTab('result');
        playReadySound();
        haptic('medium');
      } else {
        showToast(d.error || 'Не получилось. Попробуй другое фото');
        setTab('upload');
      }
    } catch {
      showToast('Не удалось получить ответ. Проверь историю примерок.');
      setTab('catalog');
    }
  };

  const resetTryOn = () => { setTab('catalog'); setSelected(null); setResultImage(null); setHumanImg(''); };

  const shareRef = () => {
    haptic('medium');
    shareLink(referral?.link || makeRefLink(user?.tg_id));
  };

  const finishOnboarding = () => {
    // просим разрешение писать в чат — иначе бот не сможет прислать уведомления о наградах
    try { const tg = window.Telegram?.WebApp; if (tg?.initDataUnsafe?.user?.allows_write_to_pm !== true) tg?.requestWriteAccess?.(); } catch {}
    localStorage.setItem('gf_onboarded', '1');
    setShowOnboarding(false);
    postApi('/api/onboarded').catch(() => {});
  };

  const finishPersonalization = () => {
    setShowPersonalization(false);
    setUser(u => u ? { ...u, personalized: true } : u);
        loadCatalog(category);
  };

    // Запоминаем уже загруженные разделы на время сессии — возврат в раздел мгновенный
  const catalogCacheRef = useRef(new Map());
  const catalogReqRef = useRef(0);

  const loadCatalog = useCallback(async (cat, force = true) => {
    const token = ++catalogReqRef.current;
    const cache = catalogCacheRef.current;
    const hit = cache.get(cat);
    setCatalogError(false);

    // свежий кеш (до 3 минут) — показываем сразу, без запроса
    if (!force && hit && Date.now() - hit.at < 3 * 60 * 1000) {
      setCatalog(hit.items); setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const FIRST = cat==='personal'?40:12; // первая порция — маленькая, чтобы карточки появились быстро
      let url = `/api/catalog?category=${encodeURIComponent(cat)}&limit=${FIRST}&seed=${seed}`;
      if (cat === 'personal') {
        url = `/api/catalog-personal?limit=${FIRST}`;
      }
      const r = await api(url);
      const d = r.body;
      if (token !== catalogReqRef.current) return; // пока грузили, выбрали другой раздел
      if (!r.ok || !Array.isArray(d.items)) throw new Error('Invalid catalog');
      const first = d.items;
      setCatalog(first);
      setLoading(false);
      cache.set(cat, { items: first, at: Date.now() });

      // остальное подгружаем тихо в фоне и дописываем в конец списка
      if (cat !== 'personal' && first.length >= FIRST) {
        const r2 = await api(`/api/catalog?category=${encodeURIComponent(cat)}&limit=${100-FIRST}&offset=${FIRST}&seed=${seed}`).catch(() => null);
        if (!r2?.ok) return;
        const d2 = r2.body;
        if (token !== catalogReqRef.current) return;
        const more = d2.items || [];
        if (more.length) {
          const all = [...first, ...more];
          setCatalog(all);
          cache.set(cat, { items: all, at: Date.now() });
        }
      }
    } catch {
      if (token === catalogReqRef.current) { setCatalog(hit?.items || []); setLoading(false); setCatalogError(!hit); }
    }
  }, [seed]);

  useEffect(() => {
    if (!user?.tg_id) return;
    loadCatalog(category, false);
  }, [category, user?.tg_id, loadCatalog]);
  
  // 🔗 Пришли по ссылке из соцсетей (startapp=p12345678_syt) — сразу открываем нужную вещь
  useEffect(() => {
    if (deepItem && user?.tg_id) { handleProductPick(deepItem); setDeepItem(null); }
  }, [deepItem, user?.tg_id]);

  const handleProductPick = (item) => {
    setScreen(null);
    if (!hasTries()) setPromoModal(true);
    haptic('light');
    setSelected(item);
    setResultImage(null);
    setHumanImg('');
    setTab('upload');
    postApi('/api/view', { productId: item.id, category: item.category }).catch(() => {});
  };

  const toggleLike = async (productId) => {
    const wasLiked = likedIds.has(productId);
    setLikedIds(prev => {
      const s = new Set(prev);
      if (wasLiked) s.delete(productId); else s.add(productId);
      return s;
    });
    try {
      await postApi('/api/favorites/toggle', { productId });
    } catch {}
  };

  const onPickFile = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try {
      showToast('Обрабатываю фото…');
      const compressed = await compressImage(f);
      setHumanImg(compressed);
      showToast('Фото загружено ✓');
    } catch { showToast('Не удалось прочитать фото. Выбери другое.'); }
  };
  
  if (startupError) return (
    <main className="studio-page club min-h-screen flex flex-col justify-center text-center">
      <section role="alert" className="club-panel">
        <h1 className="studio-title">GF Style Room</h1>
        <p>{startupError}</p>
        <button className="club-action" onClick={() => { setStartupError(''); setRetry(n => n + 1); }}>
          Попробовать ещё раз
        </button>
        <a className="club-link justify-center" href={`https://t.me/${BOT_USERNAME}/app`}>Открыть в Telegram</a>
      </section>
    </main>
  );
  if (!user) return <div role="status" className="sr-only">Загрузка…</div>;
  if (maintenance.on && !user.is_admin) return <MaintenanceScreen text={maintenance.text} />;
  if (showOnboarding) return <Onboarding onDone={finishOnboarding} />;
  if (showPersonalization) return <PersonalizationTest user={user} onDone={finishPersonalization} onToast={showToast} />;

  const isTryOn = tab === 'upload' || tab === 'loading' || tab === 'result';

  const nav = <BottomNav active={tab} onChange={(key) => {
    if (key === 'subs' && tab !== 'subs') setPreviousTab(tab);
    document.activeElement?.blur?.()
    window.scrollTo({top:0,behavior:'instant'})
    setScreen(key === 'subs' ? 'subs' : null);
    setTab(key);
  }} />;

  const promoEl = promoModal && <PromoModal onClose={() => setPromoModal(false)}
    onOpenSubs={() => { setPromoModal(false); setPreviousTab(tab); setScreen('subs'); setTab('subs'); }}
    onInvite={() => { setPromoModal(false); shareRef(); }}
    onOpenClub={() => { setPromoModal(false); setScreen('club'); }}
    onSuccess={(d) => {
        setUser(u => ({ ...u, balance: (u.balance || 0) + d.tries, unlimited_until: d.unlimited ? new Date(Date.now() + 86400000).toISOString() : u.unlimited_until }));
        setPromoModal(false);
        showToast(d.unlimited ? '🎁 Безлимит на 24 часа' : `🎁 +${d.tries} на балансе`);
      }} />;
  if (screen === 'tree') return <><Page><Wishes initial={tree} onBack={()=>setScreen(null)}/></Page>{nav}</>
  if (screen === 'subs') return <><Page><Suspense fallback={null}><SubscriptionsXmas onBack={closeScreen} onBuy={buySubscription} subs={subs} user={user} triesPrice={triesPrice} onOpenGift={() => setScreen('gift')} onOpenInvite={shareRef} /></Suspense></Page>{nav}</>;
  if (screen === 'buyTries') return <><BuyTriesScreen onBack={() => setScreen(null)} onBuy={buyTries} user={user} />{nav}</>;
  if (screen === 'club') return <>
    <BonusClub user={user} info={referral} exchangeId={exchangeId} onInfo={applyReferral}
      onBack={() => setScreen(null)} onReferrals={() => setScreen('referrals')}
      onBalance={applyClubBalance} onTries={applyTries} />
    {toast && <div className="sr-toast">{toast}</div>}
    {nav}
  </>;
  if (screen === 'referrals') return <>
    <ReferralsScreen user={user} info={referral} onBack={() => setScreen(null)} onToast={showToast}
      onOpenClub={() => setScreen('club')} helpers={{ haptic, copyText, shareLink, makeRefLink }} />
    {toast && <div className="sr-toast">{toast}</div>}
    {nav}
  </>;
  if (screen === 'history') return <><HistoryScreen onBack={() => setScreen(null)} />{nav}</>;
  if (screen === 'own') return <>
    <OwnTriesScreen tries={(user.balance || 0) + (mySub?.tries_left || 0)} unlimited={!!(user.unlimited_until && new Date(user.unlimited_until) > new Date())}
      onBack={() => setScreen(null)} onToast={showToast} onNoTries={() => setPromoModal(true)}
      onUsed={updateTryBalance} />
    {promoEl}
    {toast && <div className="sr-toast">{toast}</div>}
    {nav}
  </>;
  if (screen === 'multi') return <><ComingSoonScreen onBack={() => setScreen(null)} title="Мульти-примерка в разработке" description="Скоро ты сможешь примерять сразу 2–3 вещи: топ + низ, платье + аксессуар и другие комбинации. Мы уже работаем над этим ✨" />{nav}</>;
  if (screen === 'favorites') return <><FavoritesScreen onBack={() => setScreen(null)} onPick={handleProductPick} onToast={showToast} />{nav}</>;
  if (screen === 'achievements') return <><AchievementsScreen onBack={() => setScreen(null)} />{nav}</>;
  if (screen === 'leaderboard') return <><LeaderboardScreen onBack={() => setScreen(null)} onPick={handleProductPick} user={user} myRank={myRank} />{nav}</>;
  if (screen === 'gift') return <><GiftScreen onBack={() => setScreen('subs')} onToast={showToast} user={user} />{nav}</>;
  if (screen === 'test') return <><StyleTestScreen onBack={() => setScreen(null)} onPick={handleProductPick} />{nav}</>;
  if (screen === 'admin') return <><AdminScreen user={user} onBack={() => setScreen(null)} onToast={showToast} onCatalogRefreshed={() => loadCatalog(category)} />{nav}</>;

    return (
    <Page key={tab}>
      {maintenance.on && user.is_admin && (
        <div className="sticky top-0 z-50 bg-yellow-500/90 text-black text-[10px] font-bold uppercase tracking-wider2 text-center py-1.5 font-btn">
          🚧 ТЕХ РЕЖИМ
        </div>
      )}

      {!isTryOn && tab==='catalog' && (
                <header className={`sticky ${maintenance.on ? 'top-6' : 'top-0'} z-40 bg-bg/85 backdrop-blur-md border-b px-4 py-3 flex items-center justify-between gap-2`} style={{ borderColor: 'rgba(212,175,55,0.25)' }}>
          <button onClick={() => setTab('profile')} className="flex items-center gap-2 active:scale-95 transition min-w-0 max-w-[130px] shrink">
            <Avatar user={user}/>
            <div className="text-left min-w-0">
              <div className="text-[11px] font-medium font-btn truncate text-[#F7F3E8]">{user.first_name || 'Гость'}</div>
              <div className="text-[10px] font-btn truncate text-[#C9A959]">@{user.username || 'user'}</div>
            </div>
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={() => { setScreen('buyTries'); }} className="xmas-pill flex items-center gap-1 px-2 py-1.5 rounded-full text-[11px] font-btn shrink-0">
              <StudioIcon name="spark" size={17}/>
              <span>{user.balance ?? 0}</span>
              <span className="text-[#D4AF37] font-bold">+</span>
            </button>
            <button onClick={() => { setPreviousTab(tab); setScreen('subs'); setTab('subs'); }} aria-label="Подписки"
              className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold active:scale-95 transition font-btn shrink-0 flex items-center gap-1 ${mySub ? 'text-bg' : 'xmas-pill'}`}
              style={mySub ? { background: `linear-gradient(135deg, ${mySub.accent || '#D4AF37'} 0%, ${mySub.accent || '#D4AF37'}CC 100%)`, boxShadow: `0 0 12px ${mySub.accent}80` } : undefined}>
              <Crown/> {mySub && <span>{mySub.tries_left}</span>}
            </button>
          </div>
        </header>
      )}
      
      {toast && <div className="sr-toast">{toast}</div>}
      {welcomeBonus && <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-accent text-bg text-xs px-4 py-2.5 rounded-full font-bold shadow-soft animate-slide-up font-btn">{welcomeBonus}</div>}

      {successAnimation && (
        <SubscriptionSuccess sub={successAnimation.sub} subscription={successAnimation.subscription} onClose={() => { setSuccessAnimation(null); loadCatalog(category); postApi('/api/my-subscription').then(d => { if (d.success) setMySub(d.subscription); }).catch(() => {}); }} />
      )}

      {oneTimeMsg && (
        <div className="fixed inset-0 bg-black/80 z-[70] flex items-center justify-center p-5 animate-fade-in" onClick={() => setOneTimeMsg(null)}>
          <div className="bg-card border border-accent rounded-3xl p-7 max-w-sm w-full text-center animate-bounce-in" onClick={(e) => e.stopPropagation()}>
            <div className="text-4xl mb-4">📣</div>
            <div className="text-sm text-title leading-relaxed mb-6 font-btn">{oneTimeMsg}</div>
            <button onClick={() => setOneTimeMsg(null)} className="w-full bg-accent text-bg py-3.5 rounded-2xl text-xs font-bold uppercase font-btn">Понятно</button>
          </div>
        </div>
      )}

                  {tab === 'catalog' && (
        <>
          <CatalogScreen onOpenTree={()=>{setTree('');setScreen('tree')}} catalog={catalog} loading={loading} category={category} setCategory={setCategory}
            onPick={handleProductPick} likedIds={likedIds} onLike={toggleLike}
            onOpenMulti={() => setScreen('multi')}
            onOpenSearch={() => setTab('search')}
            onOpenOwn={() => setScreen('own')}
            onOpenSubs={() => { setPreviousTab('catalog'); setScreen('subs'); setTab('subs'); }}
            banner={banner} inviteLink={referral?.link || makeRefLink(user.tg_id)} hasActiveSub={!!mySub || !mySubLoaded}
            error={catalogError} retry={() => loadCatalog(category)}
            referral={referral} onOpenReferrals={() => setScreen('referrals')} onOpenClub={() => setScreen('club')}
          />
          
        </>
      )}
      
      {tab === 'search' && <SearchScreen onPick={handleProductPick} likedIds={likedIds} onLike={toggleLike} />}

      {tab === 'profile' && (
        <ProfileScreen mySub={mySub} onOpenTree={()=>{setTree('');setScreen('tree')}} onOpenClub={() => setScreen('club')} user={user} myRank={myRank}
          onOpenSubs={() => { setPreviousTab('profile'); setScreen('subs'); setTab('subs'); }} onOpenBuyTries={() => setScreen('buyTries')}
          onOpenHistory={() => setScreen('history')} onOpenOwn={() => setScreen('own')}
          onOpenMulti={() => setScreen('multi')} onOpenAchievements={() => setScreen('achievements')}
          onOpenLeaderboard={() => setScreen('leaderboard')} onOpenFavorites={() => setScreen('favorites')}
          onOpenGift={() => setScreen('gift')} onOpenAdmin={() => setScreen('admin')} onToast={showToast} 
          referral={referral} onOpenReferrals={() => setScreen('referrals')}
        />
      )}

      {tab === 'upload' && selected && (
        <main className="px-5 pt-5 animate-fade-in">
          <button onClick={() => setTab('catalog')} className="text-xs text-muted mb-5 font-btn">← Назад</button>
          <div className="bg-card border border-border1 rounded-2xl overflow-hidden mb-6">
            <motion.div className="aspect-[4/3]"><ProductImage src={selected.image_url} fallback={selected.fallback_url} alt={selected.name} className="w-full h-full" /></motion.div>
            <div className="p-4">
              <div className="text-[10px] uppercase text-accentSoft mb-1 font-btn">{CATEGORIES.find(x => x.key === selected.category)?.label}</div>
              <div className="font-sans font-medium text-sm leading-snug">{selected.description || selected.name}</div>
              {selected.price && <div className="text-xs text-muted mt-1.5 font-btn">≈ {String(selected.price).replace(/^≈\s*/, '')}</div>}
              <a href={wbUrl(selected.wb_id)} target="_blank" rel="noreferrer" className="block text-xs text-accent mt-3 font-btn">🛍 Открыть на WB →</a>
            </div>
          </div>
          <button onClick={() => fileRef.current?.click()} className="w-full bg-card border border-dashed border-border2 rounded-2xl py-8 text-sm text-muted2 mb-3 flex flex-col items-center gap-2 active:scale-[0.99] transition font-btn">
            <span className="text-2xl">{humanImg ? '✓' : '📷'}</span>
            <span>{humanImg ? 'Фото загружено' : 'Загрузить фото'}</span>
            <span className="text-[10px] text-muted/70 mt-1 px-4 text-center">Хорошее освещение · полный рост · без фильтров</span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" onChange={onPickFile} className="hidden" />
          {humanImg && <img src={humanImg} alt="" className="w-full max-h-72 object-contain rounded-2xl mb-4 animate-fade-in" style={{ animationDuration: '0.6s' }} />}
          <button onClick={runTryOn} disabled={!humanImg} className="btn-shine w-full disabled:opacity-30 text-bg py-4 rounded-2xl text-xs font-bold uppercase mt-4 font-btn">
            Запустить примерку
          </button>
        </main>
      )}

      {tab === 'loading' && <StudioLoading label="Создаём образ по фото" />}

      {tab === 'result' && (
        <main className="px-5 pt-5 animate-fade-in">
          <div className="text-[10px] uppercase text-muted mb-3 font-btn">Результат</div>
          {resultImage && humanImg && <div className="mb-5 animate-scale-in"><BeforeAfter before={humanImg} after={resultImage} /></div>}
          {resultImage ? (
            <>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <button onClick={() => downloadImage(resultImage, `style-room-${selected?.wb_id || 'result'}.jpg`)} className="w-full bg-accent text-bg py-4 rounded-2xl text-xs font-bold uppercase font-btn">📥 Скачать</button>
                <button onClick={() => shareTryOn(resultImage, selected, user?.tg_id)} className="w-full border border-accentSoft text-accent py-4 rounded-2xl text-xs font-bold uppercase font-btn">📤 Поделиться</button>
              </div>
              {typeof window !== 'undefined' && window.Telegram?.WebApp?.shareToStory && (
                <button onClick={() => shareToStory(resultImage, selected, user?.tg_id)} className="xmas-cta w-full py-4 rounded-2xl text-xs font-bold uppercase font-btn mb-3 active:scale-[0.98] transition">📸 Выложить в сторис</button>
              )}
              <a href={wbUrl(selected?.wb_id)} target="_blank" rel="noreferrer" className="block w-full border border-border2 text-muted2 text-center py-3 rounded-2xl text-xs uppercase mb-3 font-btn">🛍 Открыть на WB</a>
            </>
          ) : <EmptyState icon="spark" title="Не получилось" text="Попробуй другое фото или товар" />}
          <button onClick={resetTryOn} className="w-full border border-border2 text-muted2 py-4 rounded-2xl text-sm font-btn">Вернуться</button>
        </main>
      )}

      {promoEl}

      {!isTryOn && nav}
    </Page>
  );
}
