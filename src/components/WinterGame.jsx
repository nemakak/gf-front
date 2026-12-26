import {useEffect,useState} from 'react'
import {motion} from 'framer-motion'
import {spring} from './StyleRoom'
import StudioIcon from './StudioIcon'

export function Letters({data,call,share}){
 const [game,set]=useState(null),[open,expand]=useState(false),[busy,wait]=useState(false),[error,warn]=useState('')
 const update=async(action='game')=>{
  wait(true);warn('')
  try{set(await call({action,slug:data.slug}))}catch(e){warn(e.message)}finally{wait(false)}
 }
 useEffect(()=>{
  update()
  const resume=()=>{if(!document.hidden)update()}
  document.addEventListener('visibilitychange',resume)
  return ()=>document.removeEventListener('visibilitychange',resume)
 },[data.slug,data.count])
 return <>
  <div className="game-bar">
   <button className="tree-heart" disabled={busy||game?.liked||data.mine} onClick={()=>update('like')} aria-label="Лайкнуть ёлку">
    <StudioIcon name="heart" size={18} filled={game?.liked}/>{game?.likes||0}{!data.mine&&!game?.liked?' · Лайкни ёлку':''}
   </button>
   {data.mine&&<button className="word" aria-expanded={open} onClick={()=>expand(!open)}>
    <small>{game?.claimed?'Получено':'Собери слово'}</small>
    {[...'ЁЛКА'].map((l,i)=><motion.b key={l} data-earned={game?.letters>i} initial={{opacity:0}} animate={{opacity:1}} transition={{delay:i*.04}}>{l}</motion.b>)}
    <span>{open?'−':'+'}</span>
   </button>}
  </div>
  {open&&<motion.div className="game-info" initial={{opacity:0}} animate={{opacity:1}} transition={spring}>
   {game?.claimed?<b>Слово собрано · +2 бонуса</b>:game?.letters===4?
    <button className="club-action" disabled={busy} onClick={()=>update('claim')}>Обменять ЁЛКА на 2 бонуса</button>:<>
    <p>Одна буква за каждого друга с игрушкой. Ещё одну в день даёт новое фото ёлки с подписью <b>#ёлка</b> в чате бота. День начинается в 00:00 мск.</p>
    <p>За полное слово — 2 бонуса один раз.</p>
    <div><button disabled={game?.photoToday} onClick={()=>window.Telegram.WebApp.openTelegramLink('https://t.me/GFstyleroom_bot?text=%23%D1%91%D0%BB%D0%BA%D0%B0')}>{game?.photoToday?'Фото зачтено':'В чат бота ↗'}</button>
    <button onClick={share}>Пригласить друзей</button></div></>}
  </motion.div>}
  {error&&<button role="alert" onClick={()=>update()}>{error} · Повторить</button>}
 </>
}

export function Santa({call}){
 const [data,set]=useState(null),[text,write]=useState(''),[busy,wait]=useState(false),[error,warn]=useState('')
 async function update(action='santa',extra={}){
  wait(true);warn('')
  try{set(await call({action,...extra}))}catch(e){warn(e.message)}finally{wait(false)}
 }
 useEffect(()=>{update()},[])
 useEffect(()=>{
  if(!data?.at||data.text||data.alone)return
  const t=setTimeout(()=>update(),Math.max(5000,Math.min(2147483647,data.at-Date.now()+1000)))
  return ()=>clearTimeout(t)
 },[data])
 const label=ms=>new Date(ms).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})
 return <motion.section className="santa" initial={{opacity:0}} animate={{opacity:1}}>
  <StudioIcon name="gift" size={52}/>
  <h2>Тайный Санта</h2>
  {!data?null:data.joined?<>{data.alone?<p>Для обмена не хватило участников.</p>:data.text?
    <><blockquote>{data.text}</blockquote><p>Анонимно</p>
    {data.sent?<p>Твоя реакция · {data.sent}</p>:<div>{['Спасибо','Взаимно','С праздником'].map(reaction=><button key={reaction} disabled={busy} onClick={()=>update('santaReact',{reaction})}>{reaction}</button>)}</div>}</>
    :<p>Поздравление принято. Открой этот раздел {label(data.at)}. {data.manual?'Уведомление недоступно.':'Бот напомнит в чате.'}</p>}
    {data.reaction&&<p>На твоё поздравление ответили «{data.reaction}»</p>}</>
   :data.closed?<p>Приём поздравлений завершён.</p>:<>
   <p>Оставь анонимное поздравление случайному участнику. Своё получишь здесь в новогоднюю полночь по местному времени. Бот пришлёт уведомление.</p>
   <textarea aria-label="Поздравление" maxLength={500} placeholder="В новом году желаю…" value={text} onChange={e=>write(e.target.value)}/>
   <p>{text.length} / 500 · Без имён, ссылок и контактов</p>
   <button className="club-action" disabled={!text.trim()||busy} onClick={()=>update('santaJoin',{text,offset:new Date(data.year,0,1).getTimezoneOffset()})}>Отправить анонимно</button>
   <p>Приём до {label(data.cutoff)}</p>
  </>}
  {error&&<button role="alert" onClick={()=>update()}>{error} · Повторить</button>}
 </motion.section>
}
