// Adapt to both resizing WebViews and keyboards that overlay the visual viewport.
const root=document.documentElement
const viewport=window.visualViewport
let frame,settled,field
const detach=new MutationObserver(()=>{if(field&&!field.isConnected)clear()})
const match='textarea,input:not([type=hidden],[type=checkbox],[type=radio],[type=file],[type=range],[type=color],[type=button],[type=submit])'

function place(){
  if(!field?.isConnected||document.activeElement!==field)return
  const top=viewport?.offsetTop||0
  const height=viewport?.height||innerHeight
  const covered=Math.max(0,innerHeight-height-top)
  root.style.setProperty('--covered',covered+'px')
  root.style.setProperty('--visible-height',height+'px')
  const box=field.getBoundingClientRect()
  if(box.bottom>top+height-24||box.top<top+32){
    field.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
  }
}
function resize(){
  if(!field)return
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(place)
  clearTimeout(settled)
  settled=setTimeout(place,240)
}
document.addEventListener('focusin',event=>{
  if(!event.target.matches(match)||event.target.readOnly)return
  field=event.target
  detach.observe(document.body,{childList:true,subtree:true})
  root.classList.add('typing')
  resize()
})
function clear(){
  detach.disconnect()
  field=null
  clearTimeout(settled)
  cancelAnimationFrame(frame)
  root.classList.remove('typing')
  root.style.removeProperty('--covered')
  root.style.removeProperty('--visible-height')
}
document.addEventListener('focusout',event=>{if(event.target===field)clear()})
viewport?.addEventListener('resize',resize)
window.addEventListener('resize',resize)
window.Telegram?.WebApp?.onEvent?.('viewportChanged',resize)
