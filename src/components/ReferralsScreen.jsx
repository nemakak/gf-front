import { useState, useEffect } from 'react';
import { postApi } from '../api.js';
import { bonusLabel } from '../loyalty.js';
import StudioIcon from './StudioIcon.jsx';

const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }); } catch { return ''; } };

export default function ReferralsScreen({ user, info, onBack, onToast, helpers, onOpenClub }) {
  const { haptic, copyText, shareLink, makeRefLink } = helpers;
  const [items, setItems] = useState(null);
  const [error, setError] = useState(false);
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    postApi('/api/referral/list', {}, controller.signal)
      .then(d => {
        if (!d.success) throw new Error();
        setItems(d.items || []);
      })
      .catch(() => {
        if (!controller.signal.aborted) { setItems([]); setError(true); }
      });
    return () => controller.abort();
  }, []);

  const link = info?.link || makeRefLink(user?.tg_id);
  const confirmed = info?.confirmed ?? info?.referralCount ?? 0;
  const pending = info?.pendingReferrals ?? 0;
  const underReview = info?.onReviewReferrals ?? 0;
  const per = info?.bonuses_per_try ?? 10;

  const copy = async () => {
    haptic('medium');
    const ok = await copyText(link);
    try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(ok ? 'success' : 'error'); } catch {}
    onToast(ok ? '🔗 Ссылка скопирована' : 'Не удалось скопировать');
  };

  const openHistory = async () => {
    if (history) return setHistory(null);
    setHistoryLoading(true);
    try {
      const result = await postApi('/api/referral/history');
      if (!result.success) throw new Error();
      setHistory(result.items || []);
    } catch { onToast('Не удалось загрузить историю'); }
    finally { setHistoryLoading(false); }
  };

  return (
    <main className="studio-page club animate-fade-in">
      <button onClick={onBack} className="sr-back">← Назад</button>
      <h1 className="studio-title">Приглашай друзей</h1>
      <div className="club-panel">
        <h2>До {info?.friend_reward ?? 2} бонусов за друга</h2>
        <p>Поделись ссылкой. Бонусы начислим после первой успешной примерки друга.</p>
        <p>Приглашения и ежедневные подарки вместе приносят до {info?.monthly_limit ?? 20} бонусов за календарный месяц по Москве.</p>
        {info?.bonus_per_try > 0 && (
          <p>За каждую примерку, которую купит друг, начислим ещё {bonusLabel(info.bonus_per_try)}. Минимальная покупка — {info.min_purchase_stars ?? 50} ⭐. Бонусы станут доступны через {info.purchase_hold_days ?? 14} дней.</p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button onClick={copy} className="club-action secondary">Копировать ссылку</button>
          <button onClick={() => { haptic('medium'); shareLink(link); }} className="club-action">Отправить</button>
        </div>
      </div>
      <div className="club-panel">
        <div className="club-line">
          <h2>Мои бонусы</h2>
          <strong>{info?.bonus_balance ?? '—'}</strong>
        </div>
        <p>Доступно для обмена {info?.bonus_available ?? '—'}. Одна примерка стоит {bonusLabel(per)}.</p>
        {info?.bonus_held > 0 && <p>{info.held_text || `Ждут подтверждения · ${info.bonus_held}`}</p>}
        <button onClick={onOpenClub} className="club-link">
          <StudioIcon name="gift" size={20}/>Обменять в бонусном клубе<StudioIcon name="arrow" size={18}/>
        </button>
        <button onClick={openHistory} aria-expanded={!!history} disabled={historyLoading} className="club-link">
          {historyLoading ? 'Загружаем…' : history ? 'Скрыть историю' : 'История бонусов'}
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

      <div className="club-panel">
        <div className="club-line">
          <h2>Мои приглашения</h2>
          <strong>{confirmed + pending}</strong>
        </div>
        <p>Засчитано {confirmed} · Ждут примерки {Math.max(0, pending - underReview)}</p>
        {underReview > 0 && <p>На проверке {underReview}</p>}
      </div>
      {items === null ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 shimmer rounded-2xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="sr-panel text-center py-7 px-4">
          <div style={{ fontSize: 34 }} className="mb-2">👯‍♀️</div>
          <div className="sr-h2 mb-1">{error ? 'Не получилось загрузить' : 'Пока никого'}</div>
          <div className="sr-small">{error ? 'Проверь связь и зайди ещё раз' : 'Здесь появятся друзья, которые перешли по ссылке'}</div>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((it) => {
            const ok = it.status === 'confirmed';
            const name = it.first_name || 'Друг';
            const brought = (it.brought || 0) + (it.reward_bonuses || 0);
            const state = it.on_review ? '🔎 на проверке' : ok ? (brought > 0 ? 'засчитан · принёс бонусы' : 'засчитан') : 'ждём первую примерку';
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
    </main>
  );
}
