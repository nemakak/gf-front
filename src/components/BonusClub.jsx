import { useCallback, useEffect, useRef, useState } from 'react';
import { bonusLabel, postClub, readStatus } from '../loyalty.js';
import { requestId } from '../api.js';
import StudioIcon from './StudioIcon.jsx';

function Gift({ opened }) {
  return (
    <svg aria-hidden="true" className={opened ? 'club-gift is-open' : 'club-gift'} viewBox="0 0 124 120">
      <defs>
        <linearGradient id="box-velvet" x2="1" y2="1">
          <stop stopColor="#b33b45"/><stop offset=".5" stopColor="#8f1426"/><stop offset="1" stopColor="#510b19"/>
        </linearGradient>
        <linearGradient id="box-silk">
          <stop stopColor="#b78437"/><stop offset=".38" stopColor="#fff1bc"/><stop offset="1" stopColor="#d4aa4f"/>
        </linearGradient>
      </defs>
      <ellipse cx="62" cy="106" rx="40" ry="5" fill="#041a12" opacity=".32"/>
      <g fill="url(#box-velvet)" stroke="#d7a665" strokeWidth="1.2">
        <rect x="28" y="58" width="68" height="46" rx="5"/>
        <path d="M56 59h12v45H56z" fill="url(#box-silk)"/>
        <g className="club-lid">
          <path d="M62 50C51 19 29 31 39 42Q45 50 62 50ZM62 50C73 19 95 31 85 42Q79 50 62 50Z" fill="none" stroke="url(#box-silk)" strokeWidth="5"/>
          <rect x="23" y="48" width="78" height="15" rx="4"/>
          <path d="M54 48h16v15H54z" fill="url(#box-silk)"/>
        </g>
      </g>
      <g fill="#fff1bc" className="club-starlight">
        <path d="M20 24q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8M102 10q1 10 9 11-8 1-9 11-1-10-9-11 8-1 9-11M108 68q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7"/>
      </g>
    </svg>
  );
}

function resetLabel(value) {
  if (!Number.isFinite(Date.parse(value))) return '';
  return new Date(value).toLocaleString('ru-RU', {
    day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow',
  }) + ' мск';
}

export default function BonusClub({ user, info, onBack, onReferrals, onBalance, onInfo, onTries, exchangeId }) {
  const loggedIn = !!user?.tg_id;
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [opened, setOpened] = useState(false);
  const active = useRef(null);

  // One request at a time. Do not retry a write automatically after a timeout.
  const request = useCallback(async (action) => {
    if (!loggedIn || active.current) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    active.current = controller;
    setBusy(action);
    setError('');
    if (action !== 'status') setMessage('');
    const post = (path, body) => postClub(path, body, controller.signal);
    try {
      if (action === 'exchange') {
        // Keep this id through retries, including navigation away from the screen.
        exchangeId.current ||= requestId();
        const result = await post('/api/referral/convert', { requestId: exchangeId.current });
        exchangeId.current = null;
        if (result.info) onInfo(result.info);
        if (Number.isFinite(result.balance)) onTries(result.balance);
        setMessage(result.duplicate ? 'Этот обмен уже учтён' : 'На балансе ещё одна примерка');
        if (result.info && Number.isFinite(result.info.bonus_available)) {
          setStatus(prev => ({ ...prev, balance: result.info.bonus_balance, available: result.info.bonus_available }));
          return;
        }
        // An exchange can succeed even if its optional summary failed to load.
        setStatus(null);
      }
      const next = readStatus(await post(action === 'claim' ? '/api/loyalty/claim' : '/api/loyalty/status'));
      setStatus(next);
      onBalance(next);
      if (action === 'claim' && next.added > 0) {
        setOpened(true);
        setMessage(`Начислено +${bonusLabel(next.added)}`);
        try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success'); } catch {}
      } else if (next.canClaim) {
        setOpened(false);
        setMessage('');
      }
    } catch (e) {
      if (active.current !== controller) return;
      if (action === 'exchange' && e.rejected) exchangeId.current = null;
      setError(e.hint || (action === 'status' ? 'Не удалось загрузить бонусы.' : 'Нет подтверждения операции. Проверь баланс.'));
    } finally {
      clearTimeout(timeout);
      if (active.current === controller) {
        active.current = null;
        setBusy('');
      }
    }
  }, [loggedIn, exchangeId, onBalance, onInfo, onTries]);

  useEffect(() => {
    if (!loggedIn) return;
    const refresh = () => { if (!document.hidden) request('status'); };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active.current?.abort();
      active.current = null;
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [loggedIn, request]);

  useEffect(() => {
    const delay = Date.parse(status?.nextClaimAt) - Date.now();
    if (!(delay > 0)) return;
    const timer = setTimeout(() => request('status'), Math.min(delay + 500, 86400000));
    return () => clearTimeout(timer);
  }, [status, request]);

  const atLimit = status && status.monthlyEarned >= status.monthlyLimit;
  const canExchange = status && status.available >= status.convertCost && info?.converts_left_today !== 0;
  const disabled = !!busy || !!error;

  return (
    <main className="studio-page club animate-fade-in">
      <button onClick={onBack} className="sr-back">← Назад</button>
      <h1 className="studio-title">Бонусный клуб</h1>
      {!loggedIn ? (
        <section className="club-panel">
          <Gift />
          <h2>Подарок каждый день</h2>
          <p>Открой GF Style Room в Telegram, чтобы получать бонусы и обменивать их на примерки.</p>
          <a className="club-action" href="https://t.me/GFstyleroom_bot/app" target="_blank" rel="noopener noreferrer">Открыть в Telegram</a>
        </section>
      ) : !status && !error ? (
        <div className="club-panel shimmer" role="status">Загружаем бонусы…</div>
      ) : null}
      {error && <div className="club-panel" role="alert">
        <p>{error}</p>
        <button className="club-action" disabled={!!busy} onClick={() => request('status')}>Обновить баланс</button>
      </div>}
      {message && <div className="club-feedback" role="status"><StudioIcon name="check" size={18}/>{message}</div>}
      {status && (
        <>
          <section className="club-panel club-hero">
            <Gift opened={opened}/>
            <h2>На балансе</h2>
            <div className="club-total">{status.balance}</div>
            <p>Доступно для обмена <strong>{status.available}</strong></p>
            {status.balance > status.available && <p>Ожидают подтверждения · {status.balance - status.available}</p>}
            <button className="club-action" disabled={!status.canClaim || disabled} onClick={() => request('claim')}>
              {busy === 'claim' ? 'Начисляем…' : atLimit ? 'Лимит месяца исчерпан'
                : status.claimedToday ? 'Сегодня уже получено' : `Получить +${bonusLabel(status.dailyReward)}`}
            </button>
            {status.nextClaimAt && <p className="club-date">Следующий бонус можно забрать {resetLabel(status.nextClaimAt)}</p>}
          </section>
          <section className="club-panel">
            <div className="club-line">
              <h2>Примерка за бонусы</h2>
              <strong>{Math.min(status.available, status.convertCost)} / {status.convertCost}</strong>
            </div>
            <progress aria-label="Бонусы на примерку" value={Math.min(status.available, status.convertCost)} max={status.convertCost}/>
            <button className="club-action secondary" disabled={!canExchange || disabled} onClick={() => request('exchange')}>
              {busy === 'exchange' ? 'Обмениваем…' : `Обменять ${bonusLabel(status.convertCost)} на 1 примерку`}
            </button>
            {info?.converts_left_today === 0 && <p>Лимит обменов за 24 часа исчерпан.</p>}
            {info?.bonuses_expiring_soon > 0 && <p>Истекают в течение 7 дней · {info.bonuses_expiring_soon}</p>}
          </section>
          <section className="club-panel">
            <div className="club-line">
              <h2>За этот месяц</h2>
              <strong>{status.monthlyEarned} / {status.monthlyLimit}</strong>
            </div>
            <progress aria-label="Начислено за месяц" value={status.monthlyEarned} max={status.monthlyLimit}/>
            <p>Каждый день можно получить {bonusLabel(status.dailyReward)}. За первую успешную примерку приглашённого друга можно получить до {status.friendReward} бонусов.</p>
            <p>Общий лимит этих начислений — {bonusLabel(status.monthlyLimit)} в месяц. Если до лимита остался один бонус, начислим один.</p>
            <button className="club-link" onClick={onReferrals}><StudioIcon name="friends" size={20}/>Друзья и история бонусов<StudioIcon name="arrow" size={18}/></button>
          </section>
          <p className="club-note">Бонусы действуют {info?.bonus_ttl_days ?? 90} дней. Сутки и месяц считаются по московскому времени.</p>
        </>
      )}
    </main>
  );
}
