import {motion, useReducedMotion} from 'framer-motion'
import StudioIcon from './StudioIcon'

function HolidayFir({intro=false}){
  const reduced=useReducedMotion()
  const animate=intro&&!reduced
  return <motion.g initial={animate?{scaleY:0,opacity:0}:false} animate={{scaleY:1,opacity:1}}
    style={{transformOrigin:'50% 100%'}} transition={{...spring,delay:1.04}}>
    <path d="M80 34Q74 55 54 68l14-1Q56 84 44 89l16-1q-8 13-25 24 45 14 90 0-17-11-25-24l16 1Q104 84 92 67l14 1Q86 55 80 34ZM80 120v11" fill="#114536" strokeLinejoin="round"/>
    <path d="M57 67q27-3 40-12M51 88q32-3 47-13M43 112q40-4 63-20" strokeDasharray=".6 3.2" strokeWidth="2"/>
    <path d="M80 15l3 8 9 2-7 5 1 9-6-5-7 5 2-9-7-5 9-2Z" fill="#ffdf8d"/>
    {[[74,55],[90,75],[61,90],[99,106]].map(([x,y],i)=>
      <motion.g key={x} initial={animate?{scale:0}:false} animate={{scale:1}}
        transition={{type:'spring',stiffness:360,damping:12,delay:1.33+i*.09}}>
        <circle cx={x} cy={y} r="6" fill={i===2?'#e3c57c':'#d92b2b'} stroke="#ffdda0" strokeWidth="1"/>
        <circle cx={x-2} cy={y-2} r="1.5" fill="#fff" stroke="none"/>
      </motion.g>)}
  </motion.g>
}
export function SplashScreen({ready}){
  const still=useReducedMotion()
  return <motion.section className="launch" role="status" initial={{opacity:0}}
    animate={{opacity:ready?0:1,y:ready&&!still?-10:0}} transition={{duration:.18}}>
    <svg viewBox="0 0 160 160" width="184" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="80" cy="80" r="77" opacity=".14"/>
      <motion.circle cx="80" cy="80" r="77" transform="rotate(-90 80 80)" initial={{pathLength:still?1:0}} animate={{pathLength:1}} transition={{duration:1.15}}/>
      {!still&&<>
        {[-1,1].map(side=><motion.path key={side} d={side<0?'M80 35a37 37 0 0 0-37 37v53h37':'M80 35a37 37 0 0 1 37 37v53H80'}
          animate={{x:side*33,opacity:0}} transition={{delay:1,duration:.36}}/>)}
        <motion.path animate={{opacity:0}} transition={{delay:.9,duration:.18}} d="M74 67a6 6 0 1 1 8 6q-2 1-2 4v4L54 97q-4 4 2 4h48q6 0 2-4L80 81"/>
      </>}
      <HolidayFir intro/>
    </svg>
    <h1>Style Room</h1><p>ИИ-ПРИМЕРОЧНАЯ</p><small>Открываем гардероб…</small>
  </motion.section>
}

export function Avatar({user}){
  return <span className="portrait">{user?.photo_url?<img src={user.photo_url} alt=""/>:user?.first_name?.[0]||'S'}</span>
}
export function Crown(){
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M4.5 16 2 6l6 4 4-7 4 7 6-4-2.5 10zM5 20h14"/></svg>
}

export function Offers({onOpenTree,referral,banner,hasActiveSub,onOpenClub,onOpenOwn,onOpenReferrals,onOpenSubs}){
  const count=Number(referral?.referralCount||0)+Number(referral?.pendingReferrals||0)
  const offers=[
    ['fir','Ёлка желаний','Собрать пожелания',onOpenTree],
    ['gift','Бонусы','Каждый день',onOpenClub],
    ['bag','Вещь мечты','По ссылке WB',onOpenOwn],
    ['friends','Друзья',referral?'Приглашено · '+count:'Пригласить',onOpenReferrals],
  ]
  if(banner?.enabled&&!hasActiveSub)offers.push(['diamond',banner.title,banner.subtitle,onOpenSubs])
  return <div className="offers no-scrollbar">{offers.map(([icon,title,sub,open])=>
    <button key={icon} onClick={open}>
      {icon==='fir'?<svg aria-hidden="true" viewBox="0 0 160 160" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><HolidayFir/></svg>:<StudioIcon name={icon} size={26}/>}<b>{title}</b><span>{sub}</span>
    </button>)}</div>
}

export const spring={type:'spring',stiffness:220,damping:26}
export function Page({children}){
  const reduced=useReducedMotion()
  return <motion.div className="winter-page" initial={{opacity:0,x:reduced?0:10}} animate={{opacity:1,x:0}} transition={spring}>{children}</motion.div>
}
export function Winter(){
  return <div className="winter" aria-hidden="true">
    <svg viewBox="0 0 400 48" fill="none" stroke="#E3C57C" strokeDasharray=".5 6" strokeLinecap="round" strokeWidth="1.5"><path d="M-20 1Q200 47 420 1"/></svg>
    {Array.from({length:18},(_,i)=><i key={i} style={{left:(i*37%100)+'%',animationDelay:-i*2.7+'s',animationDuration:(16+i%6*3)+'s'}}/>)}
  </div>
}
