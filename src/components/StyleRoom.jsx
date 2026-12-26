import StudioIcon from './StudioIcon'
import Evergreen from './Evergreen'

export function Avatar({user}){
  return <span className="portrait">{user?.photo_url?<img src={user.photo_url} alt=""/>:user?.first_name?.[0]||'S'}</span>
}
export function Crown(){
  return <StudioIcon name="crown" size={21}/>
}

export function Offers({onOpenTree,referral,banner,hasActiveSub,onOpenClub,onOpenOwn,onOpenReferrals,onOpenSubs}){
  const count=Number(referral?.referralCount||0)+Number(referral?.pendingReferrals||0)
  const offers=[
    ['fir','Ёлка желаний','Открыть ёлку',onOpenTree],
    ['gift','Бонусы','Каждый день',onOpenClub],
    ['bag','Вещь мечты','По ссылке WB',onOpenOwn],
    ['friends','Друзья',referral?'Приглашено · '+count:'Пригласить',onOpenReferrals],
  ]
  if(banner?.enabled&&!hasActiveSub)offers.push(['diamond',banner.title,banner.subtitle,onOpenSubs])
  return <div className="offers no-scrollbar">{offers.map(([icon,title,sub,open])=>
    <button key={icon} onClick={open}>
      {icon==='fir'?<Evergreen mini/>:<StudioIcon name={icon} size={25}/>}<b>{title}</b><span>{sub}</span>
    </button>)}</div>
}

export const spring={type:'spring',stiffness:220,damping:26}
export function Page({children}){
  return <div className="winter-page">{children}</div>
}
export function Winter(){
  return <div className="winter" aria-hidden="true">
    <svg viewBox="0 0 400 48" fill="none" stroke="#E3C57C" strokeDasharray=".5 6" strokeLinecap="round" strokeWidth="1.5"><path d="M-20 1Q200 47 420 1"/></svg>
    {Array.from({length:10},(_,i)=><i key={i} style={{left:(i*37%100)+'%',animationDelay:-i*2.7+'s',animationDuration:(16+i%6*3)+'s'}}/>)}
  </div>
}
