import {lazy,Suspense,useLayoutEffect} from 'react'
import {href} from '../../app/routes'
import {L} from '../../i18n/inline183'
import './desk221.css'
const Live=lazy(()=>import('./Live221'))
const Creator=lazy(()=>import('./Creator221'))
const Ticket=lazy(()=>import('./Ticket221'))
const names={live:'Live Desk',ticket:'Ticket',creator:'Creator'}
export default function Desk221({tab}:{tab:keyof typeof names}){
 useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[tab])
 return <div className="wrap page wavDesk221">
  <header className="head221"><div><a className="back221" href={href('home')}>{L('홈으로','Home','ホーム')}</a>
   <h1>WAV <em>{names[tab]}</em></h1></div>
   <nav aria-label="WAV"><a href={href('home',undefined,{desk:'live'})} aria-current={tab==='live'?'page':undefined}>LIVE DESK</a>
    <a href={href('home',undefined,{desk:'ticket'})} aria-current={tab==='ticket'?'page':undefined}>TICKET</a>
    <a href={href('home',undefined,{desk:'creator'})} aria-current={tab==='creator'?'page':undefined}>CREATOR</a>
   </nav>
  </header>
  <Suspense fallback={<p role="status">{L('기록을 불러오는 중','Opening records','読み込み中')}</p>}>
   {tab==='live'?<Live/>:tab==='ticket'?<Ticket/>:<Creator/>}
  </Suspense>
 </div>
}
