import {Guide,Expand} from './Viewing173'
import {lazy,Suspense,useEffect,useState} from 'react'
import {L} from '../os/common'
import {useLocale} from '../../i18n/locale'
import {toggleSide,wide,type Pick17} from './session'
import './pc.css'
import './chrome210.css'
const Preview=lazy(()=>import('./Preview'))
export default function Bar(){
 useLocale()
 const [open,show]=useState(false),[mini,fold]=useState(false)
 const [item,set]=useState<{item:Pick17;at:number}>()
 const [width,resize]=useState(()=>{try{return Math.min(52,Math.max(28,Number(localStorage.getItem('wav17.split'))||37))}catch{return 37}})
 useEffect(()=>{
  // HAUS preserves the previous page. Pause its players while the overlay is open.
  function quiet(){
   const haus=location.hash.startsWith('#/home/haus')
   if(!haus&&!location.hash.startsWith('#/home/replay'))return
   const selector=haus?'.side17 iframe,.players17 iframe':'.side17 iframe'
   for(const frame of document.querySelectorAll<HTMLIFrameElement>(selector))frame.contentWindow?.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),'https://www.youtube-nocookie.com')
  }
  window.addEventListener('hashchange',quiet)
  return ()=>window.removeEventListener('hashchange',quiet)
 },[])
 useEffect(()=>{
  const receive=(event:Event)=>{
   const d=(event as CustomEvent).detail
   if(!wide())return
   if(d?.toggle){show(o=>mini||!o);fold(false);return}
   if(!d?.item?.id||!d.item.title)return
   set(d);show(true);fold(false)
  }
  const shrink=()=>{if(!wide())show(false)}
  window.addEventListener('wav:side17',receive)
  window.addEventListener('resize',shrink)
  return ()=>{window.removeEventListener('wav:side17',receive);window.removeEventListener('resize',shrink)}
 },[mini])
 useEffect(()=>{
  const root=document.documentElement
  root.toggleAttribute('data-side17',open&&!mini)
  root.toggleAttribute('data-mini17',open&&mini)
  window.dispatchEvent(new Event('wav:layout17'))
  if(!open)set(undefined)
  return ()=>{root.removeAttribute('data-side17');root.removeAttribute('data-mini17')}
 },[open,mini])
 useEffect(()=>{
  document.documentElement.style.setProperty('--right17',width+'vw')
  const id=setTimeout(()=>{try{localStorage.setItem('wav17.split',String(width))}catch{}},250)
  return ()=>clearTimeout(id)
 },[width])
 const change=(n:number)=>resize(Math.min(52,Math.max(28,n)))
 return <>
 <nav className="bar17" aria-label="WAV 17">
  <a href="#/home/desk">MY WAV DESKTOP</a><a href="#/home/replay">STAGE REPLAY</a><a href="#/home/day">{L('타임라인','Timeline','タイムライン')}</a>
  <button type="button" aria-pressed={open} onClick={toggleSide}>◫　{L('분할 보기','Split view','分割表示')}</button>
 </nav>
 <Guide/>
 {open&&<aside className="side17" data-mini={mini} aria-label={L('감상 패널','Viewing panel','プレビュー')}>
 {!mini&&<div className="edge17" role="separator" tabIndex={0} aria-label={L('패널 너비','Panel width','パネル幅')} aria-orientation="vertical" aria-valuemin={28} aria-valuemax={52} aria-valuenow={Math.round(width)}
 onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();change(width+(e.key==='ArrowLeft'?2:-2))}}}
 onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))change(100-e.clientX/innerWidth*100)}}/>}
 <div className="head17"><small>THE 24TH　 /　{mini?'MINI':'VIEWER'}</small>
 {item&&<button onClick={()=>fold(!mini)}>{mini?L('펼치기','Expand','開く'):L('미니','Mini','ミニ')}</button>}
 {item&&!mini&&<Expand/>}
 <button onClick={()=>show(false)} aria-label={L('패널 닫기','Close panel','パネルを閉じる')}>×</button></div>
 {item?<Suspense fallback={<progress/>}><Preview key={item.item.id+':'+item.at} {...item}/></Suspense>:<div className="idle17">
 <span>◫</span><h2>{L('목록에서 골라 보세요','Pick a record','記録を選択')}</h2>
 <p>{L('검색 결과나 카드에서 영상이나 사진을 선택하면 이곳에 열려요','Choose a photo or video from the results to open it here','一覧から写真や動画を選ぶとここに表示されます')}</p>
 <a href="#/archive/search">{L('통합 검색','Search','検索')}</a><a href="#/media/fancam">{L('직캠','Focus cams','チッケム')}</a></div>}
 </aside>}
 </>
}
