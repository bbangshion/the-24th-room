import {useState,type CSSProperties} from 'react'
import {memberIndex,members} from '../../data/catalog'
import type {MemberId} from '../../data/model'
import {memberName} from '../../i18n/records'
import {L} from '../os/common'
import {colorOf,Favorite,copyFor} from '../issues/Favorite'
import {annotate,useCabinet} from '../issues/cabinet164'
import {FolioDialog,Notice} from '../issues/Reader164'
import Personal from '../issues/Personal'
import {sound} from './foley'
import './monthly164.css'
const nameOf=(id:MemberId)=>memberName(memberIndex.get(id)!)
export function YearShelf({read}:{read:(key:string)=>void}){
  const shelf=useCabinet()
  const keys=Object.keys(shelf).filter(k=>shelf[k].bound).sort().reverse()
  const years=[...new Set(keys.map(k=>k.slice(0,4)))]
  const [selected,select]=useState('')
  const y=years.includes(selected)?selected:years[0]
  return <div className="myYear" data-testid="monthly-shelf">
    <div><strong>{L('월간 화보','Monthly editions','月刊写真集')}</strong>
      {y&&<select value={y} aria-label={L('화보 연도','Edition year','年')} onChange={e=>select(e.target.value)}>
        {years.map(year=><option key={year}>{year}</option>)}
      </select>}</div>
    {y?<div className="mySpines">
      {keys.filter(k=>k.startsWith(y)).reverse().map(k=>{
        const id=k.slice(8) as MemberId,copy=shelf[k]
        const title=copy.title||nameOf(id)
        return <button style={{'--spine':colorOf(id)} as CSSProperties} key={k} aria-label={k.slice(0,7)+' '+title} title={title} onClick={()=>read(k)}>
          <b>{k.slice(5,7)}</b><span>{title}</span><i>W</i>
        </button>
      })}
    </div>:<p>{L('현관에서 월간 화보를 받아 이곳에 꽂아 보세요','Unwrap the monthly issue at the entrance to start your shelf','玄関で月刊号を受け取って本棚に飾ろう')}</p>}
    <Notice/>
  </div>
}
type Props={period:string;member:MemberId;reading:boolean;read:(k:string)=>void;close:()=>void;shelve:()=>void}
export default function MonthlyHaus({period,member,reading,read,close,shelve}:Props){
  const shelf=useCabinet()
  const [id,choose]=useState(member)
  const key=period+'.'+id,copy=shelf[key]
  if(reading)return <Personal key={period+member} initial={period} sofa={{id:member,close,shelf:shelve}}/>
  return <FolioDialog kind="mfMail" label={L('월간 화보 우편함','Monthly post','月刊ポスト')} close={close}>
    <div className="mfPacket">
      <div className="mfToolbar"><span>HAUS　/　{period.replace('-','　')}</span><button onClick={close}>{L('닫기','Close','閉じる')}</button></div>
      <div className={'mfEnvelope'+(copy?.opened?' mfUnwrapped':'')} style={{'--spine':colorOf(id)} as CSSProperties}>
        <div className="mfWrap"><b>WAV</b><i>{copy?.title||copyFor(id)[0]}</i><small>{nameOf(id)}</small></div>
        <div className="mfPaper">
          <small>THE 24TH HAUS　 / 　MONTHLY</small>
          <div><strong>{nameOf(id)}</strong><Favorite id={id} decorative/></div>
          <span>FROM A WAV</span>
        </div>
      </div>
      <select aria-label={L('받을 화보','Select issue','メンバーを選ぶ')} value={id} onChange={e=>choose(e.target.value as MemberId)}>
        {members.map(m=><option key={m.id} value={m.id}>{memberName(m)}</option>)}
      </select>
      <button data-testid="monthly-open" className="mfGold" onClick={()=>{
        sound('rustle')
        if(!copy?.opened)annotate(key,{opened:true})
        else read(key)
      }}>{copy?.opened?L('거실 소파에서 읽기','Read on the sofa','ソファで読む'):L('월간 화보 개봉','Unwrap issue','月刊号を開封')}</button>
      <Notice/>
    </div>
  </FolioDialog>
}
