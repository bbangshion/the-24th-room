import high from './divine02-101z-hd.webp'
import cards from './divine02-101z.webp'
import './opening.css'

export function opening(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 if(reduced.matches||!/^#?\/?(?:home\/?)?$/.test(location.hash)||location.search||document.hidden)return
 const flag='24th.opened.4'
 try{if(localStorage.getItem(flag))return;localStorage.setItem(flag,'1')}catch{
  try{if(sessionStorage.getItem(flag))return;sessionStorage.setItem(flag,'1')}catch{return}
 }
 const cover=document.createElement('dialog')
 cover.className='opening24'
 if(!cover.showModal)return
 const [label,skip]=document.documentElement.lang==='ko'?['오프닝','건너뛰기']:document.documentElement.lang==='ja'?['オープニング','スキップ']:['Opening','Skip']
 cover.setAttribute('aria-label',label)
 const fan=document.createElement('div')
 fan.className='fan24'
 fan.setAttribute('aria-hidden','true')
 const connection=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection
 const hd=(devicePixelRatio>1||innerWidth>=900)&&!connection?.saveData&&!/2g|3g/.test(connection?.effectiveType||'')
 fan.style.setProperty('--sheet','url("'+(hd?high:cards)+'")')
 for(let n=0;n<24;n++){
  const card=document.createElement('i')
  card.dataset.member='S'+String(n+1).padStart(2,'0')
  card.style.animationDelay=(120*n)+'ms'
  card.style.backgroundPosition=(n%6*20)+'% '+(Math.floor(n/6)*100/3)+'%'
  fan.append(card)
 }
 const gold=document.createElement('b'),title=document.createElement('span'),button=document.createElement('button')
 gold.textContent='24'
 title.textContent='THE 24TH PLATFORM'
 button.textContent=skip+'  ›'
 const meter=document.createElement('div')
 meter.className='score24'
 fan.append(gold,title,meter)
 cover.append(fan,button)
 document.body.append(cover)
 const close=()=>{
  clearTimeout(timer)
  window.removeEventListener('hashchange',close)
  window.removeEventListener('pagehide',close)
  reduced.removeEventListener?.('change',close)
  cover.close()
  cover.remove()
 }
 const timer=window.setTimeout(close,4850)
 cover.onclick=close
 cover.oncancel=close
 cover.onanimationend=e=>{if(e.target===cover)close()}
 window.addEventListener('hashchange',close)
 window.addEventListener('pagehide',close)
 reduced.addEventListener?.('change',close)
 cover.showModal()
}
