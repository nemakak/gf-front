import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

// ============================================================
// НАСТРОЙКИ
// ============================================================
// false — после нажатия на боковую вкладку открывается окно, и анимация
//         печеньки стартует ТОЛЬКО когда человек коснётся самой печеньки.
// true  — анимация стартует сама через 0.8 сек после нажатия на вкладку
//         (удобно для записи рекламного ролика).
const AUTO_CRACK = false;

// ============================================================
// ПРЕДСКАЗАНИЯ (добавляй свои — копируй блок и меняй текст)
// e = эмодзи, t = заголовок, x = текст, item = вещь года,
// c = название цвета года, h = HEX цвета
// ============================================================
const FORTUNES = [
  { e: '🧸', t: 'Королева оверсайза', x: 'В 2027 тебя ждёт любовь к огромным свитерам и пальто на пару размеров больше. Уют станет твоим главным трендом.', item: 'свитер крупной вязки', c: 'Молочный', h: '#F3EBDD' },
  { e: '💚', t: 'Изумрудный год', x: 'Глубокий изумрудный принесёт тебе удачу и восхищённые взгляды. Купи вещь этого оттенка и не снимай!', item: 'изумрудное платье', c: 'Изумруд', h: '#0F8A5F' },
  { e: '👖', t: 'Те самые джинсы', x: 'Весной ты найдёшь джинсы, которые сядут как влитые. Будешь носить их так часто, что подруги начнут шутить.', item: 'прямые джинсы', c: 'Индиго', h: '#2F4A7A' },
  { e: '🕶️', t: 'Загадочная леди', x: 'Чёрное пальто, тёмные очки и уверенный шаг. В 2027 тебя будут запоминать с первой секунды.', item: 'чёрное длинное пальто', c: 'Чёрный', h: '#1A1A1A' },
  { e: '🎀', t: 'Нежный бант', x: 'Банты, ленты и мягкие юбки возвращаются. Позволь себе быть милой без всяких оправданий.', item: 'юбка с бантом', c: 'Пудровый', h: '#F4B6C8' },
  { e: '🧥', t: 'Кожаная героиня', x: 'Кожаная куртка станет твоей второй кожей. Носи её с платьями и удивляй контрастом.', item: 'кожаная куртка', c: 'Бордо', h: '#6D1A2B' },
  { e: '🌸', t: 'Весна в гардеробе', x: 'В 2027 в твоей жизни появится нежная пастель, и настроение станет ярче даже в самый серый день.', item: 'пастельный кардиган', c: 'Сакура', h: '#F7C6D9' },
  { e: '🏔️', t: 'Тёплая хюгге-зима', x: 'Самая уютная зима впереди: плед-пальто, шарф до пола и горячий какао в кармане. Мёрзнуть ты не будешь.', item: 'шарф-плед', c: 'Верблюд', h: '#C19A6B' },
  { e: '🪩', t: 'Блестящий выход', x: 'В 2027 найдётся повод для блёсток. Не откладывай платье с искрой «на потом» — это «потом» уже наступило.', item: 'платье с пайетками', c: 'Серебро', h: '#C0C6D0' },
  { e: '👜', t: 'Хозяйка аксессуаров', x: 'Шарфы, перчатки, сумки — именно они сделают твой образ узнаваемым. Одна яркая деталь решает всё.', item: 'яркая сумка', c: 'Алый', h: '#D7263D' },
  { e: '🤍', t: 'Минималистка', x: 'Оставь в шкафу 10 идеальных вещей — и почувствуешь невероятную лёгкость. Меньше вещей, больше стиля.', item: 'базовая белая рубашка', c: 'Белый', h: '#F7F7F2' },
  { e: '🏃‍♀️', t: 'Спорт-шик', x: 'Спортивные штаны с пальто, кроссовки с платьем — твои любимые «неправильные» сочетания станут трендом.', item: 'оверсайз-худи', c: 'Графит', h: '#3B3F46' },
  { e: '🦋', t: 'Винтажная душа', x: 'Ты влюбишься в винтаж. Загляни в секонд-хенд — там тебя ждёт настоящая жемчужина гардероба.', item: 'винтажный жакет', c: 'Горчица', h: '#D9A441' },
  { e: '🍒', t: 'Вишнёвый акцент', x: 'Вишнёвый — твой счастливый оттенок. Одна вещь этого цвета, и день сразу складывается удачно.', item: 'вишнёвый кардиган', c: 'Вишня', h: '#8E1B3A' },
  { e: '🌊', t: 'Морской бриз', x: 'В 2027 к тебе придёт лёгкость: полоски, бирюза и ощущение вечного отпуска, даже в понедельник.', item: 'полосатый лонгслив', c: 'Бирюза', h: '#2BB3B1' },
  { e: '🧣', t: 'Королева слоёв', x: 'Многослойность — твоя суперсила. Рубашка, жилет, кардиган и пальто сложатся в образ, который все захотят повторить.', item: 'удлинённый кардиган', c: 'Тёплый беж', h: '#D8C3A5' },
  { e: '👑', t: 'Бархатный сезон', x: 'Тебя ждёт бархат — мягкий, глубокий, дорогой на вид. Этот год будет выглядеть так, как ощущается: роскошно.', item: 'бархатный костюм', c: 'Сапфир', h: '#1E3A8A' },
  { e: '🌿', t: 'Дзен-стиль', x: 'Лён, свободный крой и спокойные тона. В 2027 ты наконец перестанешь спешить и начнёшь наслаждаться.', item: 'льняные брюки', c: 'Шалфей', h: '#9CAF88' },
  { e: '🔥', t: 'Огненный акцент', x: 'Красное платье изменит один из твоих вечеров. Не бойся быть в центре внимания — оно тебе к лицу.', item: 'красное платье', c: 'Красный', h: '#C8102E' },
  { e: '🧶', t: 'Вязаная мечта', x: 'Вязаный комплект станет твоей любимой вещью года. Мягкий, тёплый, с характером — как ты сама.', item: 'вязаный костюм', c: 'Кремовый', h: '#EADBC8' },
  { e: '🎨', t: 'Мастер эклектики', x: 'Смело сочетай несочетаемое: клетку с цветами, кожу с кружевом. В 2027 твой хаос выглядит как продуманный стиль.', item: 'клетчатая юбка', c: 'Лаванда', h: '#B7A6E0' },
  { e: '🐉', t: 'Азиатский драйв', x: 'Ты откроешь для себя азиатских дизайнеров. Их смелые силуэты и необычные ткани станут твоей фишкой.', item: 'объёмный бомбер', c: 'Оливковый', h: '#6B7B3A' },
  { e: '⭐', t: 'Звезда вечеринки', x: 'Тебя ждёт вечер, после которого все будут спрашивать, где ты взяла этот образ. Будь готова отвечать!', item: 'маленькое чёрное платье', c: 'Ночной синий', h: '#14213D' },
  { e: '☁️', t: 'Облачный день', x: 'Нежные светлые оттенки принесут тебе спокойствие. В 2027 даже суета будет выглядеть изящно.', item: 'светлое худи', c: 'Небесный', h: '#A8D0F0' },
  { e: '🍫', t: 'Шоколадный люкс', x: 'Коричневый — новый чёрный, и ты узнаешь об этом первой. Дорогой цвет для дорогого настроения.', item: 'коричневый тренч', c: 'Шоколад', h: '#4B2E24' },
  { e: '🌷', t: 'Цветочное настроение', x: 'Платье в цветочек подарит тебе самое романтичное лето. Не прячь нежность — она тебе очень идёт.', item: 'платье в цветочек', c: 'Пион', h: '#E97BA0' },
  { e: '🦢', t: 'Элегантная классика', x: 'Белая блузка и брюки со стрелками — формула, которая в 2027 откроет тебе любые двери.', item: 'брюки со стрелками', c: 'Айвори', h: '#F1EAD8' },
  { e: '🌙', t: 'Лунный шёлк', x: 'Атлас и шёлк будут струиться по тебе, как лунный свет. Идеальная юбка миди уже ждёт тебя.', item: 'атласная юбка миди', c: 'Шампань', h: '#E6CFA6' },
  { e: '❄️', t: 'Зимняя сказка', x: 'Белый пуховик сделает твою зиму сказочной. В нём ты будешь выглядеть как героиня новогоднего фильма.', item: 'белый пуховик', c: 'Снежный', h: '#EAF2FB' },
  { e: '🪄', t: 'Сюрприз-образ', x: 'В 2027 ты наденешь то, что сама от себя не ожидала. Смело бери вещь, которая немного пугает, — это она.', item: 'вещь с неожиданным принтом', c: 'Фуксия', h: '#D6247A' },
];

// ============================================================
// ХРАНЕНИЕ: «один раз на пользователя»
// ============================================================
const STORAGE_PREFIX = 'gf_fortune_2027_';

function storageKey() {
  const id = window.Telegram?.WebApp?.initDataUnsafe?.user?.id || 'guest';
  return STORAGE_PREFIX + id;
}
function readSaved() {
  try {
    const v = localStorage.getItem(storageKey());
    return v === null ? null : Number(v);
  } catch { return null; }
}
function writeSaved(i) {
  try { localStorage.setItem(storageKey(), String(i)); } catch {}
}
function haptic(t = 'medium') {
  try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {}
}
function hapticOk() {
  try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success'); } catch {}
}

// ============================================================
// КАРТИНКА ДЛЯ «СОХРАНИТЬ» (изумруд + золото)
// ============================================================
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  for (let n = 0; n < words.length; n++) {
    const test = line + words[n] + ' ';
    if (ctx.measureText(test).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, y);
      line = words[n] + ' ';
      y += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, y);
  return y;
}

async function buildImage(f) {
  try { await document.fonts.load('italic 600 60px "Playfair Display"'); } catch {}
  const W = 1080, H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#041A12');
  g.addColorStop(0.5, '#0B3B2A');
  g.addColorStop(1, '#052218');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // золотое сияние сверху
  const glow = ctx.createRadialGradient(W / 2, 260, 20, W / 2, 260, 560);
  glow.addColorStop(0, 'rgba(212,175,55,0.35)');
  glow.addColorStop(1, 'rgba(212,175,55,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // снежинки и искры
  for (let i = 0; i < 110; i++) {
    ctx.fillStyle = `rgba(247,226,166,${0.2 + Math.random() * 0.55})`;
    ctx.beginPath();
    ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 3.2 + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // двойная золотая рамка
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 5;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.strokeStyle = 'rgba(247,226,166,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  ctx.textAlign = 'center';

  ctx.fillStyle = '#D4AF37';
  ctx.font = '700 28px Montserrat, sans-serif';
  ctx.fillText('ПЕЧЕНЬКА С СУДЬБОЙ · 2027', W / 2, 140);

  ctx.font = '200px serif';
  ctx.fillText(f.e, W / 2, 380);

  ctx.fillStyle = '#FFF4CF';
  ctx.font = 'italic 600 74px "Playfair Display", Georgia, serif';
  ctx.fillText(f.t, W / 2, 520);

  // бумажка
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#F5EBD3';
  ctx.fillRect(110, 580, W - 220, 400);
  ctx.restore();
  ctx.strokeStyle = '#B8902B';
  ctx.lineWidth = 3;
  ctx.strokeRect(126, 596, W - 252, 368);

  ctx.fillStyle = '#3A1A1A';
  ctx.font = 'italic 38px "Playfair Display", Georgia, serif';
  wrapText(ctx, f.x, W / 2, 665, W - 360, 54);

  // цвет и вещь года
  ctx.fillStyle = f.h;
  ctx.beginPath();
  ctx.arc(W / 2 - 220, 1075, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F7E2A6';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#C9A959';
  ctx.font = '600 22px Montserrat, sans-serif';
  ctx.fillText('ЦВЕТ ГОДА', W / 2 - 170, 1062);
  ctx.fillStyle = '#FFF4CF';
  ctx.font = '600 30px Montserrat, sans-serif';
  ctx.fillText(f.c, W / 2 - 170, 1100);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#F7E2A6';
  ctx.font = '600 30px Montserrat, sans-serif';
  ctx.fillText(`Вещь года: ${f.item}`, W / 2, 1190);

  ctx.fillStyle = '#C9A959';
  ctx.font = '600 24px Montserrat, sans-serif';
  ctx.fillText('@GFstyleroom_bot', W / 2, 1270);

  return new Promise((res) => canvas.toBlob(res, 'image/png'));
}

// ============================================================
// АНИМАЦИИ (внутри компонента — index.css трогать не надо).
// В именах классов нет слов "card"/"Card" — иначе сработает
// глобальное стекло-правило [class*="card"] из index.css.
// ============================================================
const CSS = `
@keyframes gfTabIn { from { transform: translateX(110%); } to { transform: translateX(0); } }
@keyframes gfTabGlow {
  0%   { box-shadow: -4px 0 16px rgba(143,20,38,.55), 0 0 0 0 rgba(212,175,55,.55); }
  70%  { box-shadow: -4px 0 16px rgba(143,20,38,.55), 0 0 0 14px rgba(212,175,55,0); }
  100% { box-shadow: -4px 0 16px rgba(143,20,38,.55), 0 0 0 0 rgba(212,175,55,0); }
}
@keyframes gfTabBob { 0%,100% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-3px) rotate(-8deg); } }
.gf-tab {
  background: linear-gradient(135deg,#8F1426 0%,#5E0B18 60%,#4A0711 100%);
  border: 1px solid rgba(247,226,166,.7);
  border-right: none;
  animation: gfTabIn .7s cubic-bezier(.16,1,.3,1) 1.2s both, gfTabGlow 2.4s ease-out 2s infinite;
}
.gf-tab-emoji { animation: gfTabBob 2.6s ease-in-out 2s infinite; filter: drop-shadow(0 0 6px rgba(247,226,166,.7)); }
.gf-tab-star { position:absolute; top:7px; left:11px; font-size:9px; color:#F7E2A6; text-shadow:0 0 6px #F7E2A6; animation: gfTwinkle 1.6s ease-in-out infinite alternate; }
@keyframes gfTwinkle { from { opacity:.2; transform:scale(.7);} to { opacity:1; transform:scale(1.15);} }

.gf-panel {
  background: radial-gradient(ellipse at 50% 0%, rgba(212,175,55,.18) 0%, transparent 60%), linear-gradient(180deg,#0B3B2A 0%,#041A12 100%);
  border: 1px solid rgba(212,175,55,.6);
  box-shadow: 0 0 0 1px rgba(247,226,166,.12) inset, 0 20px 60px rgba(0,0,0,.6), 0 0 50px rgba(212,175,55,.18);
}
.gf-stage { position: relative; height: 260px; display:flex; align-items:center; justify-content:center; }

@keyframes gfAura { 0%,100% { transform: scale(1); opacity:.75; } 50% { transform: scale(1.12); opacity:1; } }
.gf-aura { position:absolute; width:230px; height:230px; border-radius:50%;
  background: radial-gradient(circle, rgba(247,226,166,.55) 0%, rgba(212,175,55,.22) 40%, transparent 70%);
  animation: gfAura 2.8s ease-in-out infinite; }
.gf-aura-hot { animation: gfAuraHot .8s ease-in forwards; }
@keyframes gfAuraHot { from { transform: scale(1); opacity:.8; } to { transform: scale(2.1); opacity:1; } }

@keyframes gfSpin { to { transform: rotate(360deg); } }
.gf-rays { position:absolute; width:300px; height:300px; border-radius:50%;
  background: repeating-conic-gradient(rgba(247,226,166,.28) 0deg 5deg, transparent 5deg 20deg);
  -webkit-mask-image: radial-gradient(circle, #000 12%, transparent 68%);
          mask-image: radial-gradient(circle, #000 12%, transparent 68%);
  animation: gfSpin 14s linear infinite; }
.gf-orbit { position:absolute; width:210px; height:210px; animation: gfSpin 12s linear infinite; }
.gf-orbit span { position:absolute; left:50%; top:50%; font-size:12px; color:#F7E2A6; text-shadow:0 0 8px rgba(247,226,166,.9);
  transform: rotate(var(--a)) translateY(-105px); }

@keyframes gfFloat { 0%,100% { transform: translateY(0) rotate(-4deg);} 50% { transform: translateY(-10px) rotate(4deg);} }
@keyframes gfDrop { from { transform: translateY(-120px) scale(.6) rotate(-30deg); opacity:0; } to { transform: translateY(0) scale(1) rotate(-4deg); opacity:1; } }
.gf-cookie { font-size:118px; line-height:1; cursor:pointer; position:relative; z-index:2; user-select:none;
  filter: drop-shadow(0 6px 18px rgba(0,0,0,.5)) drop-shadow(0 0 20px rgba(247,226,166,.55));
  animation: gfDrop .8s cubic-bezier(.34,1.56,.64,1) both, gfFloat 3.2s ease-in-out .8s infinite; }

@keyframes gfShake {
  0%   { transform: translate(0,0) rotate(0) scale(1); }
  10%  { transform: translate(-3px,1px) rotate(-6deg) scale(1.03); }
  20%  { transform: translate(4px,-2px) rotate(7deg) scale(1.05); }
  30%  { transform: translate(-5px,2px) rotate(-9deg) scale(1.07); }
  40%  { transform: translate(6px,-2px) rotate(10deg) scale(1.09); }
  55%  { transform: translate(-7px,3px) rotate(-12deg) scale(1.12); }
  70%  { transform: translate(8px,-3px) rotate(13deg) scale(1.15); }
  85%  { transform: translate(-9px,3px) rotate(-14deg) scale(1.18); }
  100% { transform: translate(0,0) rotate(0) scale(1.22); }
}
.gf-shake { animation: gfShake .8s ease-in forwards; filter: drop-shadow(0 0 34px rgba(247,226,166,.95)); }

@keyframes gfHalfL { from { transform: translate(0,0) rotate(0) scale(1.22);} to { transform: translate(-95px,70px) rotate(-48deg) scale(1); opacity:0; } }
@keyframes gfHalfR { from { transform: translate(0,0) rotate(0) scale(1.22);} to { transform: translate(95px,70px) rotate(48deg) scale(1); opacity:0; } }
.gf-half { position:absolute; font-size:118px; line-height:1; z-index:2; filter: drop-shadow(0 0 20px rgba(247,226,166,.8)); }
.gf-half-l { clip-path: inset(0 50% 0 0); animation: gfHalfL .9s ease-in .05s forwards; }
.gf-half-r { clip-path: inset(0 0 0 50%); animation: gfHalfR .9s ease-in .05s forwards; }

@keyframes gfFlash { 0% { opacity:0; transform:scale(.3);} 25% { opacity:1; } 100% { opacity:0; transform:scale(2.6);} }
.gf-flash { position:absolute; width:240px; height:240px; border-radius:50%; z-index:3; pointer-events:none;
  background: radial-gradient(circle, #FFF8E1 0%, rgba(247,226,166,.8) 30%, transparent 70%); animation: gfFlash .8s ease-out forwards; }
@keyframes gfRing { from { transform: scale(.2); opacity:.9; } to { transform: scale(2.4); opacity:0; } }
.gf-ring { position:absolute; width:150px; height:150px; border-radius:50%; border:2px solid #F7E2A6; box-shadow: 0 0 18px #D4AF37;
  pointer-events:none; animation: gfRing .9s ease-out forwards; }
@keyframes gfBurst { 0% { transform: translate(0,0) scale(0) rotate(0); opacity:1; } 100% { transform: translate(var(--dx),var(--dy)) scale(1.1) rotate(var(--r)); opacity:0; } }
.gf-part { position:absolute; left:50%; top:50%; z-index:4; pointer-events:none; color:#F7E2A6; text-shadow:0 0 8px rgba(247,226,166,.9);
  animation: gfBurst 1.1s cubic-bezier(.15,.8,.3,1) var(--d) forwards; }

@keyframes gfFall { from { transform: translateY(-30px) rotate(0); opacity:0; } 10% { opacity:1; } to { transform: translateY(420px) rotate(var(--r)); opacity:0; } }
.gf-conf { position:absolute; top:0; width:7px; height:12px; border-radius:2px; pointer-events:none; z-index:1; animation: gfFall var(--t) ease-in var(--d) forwards; }

@keyframes gfUnroll { from { clip-path: inset(0 0 100% 0); opacity:.6; } to { clip-path: inset(0 0 0 0); opacity:1; } }
.gf-scroll { animation: gfUnroll 1s cubic-bezier(.22,1,.36,1) both; filter: drop-shadow(0 10px 24px rgba(0,0,0,.45)); }
.gf-rod { height:10px; border-radius:6px; background: linear-gradient(180deg,#F7E2A6 0%,#D4AF37 50%,#8A6A12 100%); box-shadow: 0 2px 6px rgba(0,0,0,.4); }
.gf-paper {
  background: radial-gradient(ellipse at 50% 0%, #FFFBEF 0%, #F5EBD3 70%, #EAD9B4 100%);
  border-left: 1px solid #C9A959; border-right: 1px solid #C9A959;
  position: relative;
}
.gf-paper::before { content:''; position:absolute; inset:7px; border:1px solid rgba(143,20,38,.35); pointer-events:none; }

@keyframes gfPop { 0% { transform: scale(0) rotate(-30deg); opacity:0; } 70% { transform: scale(1.25) rotate(8deg); opacity:1; } 100% { transform: scale(1) rotate(0); opacity:1; } }
.gf-pop { animation: gfPop .7s cubic-bezier(.34,1.56,.64,1) both; }
@keyframes gfWord { from { opacity:0; transform: translateY(8px); filter: blur(4px); } to { opacity:1; transform: translateY(0); filter: blur(0); } }
.gf-word { display:inline-block; margin-right:.28em; animation: gfWord .5s ease-out both; }
@keyframes gfGoldSweep { from { background-position: 200% 0; } to { background-position: -100% 0; } }
.gf-title { background: linear-gradient(100deg,#6E0F1F 0%,#8F1426 35%,#E0B54A 50%,#8F1426 65%,#6E0F1F 100%); background-size: 250% 100%;
  -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; animation: gfGoldSweep 3.2s ease-in-out 1.2s infinite; }
@keyframes gfRise { from { opacity:0; transform: translateY(14px);} to { opacity:1; transform: translateY(0);} }
.gf-rise { animation: gfRise .6s ease-out both; }

.gf-cta { position:relative; overflow:hidden;
  background: linear-gradient(135deg,#8F1426 0%,#5E0B18 55%,#4A0711 100%);
  border:1px solid rgba(247,226,166,.65); color:#F7E2A6;
  box-shadow: 0 4px 18px rgba(143,20,38,.45), 0 0 12px rgba(212,175,55,.25); }
.gf-cta::before { content:''; position:absolute; top:0; left:-100%; width:100%; height:100%;
  background: linear-gradient(90deg, transparent, rgba(247,226,166,.38), transparent); animation: btnShine 3s infinite; pointer-events:none; }
.gf-ghost { border:1px solid rgba(212,175,55,.5); color:#E8CF86; background: rgba(6,32,23,.6); }
`;

const SPARKS = Array.from({ length: 8 }, (_, i) => i * 45);

// частицы взрыва (детерминированные, чтобы не мигали при ререндере)
const PARTS = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2 + (i % 2) * 0.15;
  const d = 90 + ((i * 37) % 90);
  return {
    dx: Math.round(Math.cos(a) * d),
    dy: Math.round(Math.sin(a) * d),
    r: ((i * 53) % 360) - 180,
    s: 10 + (i % 4) * 4,
    d: (i % 5) * 0.03,
    g: ['✦', '✧', '•', '❄', '✦', '★'][i % 6],
  };
});
const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 4.6 + (i % 3) * 2) % 100,
  d: (i % 7) * 0.12,
  t: 1.6 + (i % 5) * 0.25,
  r: ((i * 71) % 540) - 270,
  c: ['#D4AF37', '#F7E2A6', '#8F1426', '#1F8A5F', '#F7E2A6'][i % 5],
}));

// ============================================================
// КОМПОНЕНТ: боковая вкладка + окно. Рендерить ОДИН раз в App.jsx
// ============================================================
export default function NewYearFortune({ visible = true }) {
  const [saved, setSaved] = useState(() => readSaved()); // индекс выпавшего или null
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState('ready'); // ready | shake | burst | result
  const [fortune, setFortune] = useState(null);
  const [msg, setMsg] = useState('');
  const timers = useRef([]);
  const picked = useRef(null);

  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clearTimers, []);

  const startCrack = () => {
    if (stage !== 'ready') return;
    haptic('light');
    const idx = Math.floor(Math.random() * FORTUNES.length);
    picked.current = idx;
    setFortune(FORTUNES[idx]);
    setStage('shake');
    later(() => { haptic('heavy'); setStage('burst'); }, 800);
    later(() => {
      writeSaved(idx);   // «съели» печеньку — вкладка пропадёт
      setSaved(idx);
      hapticOk();
      setStage('result');
    }, 1750);
  };

  const openModal = () => {
    haptic('medium');
    clearTimers();
    setMsg('');
    setFortune(null);
    setStage('ready');
    setOpen(true);
  };
  // автозапуск анимации (если AUTO_CRACK = true)
  useEffect(() => {
    if (open && AUTO_CRACK && stage === 'ready') {
      const t = setTimeout(startCrack, 800);
      return () => clearTimeout(t);
    }
  }, [open]); // eslint-disable-line

  const close = () => { clearTimers(); setOpen(false); };

  const shareText = () => {
    if (!fortune) return;
    haptic('light');
    const text = `🥠 Печенька с судьбой предсказала мне на 2027: «${fortune.t}»\n${fortune.x}\n\nУзнай свой образ 👉 @GFstyleroom_bot`;
    const u = `https://t.me/share/url?url=${encodeURIComponent('https://t.me/GFstyleroom_bot')}&text=${encodeURIComponent(text)}`;
    try {
      if (window.Telegram?.WebApp?.openTelegramLink) window.Telegram.WebApp.openTelegramLink(u);
      else window.open(u, '_blank');
    } catch { window.open(u, '_blank'); }
  };

  const saveImage = async () => {
    if (!fortune) return;
    haptic('light');
    const blob = await buildImage(fortune);
    if (!blob) return;
    const file = new File([blob], 'fortune-2027.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'fortune-2027.png';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setMsg('Картинка сохранена ✨');
  };

  const showTab = visible && saved === null && !open;
  const words = fortune ? fortune.x.split(' ') : [];

  return createPortal(
    <>
      <style>{CSS}</style>

      {/* БОКОВАЯ ВКЛАДКА: выезжает через 1.2 сек, после открытия пропадает навсегда */}
      {showTab && (
        <button
          onClick={openModal}
          aria-label="Печенька с судьбой"
          className="gf-tab fixed right-0 top-[35%] z-[90] w-12 h-24 text-white flex items-center justify-center rounded-l-full active:scale-95 transition-transform"
        >
          <span className="gf-tab-star">✦</span>
          <span className="gf-tab-emoji text-2xl">🥠</span>
        </button>
      )}

      {/* ОКНО (создаётся только после нажатия на вкладку) */}
      {open && (
        <div
          className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-5 animate-fade-in"
          onClick={close}
        >
          <div
            className="gf-panel relative w-full max-w-sm rounded-3xl p-6 text-center overflow-hidden animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={close} className="absolute top-4 right-4 text-[#F7E2A6]/60 hover:text-[#F7E2A6] z-20">✕</button>

            {/* КОНФЕТТИ при взрыве */}
            {(stage === 'burst') && CONFETTI.map((c, i) => (
              <span key={i} className="gf-conf" style={{ left: `${c.left}%`, background: c.c, '--d': `${c.d}s`, '--t': `${c.t}s`, '--r': `${c.r}deg` }} />
            ))}

            {stage !== 'result' && (
              <div>
                <div className="text-[10px] uppercase tracking-[0.35em] text-[#D4AF37] mb-1 font-btn">Новый год · 2027</div>
                <h2 className="text-2xl text-[#FFF4CF] mb-1" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontStyle: 'italic', fontWeight: 600, textShadow: '0 0 18px rgba(247,226,166,.4)' }}>
                  Печенька с судьбой
                </h2>
                <p className="text-xs text-[#C9A959] mb-2">Узнай, в чём ты будешь ходить в 2027 году</p>

                <div className="gf-stage select-none">
                  <div className="gf-rays" style={{ opacity: stage === 'ready' ? 0.55 : 1 }} />
                  <div className={`gf-aura ${stage !== 'ready' ? 'gf-aura-hot' : ''}`} />

                  {stage === 'ready' && (
                    <>
                      <div className="gf-orbit">
                        {SPARKS.map((a) => <span key={a} style={{ '--a': `${a}deg` }}>✦</span>)}
                      </div>
                      <div className="gf-cookie" onClick={startCrack}>🥠</div>
                    </>
                  )}

                  {stage === 'shake' && <div className="gf-cookie gf-shake">🥠</div>}

                  {stage === 'burst' && (
                    <>
                      <div className="gf-flash" />
                      <div className="gf-ring" />
                      <div className="gf-ring" style={{ animationDelay: '.15s' }} />
                      <div className="gf-half gf-half-l">🥠</div>
                      <div className="gf-half gf-half-r">🥠</div>
                      {PARTS.map((p, i) => (
                        <span key={i} className="gf-part" style={{ fontSize: p.s, '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--r': `${p.r}deg`, '--d': `${p.d}s` }}>{p.g}</span>
                      ))}
                    </>
                  )}
                </div>

                {stage === 'ready' ? (
                  <button onClick={startCrack} className="gf-cta w-full py-3.5 rounded-2xl font-bold font-btn uppercase text-xs active:scale-95 transition">
                    ✦ Открыть печеньку ✦
                  </button>
                ) : (
                  <div className="text-xs text-[#F7E2A6] font-btn h-[46px] flex items-center justify-center animate-pulse">
                    {stage === 'shake' ? 'Что-то внутри…' : 'Читаем твою судьбу…'}
                  </div>
                )}
              </div>
            )}

            {/* РЕЗУЛЬТАТ: разворачивающийся свиток */}
            {stage === 'result' && fortune && (
              <div>
                <div className="gf-pop text-6xl mb-1" style={{ filter: 'drop-shadow(0 0 16px rgba(247,226,166,.7))' }}>{fortune.e}</div>
                <div className="text-[10px] uppercase tracking-[0.3em] text-[#D4AF37] mb-3 font-bold font-btn gf-rise" style={{ animationDelay: '.3s' }}>
                  Предсказание на 2027
                </div>

                <div className="gf-scroll mb-4">
                  <div className="gf-rod" />
                  <div className="gf-paper px-5 py-5 text-left">
                    <div className="gf-title text-center text-2xl mb-3" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontStyle: 'italic', fontWeight: 600 }}>
                      {fortune.t}
                    </div>
                    <div className="text-sm leading-relaxed" style={{ color: '#3A1A1A', fontFamily: "'Playfair Display', Georgia, serif", fontStyle: 'italic' }}>
                      {words.map((w, i) => (
                        <span key={i} className="gf-word" style={{ animationDelay: `${0.9 + i * 0.035}s` }}>{w}</span>
                      ))}
                    </div>
                    <div className="mt-4 pt-3 flex items-center justify-between gap-3 gf-rise" style={{ borderTop: '1px solid rgba(143,20,38,.25)', animationDelay: `${1.0 + words.length * 0.035}s` }}>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full shrink-0" style={{ background: fortune.h, border: '2px solid #D4AF37' }} />
                        <div className="min-w-0">
                          <div className="text-[9px] uppercase tracking-wider font-btn" style={{ color: '#8A6A12' }}>Цвет года</div>
                          <div className="text-xs font-bold truncate" style={{ color: '#3A1A1A' }}>{fortune.c}</div>
                        </div>
                      </div>
                      <div className="text-right min-w-0">
                        <div className="text-[9px] uppercase tracking-wider font-btn" style={{ color: '#8A6A12' }}>Вещь года</div>
                        <div className="text-xs font-bold truncate" style={{ color: '#3A1A1A' }}>{fortune.item}</div>
                      </div>
                    </div>
                  </div>
                  <div className="gf-rod" />
                </div>

                <div className="gf-rise" style={{ animationDelay: `${1.3 + words.length * 0.035}s` }}>
                  <button onClick={shareText} className="gf-cta w-full py-3.5 rounded-2xl font-bold font-btn uppercase text-xs active:scale-95 transition mb-2">
                    📤 Отправить подруге
                  </button>
                  <button onClick={saveImage} className="gf-ghost w-full py-3.5 rounded-2xl font-bold font-btn uppercase text-xs active:scale-95 transition">
                    🖼 Сохранить картинкой
                  </button>
                  {msg && <div className="text-xs text-[#F7E2A6] mt-2">{msg}</div>}
                  <div className="text-[10px] text-[#C9A959]/70 mt-3 font-btn">Печенька выпадает один раз — сохрани своё предсказание</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
