import { postApi } from '../api.js';
import { useState, useEffect, useMemo } from 'react';
const BUY_STARS_URL = 'https://buynstars.com/?ref=5wsgoi6fjrn2';

function hap(t = 'light') { try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(t); } catch {} }


function Remaining({expires}){
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),1000)
    return ()=>clearInterval(timer)
  },[])
  const seconds=Math.floor((Date.parse(expires)-now)/1000)
  if(!(seconds>0))return null
  return <div className="grid grid-cols-4 gap-2 mt-4">
    {[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map((n,i)=>
      <div className="clock" key={i}><b>{String(n).padStart(2,'0')}</b>{['ДН','Ч','МИН','СЕК'][i]}</div>)}
  </div>
}
export default function SubscriptionsXmas({ onBack, onBuy, subs = [], user, triesPrice = 10, onOpenGift, onOpenInvite, currentSubscription = null }) {
  const [mySub, setMySub] = useState(currentSubscription);
  const [loadingMy, setLoadingMy] = useState(true);
  const [confirmModal, setConfirmModal] = useState(null);

  // Текущая подписка юзера
  useEffect(() => {
    if (!user?.tg_id) { setLoadingMy(false); return; }
    setLoadingMy(true);
    postApi('/api/my-subscription')
      .then(d => { if (d.success) setMySub(d.subscription); })
      .catch(() => {})
      .finally(() => setLoadingMy(false));
  }, [user?.tg_id]);

  const visible = useMemo(
    () => subs.filter(sub => !(sub.id === 'secret' && user?.secret_bought)).sort((a,b)=>Number(b.id==="secret")-Number(a.id==="secret")),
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


  return (<main className="plans studio-page">
    <button className="sr-back" onClick={onBack}>← Назад</button>
    <p className="sr-eyebrow">GF Style Room</p><h1 className="studio-title">Подписки</h1>
    {mySub&&<section className="club-panel">
      <b>{mySub.name} · осталось {mySub.tries_left} из {mySub.tries_total}</b>
      <p>До окончания подписки</p><Remaining expires={mySub.expires_at}/>
    </section>}
    {!visible.length&&<p role="status">{loadingMy?'Загружаем тарифы…':'Тарифы пока недоступны'}</p>}
    {visible.map(sub=>{
      const count=Number(sub.tries||0)+Number(sub.own_tries||0)
      const savings=sub.price_old>sub.price?Math.round(100*(1-sub.price/sub.price_old)):0
      const days=sub.duration_days??30
      const holiday=sub.id==='secret'||/новогод/i.test(sub.name)
      const label=sub.id+' '+sub.name
      const theme=holiday?'holiday':/premium|премиум/i.test(label)?'premium':/\bpro\b|про-ф|профи/i.test(label)?'pro':/start|старт/i.test(label)?'start':'default'
      return <section className="club-panel plan" data-theme={theme} key={sub.id}>
        <div className="flex items-center justify-between gap-2"><h2>{holiday?'Новогодняя':sub.name}</h2>
          {holiday?<span className="discount">Выгодно</span>:savings>0?<span className="discount">−{savings}%</span>:sub.id===bestId&&<small>Выгодно</small>}</div>
        <div className="cost">{sub.price} ★ <span>{days===30?'/ мес.':days?'/ '+days+' дн.':'за набор'}</span></div>
        {sub.subtitle&&<p>{sub.subtitle}</p>}
        <ul><li>Примерок · {count}</li>
          {sub.features?.map((f,i)=><li key={i}>{(f.text||String(f)).replace(/(?:GF )?Style Room/g,'GF Style Room')}</li>)}</ul>
        <button className="club-action" disabled={loadingMy} onClick={()=>handleBuy(sub)}>
          {mySub?.id===sub.id?'Продлить':days?'Оформить подписку':'Купить набор'}</button>
      </section>
    })}
    <div className="grid gap-3">
      {onOpenGift&&<button className="club-link" onClick={onOpenGift}>Подарить примерки →</button>}
      {onOpenInvite&&<button className="club-link" onClick={onOpenInvite}>Пригласить друзей →</button>}
      <a className="club-link" href={BUY_STARS_URL} target="_blank" rel="noreferrer">Купить звёзды ↗</a>
    </div>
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
