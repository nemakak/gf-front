import Evergreen,{spots} from './Evergreen'
import StudioIcon from './StudioIcon'
import {Letters,Santa} from './WinterGame'
import {memo,useEffect,useState,useRef,useLayoutEffect,useCallback} from 'react'
import {createPortal} from 'react-dom'
import {motion,useReducedMotion} from 'framer-motion'
import {postApi} from '../api'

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
// Photo-space positions: first ornament just below the star, then alternate across the branches.
const photoSpots=[[50,21],[25,76],[74,60],[37,35],[64,42],[48,52],[22,60],[49,69],[79,86],[46,89],[31,55],[64,81]]
const Fir=memo(function Fir({toys,onPick,flying,canAdd}){
 const [failed,setFailed]=useState(false)
 return <div className={failed?"fir fir-fallback":"fir"}>
   {failed?<Evergreen/>:<img className="fir-photo" src="/wish-fir.webp" width="574" height="800" decoding="async" fetchpriority="high" alt="" onError={()=>setFailed(true)}/>}
   {(failed?spots.map(([x,y])=>[x/3.2,y/3.48]):photoSpots).map(([x,y],i)=>{
     const t=toys[i],style={left:x+'%',top:y+'%'}
     if(!t){
       if(canAdd)return <button key={i} style={style} className={"fir-slot"+(i===toys.length?" next-slot":"")} aria-label="Повесить игрушку на свободное место" onClick={()=>onPick('new')}><StudioIcon name="plus" size={12}/></button>
       return <span key={i} style={style} className="fir-slot" aria-hidden="true"/>
     }
     return <button key={'toy'+t.n} aria-label={'Игрушка '+t.n+(t.locked?', запечатано':'')} style={flying===t.n?{...style,visibility:'hidden'}:style}
       data-toy={t.n} data-locked={t.locked} data-color={i%3} className="ornament" disabled={t.hidden}
       onClick={()=>onPick(i)} aria-hidden={flying===t.n}>
       <span><Charm size={19} shape={t.locked?6:t.shape}/></span>
     </button>
   })}
 </div>
})
const MemoLetters=memo(Letters)
function Timer({until,offset,onOpen}){
 const remaining=()=>Math.max(0,Math.ceil((until-Date.now()-offset)/1000))
 const [sec,set]=useState(remaining)
 const refresh=useRef(onOpen)
 refresh.current=onOpen
 useEffect(()=>{
   let id
   const tick=()=>{const n=remaining();set(n);if(n===0){clearInterval(id);refresh.current()}}
   id=setInterval(tick,1000);tick()
   return ()=>clearInterval(id)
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
 const [slug,setSlug]=useState(initial),[data,set]=useState(null),[modal,setModal]=useState(null)
 const [busy,wait]=useState(false),[error,warn]=useState(''),[shape,choose]=useState(0),[text,write]=useState('')
 const [anonymous,hide]=useState(false),[seal,lock]=useState(false)
 const still=useReducedMotion()
 const [date,setDate]=useState('jan'),[flight,fly]=useState(null)
 useEffect(()=>{if(still)fly(null)},[still])
 const root=useRef(null),sheet=useRef(null),touch=useRef(null)
 const navigation=useRef({version:0,busy:false}),requestBusy=useRef(false)
 const [reading,setReading]=useState(false),[turn,setTurn]=useState(0)
 const show=useCallback((value,direction=0)=>{
   if(value===null&&sheet.current?.contains(document.activeElement))document.activeElement?.blur()
   navigation.current.version++
   navigation.current.busy=false
   touch.current=null
   setReading(false)
   setTurn(direction)
   setModal(value)
 },[])
 useLayoutEffect(()=>{if(sheet.current)sheet.current.scrollTop=0},[modal,data?.page])
 useEffect(()=>()=>{navigation.current.version++;navigation.current.busy=false},[])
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
   if(requestBusy.current)return
   requestBusy.current=true;wait(true);warn('')
   try{await fn()}catch(e){warn(e.message||'Попробуй ещё раз')}finally{requestBusy.current=false;wait(false)}
 }
 async function load(page=0,action='view'){
   const d=await call({slug,page,action,seal,date})
   set({...d,offset:d.now-Date.now()});return d
 }
 useEffect(()=>{set(null);run(()=>load())},[slug])
 const toys=data?.toys||[],toy=toys[modal],forced=data?.open>data?.now
 const add=()=>run(async()=>{
   const opened=navigation.current.version
   const start=sheet.current?.querySelector('.shapes [aria-pressed=true]')?.getBoundingClientRect()
   const r=await call({slug:data.slug,action:'add',text,shape,anonymous,seal})
   await load(Math.floor((r.n-1)/12))
   if(!still&&start)fly({n:r.n,x:start.left+start.width/2,y:start.top+start.height/2})
   if(opened===navigation.current.version)show(null);write('')
 })
 const share=useCallback(()=>tg().openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(data?.link)+'&text='+encodeURIComponent('Тебя приглашают на ёлку желаний')),[data?.link])
 const postcard=()=>run(async()=>{
   try{const r=await call({action:'share',slug:data.slug});tg().shareMessage(r.prepared)}catch{share()}
 })
 const [copied,setCopied]=useState(false)
 const copyLink=async()=>{
   try{await navigator.clipboard.writeText(data.link)}catch{
     const field=document.createElement('textarea');field.value=data.link;field.readOnly=true
     Object.assign(field.style,{position:'fixed',opacity:'0',left:'0',top:'0'});document.body.append(field)
     field.select();const ok=document.execCommand('copy');field.remove()
     if(!ok){warn('Не удалось скопировать ссылку');return}
   }
   setCopied(true);setTimeout(()=>setCopied(false),1600)
 }
 const story=()=> {
   const web=tg()
   if(web?.isVersionAtLeast?.('7.8')&&web.shareToStory){
     try{web.shareToStory(new URL('/wish-card.jpg',location.origin).href,{text:'Повесь игрушку с пожеланием '+data.link,widget_link:{url:data.link,name:'Моя ёлка'}});return}catch{}
   }
   postcard()
 }
 // Reading has its own request guard. Closing invalidates pending page responses.
 const readPage=async(page,position,direction=0)=>{
   const nav=navigation.current
   if(nav.busy)return
   const version=++nav.version
   nav.busy=true;setReading(true);warn('')
   try{
     const d=await call({slug:data.slug,page,action:'view'})
     if(nav.version!==version)return
     set({...d,offset:d.now-Date.now()})
     setTurn(direction)
     setModal(d.toys?.[position]?position:null)
   }catch(e){if(nav.version===version)warn(e.message||'Попробуй ещё раз')}
   finally{if(nav.version===version){nav.busy=false;setReading(false)}}
 }
 const next=step=>{
   if(!toy||!data?.count||navigation.current.busy)return
   const index=(toy.n-1+step+data.count)%data.count
   const page=Math.floor(index/12),position=index%12
   if(page===data.page){if(position!==modal)show(position,step);return}
   readPage(page,position,step)
 }
 const swipeStart=e=>{
   if(e.target.closest('button,a,input,textarea'))return
   touch.current={x:e.clientX,y:e.clientY,id:e.pointerId}
 }
 const swipeEnd=e=>{
   const start=touch.current;touch.current=null
   if(!start||start.id!==e.pointerId)return
   const x=e.clientX-start.x,y=e.clientY-start.y
   if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.3)next(x<0?1:-1)
 }
 const toggle=(label,v,change,disabled=false)=><label className="wish-switch">{label}<input type="checkbox" checked={v} disabled={disabled} onChange={e=>change(e.target.checked)}/></label>
 return <main className={'wishes'+(flight?' hanging':'')} ref={root}>
  {flight?.end&&!still&&<motion.span className="flying-charm" initial={{x:flight.x,y:flight.y}}
   animate={{x:[flight.x,(flight.x+flight.end[0])/2+18,flight.end[0]],y:[flight.y,flight.end[1]-20,flight.end[1]],scale:[1,1.1,.8]}}
   transition={{duration:.48,times:[0,.7,1],ease:[[.23,.65,.36,1],[.42,0,.58,1]]}} onAnimationComplete={()=>fly(null)}><Charm shape={shape}/></motion.span>}
  <div className="wish-top"><button className="sr-back" aria-label="Назад" onClick={onBack}><StudioIcon name="chevron" size={20}/></button>
    <div className="wish-brand"><small>GF STYLE ROOM</small><h1 className="studio-title">Ёлка желаний</h1></div></div>
  <div className="game-tabs"><button aria-pressed={!santa} onClick={()=>switchMode(false)}><StudioIcon name="fir" size={17}/>Ёлка</button><button aria-pressed={santa} onClick={()=>switchMode(true)}><StudioIcon name="gift" size={17}/>Тайный Санта</button></div>
  {!santa&&<link rel="preload" as="image" href="/wish-fir.webp"/>}
  {santa?<Santa call={call}/>:<>
  <p className="wish-lead">{!data?'Загрузка…':data.empty?'Собери пожелания от друзей':data.mine?'Собери пожелания от друзей':'Оставь пожелание другу'}</p>
  {data&&<section className="wish-content">
    <div className="wish-tree-card">
    {!data.empty&&<MemoLetters key={data.slug} data={data} call={call} share={share}/>}
    <Fir canAdd={!data.empty&&!data.own&&!busy&&!flight} toys={toys} onPick={show} flying={flight?.n}/>
    {!data.empty&&<>
    <div className="tree-pager fir-count">{data.count>12&&<button aria-label="Назад по ёлкам" disabled={!data.page||busy} onClick={()=>run(()=>load(data.page-1))}>‹</button>}
    <div>На ёлке {data.count} {data.count%10===1&&data.count%100!==11?'игрушка':[2,3,4].includes(data.count%10)&&![12,13,14].includes(data.count%100)?'игрушки':'игрушек'}<progress max="12" value={toys.length}/>{data.count>12&&<small>Страница {data.page+1} из {Math.ceil(data.count/12)}</small>}</div>
    {data.count>12&&<button aria-label="Вперёд по ёлкам" disabled={(data.page+1)*12>=data.count||busy} onClick={()=>run(()=>load(data.page+1))}>›</button>}</div>
    {data.mine&&<p className="wish-friends"><StudioIcon name="friends" size={14}/> Друзей с игрушками · {data.friends}</p>}
    </>}
    </div>
    {data.empty?<><label className="wish-date">Открыть пожелания
    <select value={seal?date:'now'} onChange={e=>{lock(e.target.value!=='now');setDate(e.target.value)}}>
      <option value="now">Сразу</option><option value="jan">1 января {now.getUTCFullYear()+1}</option><option value="dec">25 декабря {decYear}</option>
    </select></label>{seal&&<p>В полночь по Москве</p>}
    <button className="club-action" disabled={busy} onClick={()=>run(async()=>{await load(0,'create');lock(false)})}>Создать ёлку</button></>:<>
    <div className="fir-actions">
    {!data.own?<button className="club-action ruby hang-action" disabled={busy} onClick={()=>show('new')}><Charm size={19} shape={0}/> Повесить игрушку</button>:<p className="wish-already"><StudioIcon name="check" size={16}/> Твоя игрушка на ёлке</p>}
    {data.mine&&<>
      <button className="club-link wish-story-action" disabled={busy} onClick={story}><StudioIcon name="spark" size={19}/> Поделиться в Историю ↗</button>
      <div className="wish-share-row"><button disabled={busy} onClick={share}><StudioIcon name="friends" size={17}/> Пригласить друзей</button>
      <button onClick={copyLink}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="7" y="7" width="13" height="13" rx="3"/><path d="M16 7V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h2"/></svg>{copied?'Ссылка скопирована':'Скопировать ссылку'}</button></div>
    </>}
    </div>
    {!data.mine&&<button className="club-link" disabled={busy} onClick={()=>setSlug('')}>Моя ёлка →</button>}
    </>}
  </section>}
  {error&&modal===null&&<button role="alert" onClick={()=>run(()=>load())}>{error} · Повторить</button>}
  </>}
  {(modal==='new'||toy)&&createPortal(<div className="wish-shade" onClick={()=>show(null)}>
   <section ref={sheet} role="dialog" aria-modal="true" aria-label={modal==='new'?'Повесить игрушку':'Пожелание'} className="wish-sheet" onClick={e=>e.stopPropagation()}>
    <button className="wish-close" aria-label="Закрыть" onClick={()=>show(null)}>×</button>
    {modal==='new'?<>
    <h2>Повесить игрушку</h2>
    <div className="shapes">{names.map((name,i)=><button aria-label={name} aria-pressed={i===shape} key={i} disabled={busy} onClick={()=>choose(i)}><Charm shape={i}/></button>)}</div>
    <textarea placeholder="Напиши пожелание…" maxLength={500} value={text} onChange={e=>write(e.target.value)}/>
    <p>{text.length} / 500 · Текст увидит только владелец и ты</p>
    {toggle('Анонимно',anonymous,hide)}
    {toggle(forced?'До '+new Date(data.open).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric'}):'Запечатать до 1 января',forced||seal,lock,forced)}
    <button className="club-action ruby" disabled={busy||!text.trim()} onClick={add}>Повесить на ёлку</button>
    </>:toy&&<div className="wish-read" onPointerDown={swipeStart} onPointerUp={swipeEnd} onPointerCancel={()=>{touch.current=null}}>
    <div className="wish-carousel">
      <button className="wish-arrow wish-prev" aria-label="Предыдущая игрушка" disabled={reading||data.count<2} onClick={()=>next(-1)}><StudioIcon name="chevron" size={29}/></button>
      <div key={toy.n} className="wish-preview" data-turn={turn} data-color={Number(modal)%3}>
        <div className="wish-preview-ball"><Charm size={67} shape={toy.shape}/></div>
        <strong>{names[toy.shape]||'Игрушка'}</strong>
        {toy.locked&&<small>Запечатано</small>}
      </div>
      <button className="wish-arrow wish-next" aria-label="Следующая игрушка" disabled={reading||data.count<2} onClick={()=>next(1)}><StudioIcon name="chevron" size={29}/></button>
    </div>
    <div className="wish-carousel-count" aria-live="polite">{reading?'Загрузка…':toy.n+' / '+data.count}</div>
    {toy.locked?<Timer until={toy.open} offset={data.offset} onOpen={()=>readPage(data.page,modal)}/>:toy.text?<blockquote>{toy.text}<p>{toy.name||'Анонимно'}</p></blockquote>:<p>{toy.hidden?'Скрыто':'Только для владельца ёлки'}</p>}
    
    {data.mine&&toy.text&&<button disabled={busy} onClick={()=>run(async()=>{const opened=navigation.current.version;await call({action:'report',slug:data.slug,n:toy.n});await load(data.page);if(opened===navigation.current.version)show(null)})}>Скрыть и пожаловаться</button>}
    </div>}
    {error&&<p role="alert">{error}</p>}
   </section>
  </div>,document.getElementById('root'))}
 </main>
}
