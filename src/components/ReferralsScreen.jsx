import { useState, useEffect, useRef } from 'react';
import { Confetti } from './WheelScreen.jsx';

// Экран «Приглашай друзей». Кладётся в src/components/ReferralsScreen.jsx
// Колесо вынесено в src/components/WheelScreen.jsx.
// Тексты прогресса и баланса приходят с сервера (/api/referral/info). Вывод «50 → 5» удалён: остался только обмен 10 → 1.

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
  const avail = info?.bonus_available ?? 0;
  const held = info?.bonus_held ?? 0;
  const heldDays = info?.bonus_held_days ?? 0;
  const per = info?.bonuses_per_try ?? 10;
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
    postJson(backend, '/api/referral/history').then((d) => setHistory(d.success ? d.items : [])).catch(() => setHistory([]));
  };

  // Обмен 10 бонусов → 1 примерка (только доступные, не из холда)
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
        <p className="sr-text mt-1.5">Позови {N} друзей — получи 1 примерку. Друг засчитывается после первой примерки. За каждую покупку друга — {info?.bonus_per_try ?? 3} бонуса. {per} бонусов = 1 примерка. Обменять можно в любой момент.</p>
      </div>

      {/* Прогресс 0/5 кружками */}
      <div className="sr-panel p-4 mb-3">
        <div className="flex items-center justify-between mb-3">
          <div className="sr-h2">Прогресс</div>
          <div className="sr-num" style={{ fontSize: 15, color: '#F7E2A6' }}>{Math.min(confirmed, N)}/{N}</div>
        </div>
        <div className="flex items-center justify-between mb-3 px-0.5">
          {Array.from({ length: N }).map((_, i) => (<div key={i} className={`sr-dot ${i < confirmed ? 'sr-dot-on' : ''}`}>{i < confirmed ? '✓' : i + 1}</div>))}
        </div>
        <div className="sr-text">{info?.progress_text}</div>
        {info?.pendingReferrals > 0 && <div className="sr-small mt-1.5">⏳ Ждут первой примерки: {info.pendingReferrals - (info.onReviewReferrals || 0)}</div>}
        {info?.onReviewReferrals > 0 && <div className="sr-small mt-1.5">🔎 На проверке: {info.onReviewReferrals}. Засчитаем, как только проверим.</div>}
      </div>

      {/* Баланс + обмен */}
      <div className={`${canC ? 'sr-panel-hot' : 'sr-panel'} p-4 mb-3`}>
        <div className="sr-small" style={canC ? { color: '#f6d9b0' } : undefined}>Твои бонусы</div>
        <div className="sr-num" style={{ fontSize: 34, lineHeight: 1.05 }}>🪙 {bal}</div>
        <div className="sr-text mt-1">
          Доступно: <b style={{ color: '#FFF8E7' }}>{avail}</b>
          {held > 0 && <> · В холде: <b style={{ color: '#FFF8E7' }}>{held}</b> <span className="sr-small">(разблокируются {heldDays > 1 ? `через ${heldDays} ${pluralRu(heldDays, 'день', 'дня', 'дней')}` : 'в течение суток'})</span></>}
        </div>
        <button onClick={convert} disabled={!canC || busy} className="sr-btn sr-btn-gold mt-3">
          {busy ? 'Обмениваем…' : `Обменять ${info?.convert_bonuses ?? 10} бонусов → ${info?.convert_tries ?? 1} примерка`}
        </button>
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
                  <div className="sr-small">{fmtDate(h.created_at)}{h.held ? ` · в холде до ${fmtDate(h.available_at)}` : ''}</div>
                </div>
                <div className="sr-num shrink-0 ml-3" style={{ fontSize: 15, color: h.amount > 0 ? '#F7E2A6' : '#B9B38C' }}>{h.amount > 0 ? '+' : ''}{h.amount}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Колесо */}
      {onOpenWheel && (
        <button onClick={() => { haptic('medium'); onOpenWheel(); }} className="sr-panel-hot w-full flex items-center gap-3 p-3.5 mb-3 text-left active:scale-[0.99] transition">
          <span style={{ fontSize: 28 }}>🎡</span>
          <span className="flex-1">
            <span className="sr-h2 block">Колесо бонусов</span>
            <span className="sr-small block" style={{ color: '#f6d9b0' }}>Крути колесо раз в день · 10 бонусов = 1 примерка</span>
          </span>
          <span style={{ color: '#F7E2A6', fontSize: 20 }}>→</span>
        </button>
      )}

      {/* Как это работает */}
      <div className="sr-panel p-4 mb-3">
        <div className="sr-h2 mb-2.5">Как это работает</div>
        {[
          ['1', `Позови ${N} друзей — получи 1 примерку (${info?.first_reward_total ?? 10} бонусов). Друг засчитывается после первой примерки`],
          ['2', `За каждую примерку, которую купит друг, тебе +${info?.bonus_per_try ?? 3} бонуса (покупка от ${info?.min_purchase_stars ?? 50}⭐, бонусы разблокируются через ${info?.purchase_hold_days ?? 14} дней)`],
          ['3', `${per} бонусов = 1 примерка. Обменять можно в любой момент`],
        ].map(([n, t]) => (
          <div key={n} className="flex items-start gap-3" style={{ padding: '6px 0' }}>
            <span className="sr-row-ico" style={{ width: 26, height: 26, fontSize: 12, fontWeight: 800, borderRadius: 9, color: '#F7E2A6', fontFamily: 'Unbounded, sans-serif' }}>{n}</span>
            <span className="sr-text" style={{ paddingTop: 2 }}>{t}</span>
          </div>
        ))}
        <div className="sr-small mt-2">Бонусы — внутренняя валюта, не выводятся в деньги.</div>
      </div>

      {/* Поделиться */}
      <div className="grid grid-cols-2 gap-2.5 mb-5">
        <button onClick={copy} className="sr-btn sr-btn-ruby">🔗 Скопировать</button>
        <button onClick={() => { haptic('medium'); shareLink(link); }} className="sr-btn sr-btn-ghost">📤 Отправить</button>
      </div>

      {/* Мои приглашения: pending / confirmed / принёс бонусы */}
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
            const name = it.first_name || 'Друг';
            const brought = (it.brought || 0) + (it.reward_bonuses || 0);
            const state = it.on_review ? '🔎 на проверке' : ok ? (it.brought > 0 ? 'засчитан · принёс бонусы' : 'засчитан') : 'ждём первую примерку';
            return (
              <div key={it.invited_id} className="sr-panel flex items-center gap-3 p-3" style={{ borderRadius: 18 }}>
                {it.photo_url
                  ? <img src={it.photo_url} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" style={{ border: '1.5px solid rgba(212,175,55,0.5)' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  : <div className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center sr-num" style={{ background: 'rgba(212,175,55,0.12)', border: '1.5px solid rgba(212,175,55,0.5)', fontSize: 15, color: '#F7E2A6' }}>{name.slice(0, 1).toUpperCase()}</div>}
                <div className="flex-1 min-w-0">
                  <div className="sr-text truncate" style={{ color: '#FFF8E7', fontWeight: 700 }}>{it.on_review ? '🔎' : brought > 0 ? '🎁' : ok ? '✅' : '👤'} {name}</div>
                  <div className="sr-small">{fmtDate(ok ? it.confirmed_at : it.created_at)} · {state}</div>
                </div>
                {brought > 0 && <div className="sr-num shrink-0" style={{ fontSize: 15, color: '#F7E2A6' }}>+{brought}</div>}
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
