import { useState, useEffect, useRef } from 'react';

// Экран «Приглашай друзей — получай примерки» (бонусная механика).
// Кладётся в src/components/ReferralsScreen.jsx.
// Все динамические тексты (progress_text, balance_text, withdraw_hint, convert_hint) приходят с сервера
// в ответе /api/referral/info — здесь они не дублируются.

const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }); } catch { return ''; } };
const reqId = () => (crypto?.randomUUID?.() || `${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40).padEnd(8, '0');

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
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center px-6" onClick={onClose}>
      <div className="w-full max-w-sm bg-card border border-accentSoft rounded-3xl p-6 text-center animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <div className="text-5xl mb-2">🎁</div>
        <p className="text-sm text-title mb-5 font-btn leading-relaxed">{reward.text}</p>
        <button onClick={onClose} className="xmas-cta w-full py-4 rounded-2xl text-xs font-bold font-btn">Круто!</button>
      </div>
    </div>
  );
}

export default function ReferralsScreen({ backend, user, info, onBack, onToast, onInfo, helpers }) {
  const { haptic, copyText, shareLink, makeRefLink } = helpers;
  const [items, setItems] = useState(null);       // null = грузим
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState('');           // '' | 'withdraw' | 'convert'
  const [history, setHistory] = useState(null);   // null = закрыто, [] = открыто
  const pendingId = useRef({});                   // один requestId на одно «намерение», чтобы повтор не списал дважды

  const loadList = () => postJson(backend, '/api/referral/list')
    .then((d) => { if (d.success) setItems(d.items || []); else { setItems([]); setError(true); } })
    .catch(() => { setItems([]); setError(true); });

  useEffect(() => { loadList(); /* eslint-disable-next-line */ }, [backend]);

  const link = info?.link || makeRefLink(user?.tg_id);
  const N = info?.first_n ?? 5;
  const confirmed = info?.confirmed ?? info?.referralCount ?? 0;
  const bal = info?.bonus_balance ?? 0;
  const total = (info?.referralCount || 0) + (info?.pendingReferrals || 0);

  const copy = async () => {
    haptic('medium');
    const ok = await copyText(link);
    try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(ok ? 'success' : 'error'); } catch {}
    onToast(ok ? '🔗 Ссылка скопирована' : 'Не удалось скопировать');
  };

  const redeem = async (kind) => {
    if (busy) return;
    setBusy(kind); haptic('medium');
    pendingId.current[kind] = pendingId.current[kind] || reqId();
    try {
      const d = await postJson(backend, `/api/referral/${kind}`, { requestId: pendingId.current[kind] });
      if (d.success) {
        pendingId.current[kind] = null;
        if (d.info) onInfo(d.info);
        if (!d.duplicate) onToast(`✨ +${d.tries_added} ${d.tries_added === 1 ? 'примерка' : 'примерок'} на балансе`);
        try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success'); } catch {}
        if (history) openHistory(true);
      } else {
        pendingId.current[kind] = null;
        onToast(d.error || 'Не получилось');
        postJson(backend, '/api/referral/info').then((x) => x.success && onInfo(x)).catch(() => {});
      }
    } catch { onToast('Нет связи. Попробуй ещё раз'); }   // requestId сохраняем: повтор безопасен
    finally { setBusy(''); }
  };

  const openHistory = (force = false) => {
    if (history && !force) { setHistory(null); return; }
    postJson(backend, '/api/referral/withdraw_history').then((d) => setHistory(d.success ? d.items : [])).catch(() => setHistory([]));
  };

  const canW = !!info?.can_withdraw, canC = !!info?.can_convert;

  return (
    <main className="px-5 pt-5 pb-24 animate-fade-in">
      <button onClick={onBack} className="text-xs text-muted mb-5 font-btn">← Назад</button>
      <h1 className="text-2xl font-btn font-bold mb-5">Приглашай друзей — получай примерки</h1>

      {/* Блок 1 — как это работает */}
      <div className="bg-card border border-border1 rounded-2xl p-4 mb-4">
        <div className="xmas-eyebrow font-btn mb-3">Как это работает</div>
        <ul className="space-y-2.5 text-[11px] text-muted2 font-btn leading-relaxed">
          <li>• Позови {N} друзей — и получи 1 примерку в подарок. Друзья засчитываются, когда каждый из них сделает свою первую примерку.</li>
          <li>• За каждую примерку, которую купит твой друг, тебе капает {info?.bonus_per_try ?? 3} бонуса.</li>
          <li>• {info?.bonuses_per_try ?? 10} бонусов = 1 примерка. Копить можно, вывести — от {(info?.withdraw_bonuses ?? 50) + 1} бонусов (выводится {info?.withdraw_bonuses ?? 50}, остаётся 1, чтобы баланс не был ровным).</li>
        </ul>
      </div>

      {/* Блок 2 — прогресс 0/N */}
      <div className="bg-card border border-accentSoft rounded-2xl p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="xmas-eyebrow font-btn">Прогресс</div>
          <div className="text-xs font-btn font-bold text-accent">{Math.min(confirmed, N)}/{N}</div>
        </div>
        <div className="flex items-center justify-between mb-3 px-1">
          {Array.from({ length: N }).map((_, i) => {
            const on = i < confirmed;
            return (
              <div key={i} className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-btn font-bold border transition ${on ? 'bg-accent text-bg border-accent' : 'bg-bgSoft text-muted border-border2'}`}>
                {on ? '✓' : i + 1}
              </div>
            );
          })}
        </div>
        <div className="text-[11px] text-muted2 font-btn leading-relaxed">{info?.progress_text}</div>
      </div>

      {/* Блок 3 — баланс бонусов */}
      <div className="bg-card border border-accentSoft rounded-2xl p-4 mb-4">
        <div className="xmas-eyebrow font-btn mb-2">Баланс бонусов</div>
        <div className="text-sm font-btn font-bold text-title mb-1">{info?.balance_text || '—'}</div>
        {info?.bonuses_expiring_soon > 0 && (
          <div className="text-[10px] text-muted font-btn mb-2">⏳ {info.bonuses_expiring_soon} бонусов сгорят в ближайшие 7 дней</div>
        )}

        <button
          onClick={() => redeem('withdraw')} disabled={!canW || !!busy}
          className="xmas-cta w-full mt-3 py-3.5 rounded-2xl text-xs font-bold active:scale-[0.98] transition font-btn disabled:opacity-40"
        >
          {busy === 'withdraw' ? 'Выводим…' : `Вывести ${info?.withdraw_bonuses ?? 50} бонусов → ${info?.withdraw_tries ?? 5} примерок`}
        </button>
        {!canW && info?.withdraw_hint && <div className="text-[10px] text-muted font-btn mt-1.5 text-center">{info.withdraw_hint}</div>}

        <button
          onClick={() => redeem('convert')} disabled={!canC || !!busy}
          className="w-full mt-2.5 py-3.5 rounded-2xl border border-border2 text-accent text-xs font-bold active:scale-[0.98] transition font-btn disabled:opacity-40"
        >
          {busy === 'convert' ? 'Обмениваем…' : `Обменять ${info?.convert_bonuses ?? 10} бонусов → ${info?.convert_tries ?? 1} примерка`}
        </button>
        {!canC && info?.convert_hint && <div className="text-[10px] text-muted font-btn mt-1.5 text-center">{info.convert_hint}</div>}

        <button onClick={() => { haptic('light'); openHistory(); }} className="block mx-auto mt-3 text-[11px] text-accent font-btn underline underline-offset-2">
          {history ? 'Скрыть историю' : 'История бонусов'}
        </button>
        {history && (
          <div className="mt-3 space-y-1.5 animate-fade-in">
            {history.length === 0 && <div className="text-[11px] text-muted font-btn text-center">Пока пусто</div>}
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between text-[11px] font-btn border-b border-border1 pb-1.5">
                <div className="min-w-0">
                  <div className="text-title truncate">{h.label}</div>
                  <div className="text-[10px] text-muted">{fmtDate(h.created_at)}</div>
                </div>
                <div className={`font-bold shrink-0 ml-3 ${h.amount > 0 ? 'text-accent' : 'text-muted2'}`}>{h.amount > 0 ? '+' : ''}{h.amount}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Поделиться ссылкой */}
      <div className="grid grid-cols-2 gap-2 mb-5">
        <button onClick={copy} className="xmas-cta py-3.5 rounded-2xl text-xs font-bold active:scale-[0.98] transition font-btn">🔗 Скопировать</button>
        <button onClick={() => { haptic('medium'); shareLink(link); }} className="bg-bgSoft border border-border2 text-accent py-3.5 rounded-2xl text-xs font-bold active:scale-[0.98] transition font-btn">📤 Отправить</button>
      </div>

      {/* Блок 4 — мои приглашения */}
      <div className="xmas-eyebrow font-btn mb-3">Мои приглашения</div>
      {items === null ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 shimmer rounded-2xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-4xl mb-3">👯‍♀️</div>
          <div className="text-sm font-btn font-bold mb-1">{error ? 'Не получилось загрузить' : 'Пока никого'}</div>
          <div className="text-xs text-muted font-btn">{error ? 'Проверь связь и зайди ещё раз' : `Позови ${N} друзей и получи примерку`}</div>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((it) => {
            const ok = it.status === 'confirmed';
            const gift = ok && it.reward_bonuses > 0;           // именно этот друг принёс бонусы
            const name = it.first_name || 'Друг';
            return (
              <div key={it.invited_id} className="bg-card border border-border1 rounded-2xl p-3 flex items-center gap-3">
                {it.photo_url
                  ? <img src={it.photo_url} alt="" className="w-10 h-10 rounded-full object-cover shrink-0 border border-accentSoft" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  : <div className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center bg-bgSoft border border-accentSoft text-accent text-sm font-btn font-bold">{name.slice(0, 1).toUpperCase()}</div>}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-btn truncate">{gift ? '🎁' : ok ? '✅' : '👤'} {name}</div>
                  <div className="text-[10px] text-muted font-btn">
                    {fmtDate(ok ? it.confirmed_at : it.created_at)} · {gift ? 'засчитан и принёс тебе бонусы' : ok ? 'засчитан' : 'ещё не сделал примерку'}
                  </div>
                </div>
                {gift && <div className="text-xs font-btn font-bold text-accent shrink-0">+{it.reward_bonuses}</div>}
              </div>
            );
          })}
        </div>
      )}
      <div className="text-[11px] text-muted font-btn mt-4 leading-relaxed">
        Приглашённых: {total}. Засчитано: {confirmed}. {confirmed < N ? `До подарка за ${N} друзей осталось ${N - confirmed}.` : 'Подарок за приглашения уже получен.'}
      </div>
    </main>
  );
}
