import { homeLabel } from './homeLabel'
import { wording } from '../../i18n/wording.js'
import {lazy,Suspense,useEffect,useState} from 'react'
import {kstDay,dateText} from '../../app/dates'
import {asset} from '../../data/DataSyncService'
import {memberIndex} from '../../data/catalog'
import type {Objekt} from '../../data/model'
import {memberName} from '../../i18n/records'
import {useLocale} from '../../i18n/locale'
import {LazyImage} from '../../components/ui'
import {selection,turn} from './dailyPick'
import {useWav} from '../../app/wavState'
import {href} from '../../app/routes'
import './dailyCards.css'
const Detail=lazy(()=>import('../objekt/ObjektCards').then(m=>({default:m.ObjektModal})))
export default function DailyCards(){
 const {owned,wish}=useWav()
 const [attempt,retry]=useState(0)
 const [date,setDate]=useState(kstDay)
 const [result,set]=useState<{date:string;cards:Objekt[]}>()
 const [open,show]=useState<Objekt>()
 const {member,cycle}=turn(date)
 const person=memberIndex.get(member)!
 const lang=useLocale()
 const label=lang==='ko'?'오늘의 오브젝트':lang==='ja'?'今日のObjekt':"Today's Objekts"
 useEffect(()=>{
   let timer=0
   function update(){
     clearTimeout(timer)
     setDate(kstDay())
     timer=window.setTimeout(update,86400000-(Date.now()+32400000)%86400000+40)
   }
   update()
   document.addEventListener('visibilitychange',update)
   window.addEventListener('pageshow',update)
   return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',update);window.removeEventListener('pageshow',update)}
 },[])
 useEffect(()=>{
   const abort=new AbortController()
   const timeout=window.setTimeout(()=>{abort.abort();set({date,cards:[]})},10000)
   function again(){if(!document.hidden)retry(n=>n+1)}
   window.addEventListener('online',again)
   fetch(asset('data/daily-objekt/'+member+'.json'),{signal:abort.signal,cache:'no-cache'}).then(r=>{
     if(!r.ok)throw Error()
     return r.json()
   }).then((rows:Objekt[])=>{
     const cards=selection(rows.filter(c=>c.kind==='objekt'&&c.members.length===1&&c.members[0]===member&&c.image),cycle)
     if(!abort.signal.aborted)set({date,cards})
   }).catch(()=>{if(!abort.signal.aborted)set({date,cards:[]})})
   .finally(()=>clearTimeout(timeout))
   return ()=>{clearTimeout(timeout);abort.abort();window.removeEventListener('online',again)}
 },[date,member,cycle,attempt])
 const cards=result?.date===date?result.cards:undefined
 return <>
 <section className="todayCards" aria-labelledby="todays-title">
  <header><div><time dateTime={date}>{dateText(date)} KST</time><h2 id="todays-title">{label}</h2></div>
  <a href={href('objekt','catalog',{member})}><i style={{background:person.color}} aria-hidden/>{member} {homeLabel(memberName(person,lang))}</a></header>
  <div className="todayRow" aria-busy={!cards}>
   {!cards?[0,1,2].map(i=><i aria-hidden key={i}/>):cards.length===3?cards.map(card=>
    <button key={card.id} type="button" aria-label={wording(card.title)} aria-haspopup="dialog" onClick={()=>show(card)}>
      <LazyImage as="span" src={card.image} backup={card.original} alt="" label={card.serial}/>
      {(owned[card.id]||wish[card.id])&&<small>{owned[card.id]?(lang==='ko'?'소장':lang==='ja'?'所持':'Owned'):(lang==='ko'?'위시':lang==='ja'?'希望':'Wish')}</small>}
      <span>{card.season}</span><strong>{card.serial}</strong>
    </button>):<div className="retry23"><a href={href('objekt','catalog',{member})}>{lang==='ko'?'도감에서 보기':lang==='ja'?'図鑑を見る':'View catalogue'}</a><button type="button" onClick={()=>{set(undefined);retry(n=>n+1)}}>{lang==='ko'?'다시 불러오기':lang==='ja'?'再読み込み':'Retry'}</button></div>}
  </div>
  {open&&<Suspense fallback={<progress/>}><Detail item={open} onClose={()=>show(undefined)}/></Suspense>}
 </section>
 <a className="yearDoor195" href="#/archive/2026">
   <span>{lang==='ko'?'2026 돌아보기':lang==='ja'?'2026年を振り返る':'2026 in review'}</span>
   <small>01.01 — 12.31</small>
   <b aria-hidden>›</b>
 </a>
 </>
}
