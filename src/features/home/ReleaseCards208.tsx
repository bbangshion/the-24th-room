import {lazy,Suspense,useEffect,useState} from 'react'
import {LazyImage} from '../../components/ui'
import {members} from '../../data/catalog'
import {asset} from '../../data/DataSyncService'
import type {Member,Objekt} from '../../data/model'
import {L} from '../../i18n/inline183'
import {useLocale} from '../../i18n/locale'
import {memberName} from '../../i18n/records'
import './releaseCards208.css'

const ObjektModal=lazy(()=>import('../objekt/ObjektCards').then(m=>({default:m.ObjektModal})))

function ReleaseGrid({person,date}:{person:Member;date:string}){
  const [cards,setCards]=useState<Objekt[]|null>()
  const [attempt,retry]=useState(0)
  const [open,show]=useState<Objekt>()
  const member=person.id
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    const timeout=window.setTimeout(()=>{controller.abort();setCards(null)},10000)
    fetch(asset('data/daily-objekt/'+member+'.json'),{signal,cache:'no-cache'})
      .then(response=>{
        if(!response.ok)throw Error('Objekt feed unavailable')
        return response.json()
      })
      .then((rows:Objekt[])=>{
        if(signal.aborted)return
        // Registration date is the only link to the release in the catalogue
        setCards(rows.filter(c=>c?.kind==='objekt'&&c.date===date&&c.members?.length===1&&
          c.members[0]===member&&c.image&&!c.unavailable))
      })
      .catch(()=>{if(!signal.aborted)setCards(null)})
      .finally(()=>clearTimeout(timeout))
    return ()=>{clearTimeout(timeout);controller.abort()}
  },[member,date,attempt])
  const loading=L('불러오는 중','Loading','読み込み中')
  return <>
    <div className="releaseGrid208" aria-live="polite" aria-busy={cards===undefined}>
      {cards===undefined?<div className="releaseState208">{loading}</div>:
        cards===null?<div className="releaseState208">
          {L('Objekt를 불러오지 못했어요','Couldn’t load the Objekt collection','Objektを読み込めませんでした')}
          <button type="button" className="releaseRetry208" onClick={()=>{setCards(undefined);retry(n=>n+1)}}>
            {L('다시 불러오기','Try again','再読み込み')}
          </button>
        </div>:cards.length===0?<div className="releaseState208">
          {L('이날 등록된 개인 Objekt가 없어요','No solo Objekt registered that day','この日に登録された個人Objektはありません')}
        </div>:cards.map(card=>
          <button key={card.id} className="releaseCard208" data-id={card.id} type="button"
            aria-haspopup="dialog" aria-label={memberName(person)+' '+card.season+' '+card.klass+' '+card.serial}
            onClick={()=>show(card)}>
            <LazyImage as="span" src={card.image} backup={card.original} label={member} alt=""/>
            <span className="releaseSerial208"><span>{card.season}</span><strong>{card.serial}</strong></span>
          </button>)}
    </div>
    {open&&<Suspense fallback={<span role="status">{loading}</span>}>
      <ObjektModal item={open} onClose={()=>show(undefined)}/>
    </Suspense>}
  </>
}

export default function ReleaseCards208({member,date}:{member?:Member;date:string}){
  const locale=useLocale()
  const [selected,select]=useState(members[0])
  const person=member??selected
  const title=L('발매일에 나온 Objekt','Release day Objekt','発売日のObjekt')
  return <section className="releaseCards208" data-member={person.id} aria-label={title}>
    <div className="releaseLayout208">
      <div className="releaseInfo208">
        <time dateTime={date}>{date.replaceAll('-',' / ')}</time>
        <h3>{title}</h3>
        {member?<div className="releaseName208">{member.id} {memberName(member,locale)}</div>:
          <label className="releaseChoice208">{L('멤버 선택','Choose a member','メンバーを選ぶ')}
            <select value={person.id} onChange={event=>select(members[event.currentTarget.selectedIndex])}>
              {members.map(m=><option key={m.id} value={m.id}>{m.id} {memberName(m,locale)}</option>)}
            </select>
          </label>}
      </div>
      <ReleaseGrid key={person.id+date} person={person} date={date}/>
    </div>
  </section>
}
