import {Letters,Santa} from './WinterGame'
import {memo,useEffect,useState,useRef,useLayoutEffect} from 'react'
import {AnimatePresence,motion,useReducedMotion} from 'framer-motion'
import {postApi} from '../api'
import {spring} from './StyleRoom'

const names=['Шар','Колокольчик','Снежинка','Письмо','Леденец','Звезда']
const paths=[
 'M10 5V2h4v3M4 13a8 8 0 1 0 16 0 8 8 0 1 0-16 0M8 12q0-3 3-3',
 'M4 18h16q-2-2-2-8a6 6 0 0 0-12 0q0 6-2 8M10 21h4M12 2v2',
 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4M6 19l1-4-4-1M18 5l-1 4 4 1',
 'M2 5h20v14H2zM2 5l10 9L22 5M3 18l6-7m6 0 6 7',
 'M5 20 13 5a5 5 0 0 1 9 5l-1 2-4-2 1-2q0-2-1-1L9 22zM8 15l4 2m-2-6 4 2m-2-6 4 2',
 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
]
function Charm({shape,size=23}){
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[shape]}/></svg>
}
const spots=[[50,23],[37,37],[62,38],[27,55],[50,51],[72,56],[17,76],[38,70],[61,70],[83,76],[49,85],[69,89]]
const Fir=memo(function Fir({toys=[],onPick,flying}){
 return <div className="fir">
 <svg viewBox="0 0 320 360" fill="none" stroke="#e3c57c" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <defs><linearGradient id="silk" x2="1" y2="1"><stop stopColor="#497f62" stopOpacity=".4"/><stop offset="1" stopColor="#09251c" stopOpacity=".2"/></linearGradient></defs>
  <ellipse cx="160" cy="331" rx="119" ry="15" opacity=".23"/>
  <path d="M151 273v55h18v-55" opacity=".7"/>
  <path fill="url(#silk)" strokeWidth="1.6" d="M160 35Q144 82 90 117q14 6 32 2Q93 161 56 177q20 10 43 4Q68 227 28 244q22 9 45 4L13 300q147 42 294 0l-60-52q23 5 45-4-40-17-71-63 23 6 43-4-37-16-66-58 18 4 32-2-54-35-70-82Z"/>
  <path d="M116 100Q151 140 205 105M85 163Q166 213 239 167M58 229Q147 310 264 227M32 294Q165 351 289 291" opacity=".34"/>
  <path strokeDasharray="1 5" strokeWidth="2" d="M115 98Q151 135 206 103M84 160Q166 207 239 164M58 226Q147 303 264 224M32 291Q165 344 289 288"/>
  <path d="m160 4 5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1Z" fill="#e3c57c" className="tree-star"/>
  {Array.from({length:44},(_,i)=><circle key={i} cx={14+(i*83)%293} cy={21+(i*47)%299} r={i%3===0?1.9:.9} fill="#f3e5ab" opacity=".65"/>)}
 </svg>
 {toys.map((t,i)=><motion.button key={t.n} layoutId={'toy'+t.n} aria-label={'Игрушка '+t.n} style={{left:spots[i][0]+'%',top:spots[i][1]+'%'}} data-toy={t.n} data-locked={t.locked} className="ornament" whileTap={{scale:1.2}} animate={{opacity:flying===t.n?0:1}} disabled={t.hidden} onClick={()=>onPick(i)} whileHover={{scale:1.13}} transition={spring}>
 <span style={{animationDelay:-i*.37+'s'}}><Charm shape={t.locked?6:t.shape}/></span></motion.button>)}
 </div>
})
function Timer({until,offset,onOpen}){
 const [sec,set]=useState(0)
 useEffect(()=>{
   function tick(){const s=Math.ceil((until-Date.now()-offset)/1000);if(s<=0)onOpen();else set(s)}
   const id=setInterval(tick,1000);tick();return ()=>clearInterval(id)
 },[until,offset])
 return <p>До открытия · {Math.floor(sec/86400)} дн. {[Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')}</p>
}
const tg=()=>window.Telegram?.WebApp
const call=async body=>{
 const data=await postApi('/api/wishes',body)
 if(!data.success)throw Error(data.error||'Не удалось загрузить ёлку')
 return data
}
export default function Wishes({onBack,initial}){
 const [santa,switchMode]=useState(()=>new URLSearchParams(location.search).get('santa')==='1')
 const [slug,setSlug]=useState(initial),[data,set]=useState(null),[modal,show]=useState(null)
 const [busy,wait]=useState(false),[error,warn]=useState(''),[shape,choose]=useState(0),[text,write]=useState('')
 const [anonymous,hide]=useState(false),[seal,lock]=useState(false)
 const still=useReducedMotion()
 const [date,setDate]=useState('jan'),[flight,fly]=useState(null)
 const root=useRef(null)
 const now=new Date(Date.now()+10800000)
 const decYear=now.getUTCFullYear()+Number(now.getUTCMonth()===11&&now.getUTCDate()>=25)
 useLayoutEffect(()=>{
   if(!flight||flight.end)return
   const dest=root.current.querySelector('[data-toy="'+flight.n+'"]')
   if(!dest){fly(null);return}
   const r=dest.getBoundingClientRect()
   fly({...flight,end:[r.left+r.width/2,r.top+r.height/2]})
 },[flight])

 async function run(fn){
   if(busy)return
   wait(true);warn('')
   try{await fn()}catch(e){warn(e.message||'Попробуй ещё раз')}finally{wait(false)}
 }
 async function load(page=0,action='view'){
   const d=await call({slug,page,action,seal,date})
   set({...d,offset:d.now-Date.now()});return d
 }
 useEffect(()=>{set(null);run(()=>load())},[slug])
 const toys=data?.toys||[],toy=toys[modal],forced=data?.open>data?.now
 const add=()=>run(async()=>{
   const start=root.current.querySelector('.shapes [aria-pressed=true]').getBoundingClientRect()
   const r=await call({slug:data.slug,action:'add',text,shape,anonymous,seal})
   await load(Math.floor((r.n-1)/12))
   if(!still)fly({n:r.n,x:start.left+start.width/2,y:start.top+start.height/2})
   show(null);write('')
 })
 const share=()=>tg().openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(data.link)+'&text='+encodeURIComponent('Тебя приглашают на ёлку желаний'))
 const postcard=()=>run(async()=>{
   try{const r=await call({action:'share',slug:data.slug});tg().shareMessage(r.prepared)}catch{share()}
 })
 const next=step=>run(async()=>{
   const index=(toy.n-1+step+data.count)%data.count
   if(Math.floor(index/12)!==data.page)await load(Math.floor(index/12))
   show(index%12)
 })
 const toggle=(label,v,change,disabled=false)=><label className="wish-switch">{label}<input type="checkbox" checked={v} disabled={disabled} onChange={e=>change(e.target.checked)}/></label>
 return <main className={'wishes'+(flight?' hanging':'')} ref={root}>
  {flight?.end&&<motion.span className="flying-charm" initial={{x:flight.x,y:flight.y}}
   animate={{x:[flight.x,(flight.x+flight.end[0])/2+28,flight.end[0]],y:[flight.y,flight.end[1]-48,flight.end[1]],scale:[1,1.35,.88]}}
   transition={{duration:.62,ease:'easeInOut'}} onAnimationComplete={()=>fly(null)}><Charm shape={shape}/></motion.span>}
  <button className="sr-back" onClick={onBack}>← Назад</button>
  <h1 className="studio-title">Ёлка желаний</h1>
  <div className="game-tabs"><button aria-pressed={!santa} onClick={()=>switchMode(false)}>Ёлка</button><button aria-pressed={santa} onClick={()=>switchMode(true)}>Тайный Санта</button></div>
  {santa?<Santa call={call}/>:<>
  <p>{!data?'Загрузка…':data.empty?'Собери пожелания от друзей':data.mine?'Собери пожелания от друзей':'Оставь пожелание другу'}</p>
  {data&&<motion.section initial={{opacity:0,scale:still?1:.94}} animate={{opacity:1,scale:1}} transition={spring}>
    {!data.empty&&<Letters key={data.slug} data={data} call={call} share={share}/>}
    <Fir toys={toys} onPick={show} flying={flight?.n}/>
    {data.empty?<><label className="wish-date">Открыть пожелания
    <select value={seal?date:'now'} onChange={e=>{lock(e.target.value!=='now');setDate(e.target.value)}}>
      <option value="now">Сразу</option><option value="jan">1 января {now.getUTCFullYear()+1}</option><option value="dec">25 декабря {decYear}</option>
    </select></label>{seal&&<p>В полночь по Москве</p>}
    <button className="club-action" disabled={busy} onClick={()=>run(async()=>{await load(0,'create');lock(false)})}>Создать ёлку</button></>:<>
    <div className="tree-pager"><button aria-label="Назад по ёлкам" disabled={!data.page||busy} onClick={()=>run(()=>load(data.page-1))}>‹</button>
    <div>На ёлке уже {data.count} {data.count%10===1&&data.count%100!==11?'игрушка':[2,3,4].includes(data.count%10)&&![12,13,14].includes(data.count%100)?'игрушки':'игрушек'}<progress max="12" value={toys.length}/>{data.count>12&&<small>Страница {data.page+1} из {Math.ceil(data.count/12)}</small>}</div>
    <button aria-label="Вперёд по ёлкам" disabled={(data.page+1)*12>=data.count||busy} onClick={()=>run(()=>load(data.page+1))}>›</button></div>
    {data.mine&&<><p>Друзей уже повесили игрушки · {data.friends}</p>
      <button className={data.own?"club-action ruby":"club-link"} disabled={busy} onClick={share}>Поделиться ёлкой</button></>}
    {!data.own?<button className="club-action ruby hang-action" disabled={busy} onClick={()=>show('new')}>Повесить игрушку</button>:<p className="mt-4">Твоя игрушка на ёлке</p>}
    {data.mine&&tg()?.isVersionAtLeast?.('7.8')&&<button className="club-link" onClick={()=>tg().shareToStory('https://app8657056616.tgcloud.ai/wish-card.jpg',{text:'Повесь игрушку с пожеланием '+data.link,widget_link:{url:data.link,name:'Моя ёлка'}})}>В историю ↗</button>}
    {data.mine&&<details className="wish-social"><summary>Пригласить друзей · Telegram и TikTok</summary>
      {tg()?.shareMessage&&<button className="club-link" onClick={postcard}>Отправить открытку в Telegram ↗</button>}
      <p>Сними свою ёлку для TikTok с тегом #StyleRoomWishTree. Добавь ссылку в профиль.</p>
      <input aria-label="Ссылка на ёлку" readOnly value={data.link} onFocus={e=>e.target.select()}/>
    </details>}
    {!data.mine&&<button className="club-link" onClick={()=>setSlug('')}>Моя ёлка →</button>}
    </>}
  </motion.section>}
  {error&&modal===null&&<button role="alert" onClick={()=>run(()=>load())}>{error} · Повторить</button>}
  </>}
  <AnimatePresence>{modal!==null&&<motion.div className="wish-shade" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.2}} onClick={()=>!busy&&show(null)}>
   <motion.section role="dialog" aria-modal="true" className="wish-sheet" initial={{y:still?0:'100%'}} animate={{y:0}} exit={{y:still?0:'100%'}} transition={spring} onClick={e=>e.stopPropagation()}>
    <button className="wish-close" aria-label="Закрыть" disabled={busy} onClick={()=>show(null)}>×</button>
    {modal==='new'?<>
    <h2>Повесить игрушку</h2>
    <div className="shapes">{names.map((name,i)=><motion.button aria-label={name} aria-pressed={i===shape} key={i} disabled={busy} onClick={()=>choose(i)}><Charm shape={i}/></motion.button>)}</div>
    <textarea placeholder="Напиши пожелание…" maxLength={500} value={text} onChange={e=>write(e.target.value)}/>
    <p>{text.length} / 500 · Текст увидит только владелец и ты</p>
    {toggle('Анонимно',anonymous,hide)}
    {toggle(forced?'До '+new Date(data.open).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric'}):'Запечатать до 1 января',forced||seal,lock,forced)}
    <button className="club-action ruby" disabled={busy||!text.trim()} onClick={add}>Повесить на ёлку</button>
    </>:toy&&<motion.div key={toy.n} className="wish-read" drag="x" dragConstraints={{left:0,right:0}} onDragEnd={(_,d)=>{if(Math.abs(d.offset.x)>45)next(d.offset.x<0?1:-1)}} initial={{opacity:0}} animate={{opacity:1}}>
    <motion.div key={String(toy.locked)} initial={still?false:{scale:.65,rotateY:-75}} animate={{scale:1,rotateY:0}} layoutId={'toy'+toy.n} transition={spring}><Charm size={48} shape={toy.locked?6:toy.shape}/></motion.div>
    {toy.locked?<Timer until={toy.open} offset={data.offset} onOpen={()=>run(()=>load(data.page))}/>:toy.text?<motion.blockquote key="opened" initial={{opacity:0,scale:still?1:.88}} animate={{opacity:1,scale:1}} transition={spring}>{toy.text}<p>{toy.name||'Анонимно'}</p></motion.blockquote>:<p>{toy.hidden?'Скрыто':'Только для владельца ёлки'}</p>}
    <div className="tree-pager"><button onClick={()=>next(-1)}>‹</button>{toy.n} / {data.count}<button onClick={()=>next(1)}>›</button></div>
    {data.mine&&toy.text&&<button disabled={busy} onClick={()=>run(async()=>{await call({action:'report',slug:data.slug,n:toy.n});await load(data.page);show(null)})}>Скрыть и пожаловаться</button>}
    </motion.div>}
    {error&&<p role="alert">{error}</p>}
   </motion.section>
  </motion.div>}</AnimatePresence>
 </main>
}
