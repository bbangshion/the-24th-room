import {lazy,Suspense,useEffect,useState} from 'react'
import {kstDay,dateText} from '../../app/dates'
import {asset} from '../../data/DataSyncService'
import {memberIndex} from '../../data/catalog'
import type {Objekt} from '../../data/model'
import {memberName} from '../../i18n/records'
import {useLocale} from '../../i18n/locale'
import {LazyImage} from '../../components/ui'
import {selection,turn} from './dailyPick'
import {href} from '../../app/routes'
import './dailyCards.css'
const Detail=lazy(()=>import('../objekt/ObjektCards').then(m=>({default:m.ObjektModal})))
export default function DailyCards(){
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
   fetch(asset('data/daily-objekt/'+member+'.json'),{signal:abort.signal,cache:'no-cache'}).then(r=>{
     if(!r.ok)throw Error()
     return r.json()
   }).then((rows:Objekt[])=>{
     const cards=selection(rows.filter(c=>c.kind==='objekt'&&c.members.length===1&&c.members[0]===member&&c.image),cycle)
     if(!abort.signal.aborted)set({date,cards})
   }).catch(()=>{if(!abort.signal.aborted)set({date,cards:[]})})
   return ()=>abort.abort()
 },[date,member,cycle])
 const cards=result?.date===date?result.cards:undefined
 return <section className="todayCards" aria-labelledby="todays-title">
  <header><div><time dateTime={date}>{dateText(date)} KST</time><h2 id="todays-title">{label}</h2></div>
  <a href={href('objekt','catalog',{member})}><i style={{background:person.color}} aria-hidden/>{member} {memberName(person,lang)}</a></header>
  <div className="todayRow" aria-busy={!cards}>
   {!cards?[0,1,2].map(i=><i aria-hidden key={i}/>):cards.length===3?cards.map(card=>
    <button key={card.id} type="button" aria-label={card.title} aria-haspopup="dialog" onClick={()=>show(card)}>
      <LazyImage as="span" src={card.image} backup={card.original} alt="" label={card.serial}/>
      <span>{card.season}</span><strong>{card.serial}</strong>
    </button>):<a href={href('objekt','catalog',{member})}>{lang==='ko'?'도감에서 보기':lang==='ja'?'図鑑を見る':'View catalogue'}</a>}
  </div>
  {open&&<Suspense fallback={<progress/>}><Detail item={open} onClose={()=>show(undefined)}/></Suspense>}
 </section>
}
