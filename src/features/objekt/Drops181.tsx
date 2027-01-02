import { StepLabel205 } from '../StepLabel205'
import {useMemo,useState} from 'react'
import type {Objekt} from '../../data/model'
import {useToday} from '../../app/dates'
import {useActive185,useStock185 as useWav} from './linked185'
import {quantity} from '../../app/wavState'
import {L,num,storageWarning,useLocal} from '../os/common'
import {award181,dates181,estimate181} from './drops181'
import {recordText} from '../../i18n/records'

export default function Drops181({items}:{items:Objekt[]}){
 const today=useToday(),wav=useWav()
 const [period,shift]=useState(0),[key,pick]=useState(''),[ix,slot]=useState(0)
 const [raw,save,error]=useLocal<unknown>('drops181',{})
 const linked=useActive185()
 const values=useMemo(()=>{
   if(!linked)return dates181(raw)
   return Object.fromEntries(linked.bag.cards.map(c=>[c.item.id,c.tokens.map(t=>{
     const minted=linked.copies.get(t)?.mint
     return minted?new Date(minted).getUTCDate():0
   })]))
 },[raw,linked])
 const cards=useMemo(()=>items.filter(x=>award181(x.klass)&&wav.owned[x.id]),[items,wav.owned])
 const card=cards.find(c=>c.id===key)||cards[0]
 const copies=card?quantity(wav,card.id):0,copy=Math.max(0,Math.min(ix,copies-1))
 const month=new Date(Date.UTC(+today.slice(0,4),+today.slice(5,7)-1+period,1))
 const table=estimate181(cards,wav,values,month.getUTCFullYear(),month.getUTCMonth()+1)
 const label=month.toISOString().slice(0,7)
 return <div className="ledger181">
 <p>{linked?L('지갑의 민팅일 중 확인된 날짜만 반영한 예상치예요','Estimate from known mint dates in this wallet','確認済みの発行日だけを使った予測です'):L('내가 모은 카드에 민팅일을 UTC 기준으로 적어 두면 받을 COMO를 미리 볼 수 있어요','Estimate based only on mint days you enter in UTC','UTCの発行日を入力した所蔵カードのみの予測値')}</p>
 <div className="tools181">
  <button onClick={()=>shift(period-1)} disabled={period===0} aria-label={L('이전 달','Previous month','前月')}><StepLabel205 action="prev"/></button>
  <strong>{label}　{table.filled?num(table.total):'—'} COMO</strong>
  <button onClick={()=>shift(period+1)} disabled={period===11} aria-label={L('다음 달','Next month','翌月')}><StepLabel205 action="next"/></button>
 </div>
 <div className="calendar181">{table.days.map(d=><div key={d.day}><time dateTime={label+'-'+String(d.day).padStart(2,'0')}>{String(d.day).padStart(2,'0')}</time>　+{num(d.amount)} COMO{d.carried>0&&<small>　{L('말일 이월','Month-end','月末繰越')} {d.carried}</small>}</div>)}</div>
 {card?<><div className="tools181">
 <select aria-label={L('지급 대상 카드','Eligible card','対象カード')} value={card.id} onChange={e=>{pick(e.target.value);slot(0)}}>
  {cards.map(c=><option key={c.id} value={c.id}>{recordText(c.title)}  {c.klass} (+{award181(c.klass)})</option>)}
 </select>
 {copies>1&&<select value={copy} aria-label={L('소장 순서','Copy index','所蔵順')} onChange={e=>slot(Number(e.target.value))}>
  {Array.from({length:copies},(_,i)=><option key={i} value={i}>#{i+1}</option>)}
 </select>}
 <label>{L('민팅일','Mint day','発行日')} UTC　<select disabled={!!linked} value={values[card.id]?.[copy]||0} onChange={e=>{
  const days=Array.from({length:copies},(_,i)=>i===copy?Number(e.target.value):values[card.id]?.[i]||0)
  const next={...values,[card.id]:days}
  if(!days.some(Boolean))delete next[card.id]
  save(next)
 }}>
 <option value="0">{L('미등록','Unset','未登録')}</option>
 {Array.from({length:31},(_,i)=><option key={i+1}>{i+1}</option>)}
 </select></label>
 </div><p>{linked?L('민팅일 확인','Dated copies','発行日を確認'):L('입력한 카드','Copies entered','入力済み')} {table.filled} / {table.eligible}  (09:00 KST)</p></>:<a className="text-link" href="#/objekt/catalog">{L('도감에서 Special이나 Premier 카드 고르기','Add a Special or Premier Objekt','図鑑でSpecial・Premierを登録')}</a>}
 <small>{L('Special은 1 COMO, Premier는 2 COMO로 계산해요', 'Special earns 1 COMO and Premier earns 2','Specialは1 COMO、Premierは2 COMOで計算します')}</small><small>{L('해당 날짜가 없는 달은 말일로 잡았어요','Short months use the last day','該当日がない月は月末に集計します')}</small><small>{L('실제로 받은 COMO는 COSMO에서 확인해 주세요','Check your actual credits in COSMO','Special 1・Premier 2 COMO　存在しない日は月末に集計　実際の配布はCOSMOで確認してください')}</small>
 {error&&<p role="alert">{storageWarning()}</p>}
 </div>
}
