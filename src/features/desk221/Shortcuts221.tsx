import {href} from '../../app/routes'
import {memberIndex} from '../../data/catalog'
import {memberName} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {useMonitor221} from './monitor221'
import {state221} from './sessions221'
import './desk221.css'

export default function Shortcuts221(){
 const {feed}=useMonitor221()
 const on=feed.rows.filter(r=>state221(r,feed,Date.now())==='live')
 return <nav className="short221 wrap" aria-label="WAV Desk">
  <a href={href('home',undefined,{desk:'live'})}><b>LIVE DESK</b>
   {on.length?<span className="on221">{on.slice(0,2).map(r=>memberName(memberIndex.get(r.id)!)).join(' ')}{on.length>2?' +'+(on.length-2):''}</span>:<span>COSMO LIVE</span>}</a>
  <a href={href('home',undefined,{desk:'ticket'})}><b>WAV TICKET</b><span>{L('공연과 팬사인회','Shows and fan signs','公演とサイン会')}</span></a>
  <a href={href('home',undefined,{desk:'creator'})}><b>WAV CREATOR</b><span>{L('사진 편집실','Photo desk','写真編集室')}</span></a>
 </nav>
}
