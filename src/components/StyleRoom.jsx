import {motion, useReducedMotion} from 'framer-motion'
import StudioIcon from './StudioIcon'

export function SplashScreen(){
  const still=useReducedMotion()
  return <section className="launch" role="status">
    <svg viewBox="0 0 160 160" width="160" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
      <circle cx="80" cy="80" r="77" opacity=".14"/>
      <motion.circle cx="80" cy="80" r="77" strokeDasharray="152 332" animate={{rotate:still?0:360}} transition={{duration:2,repeat:Infinity,ease:'linear'}}/>
      <path d="M43 125V72a37 37 0 0 1 74 0v53zM74 67a6 6 0 1 1 8 6q-2 1-2 4v4L54 97q-4 4 2 4h48q6 0 2-4L80 81"/>
      <path d="M107 28q0 11-9 11 9 0 9 11 0-11 9-11-9 0-9-11" fill="currentColor"/>
    </svg>
    <h1>Style Room</h1><p>ИИ-ПРИМЕРОЧНАЯ</p><small>Открываем гардероб...</small>
  </section>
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
      <StudioIcon name={icon} size={26}/><b>{title}</b><span>{sub}</span>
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
