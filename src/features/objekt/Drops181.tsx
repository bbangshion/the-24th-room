import {useMemo,useState} from 'react'
import type {Objekt} from '../../data/model'
import {useToday} from '../../app/dates'
import {useWav,quantity} from '../../app/wavState'
import {L,num,storageWarning,useLocal} from '../os/common'
import {award181,dates181,estimate181} from './drops181'
import {recordText} from '../../i18n/records'

export default function Drops181({items}:{items:Objekt[]}){
 const today=useToday(),wav=useWav()
 const [period,shift]=useState(0),[key,pick]=useState(''),[ix,slot]=useState(0)
 const [raw,save,error]=useLocal<unknown>('drops181',{})
 const values=useMemo(()=>dates181(raw),[raw])
 const cards=useMemo(()=>items.filter(x=>award181(x.klass)&&wav.owned[x.id]),[items,wav.owned])
 const card=cards.find(c=>c.id===key)||cards[0]
 const copies=card?quantity(wav,card.id):0,copy=Math.max(0,Math.min(ix,copies-1))
 const month=new Date(Date.UTC(+today.slice(0,4),+today.slice(5,7)-1+period,1))
 const table=estimate181(cards,wav,values,month.getUTCFullYear(),month.getUTCMonth()+1)
 const label=month.toISOString().slice(0,7)
 return <div className="ledger181">
 <p>{L('내 소장 기준 예상치 · 민팅일을 UTC 기준으로 직접 입력한 카드만 계산해요','Estimate based only on mint days you enter in UTC','UTCの発行日を入力した所蔵カードのみの予測値')}</p>
 <div className="tools181">
  <button onClick={()=>shift(period-1)} disabled={period===0} aria-label={L('이전 달','Previous month','前月')}>‹</button>
  <strong>{label}　{table.filled?num(table.total):'—'} COMO</strong>
  <button onClick={()=>shift(period+1)} disabled={period===11} aria-label={L('다음 달','Next month','翌月')}>›</button>
 </div>
 <div className="calendar181">{table.days.map(d=><div key={d.day}><time dateTime={label+'-'+String(d.day).padStart(2,'0')}>{String(d.day).padStart(2,'0')}</time>　+{num(d.amount)} COMO{d.carried>0&&<small>　{L('말일 이월','Month-end','月末繰越')} {d.carried}</small>}</div>)}</div>
 {card?<><div className="tools181">
 <select aria-label={L('지급 대상 카드','Eligible card','対象カード')} value={card.id} onChange={e=>{pick(e.target.value);slot(0)}}>
  {cards.map(c=><option key={c.id} value={c.id}>{recordText(c.title)} · {c.klass} (+{award181(c.klass)})</option>)}
 </select>
 {copies>1&&<select value={copy} aria-label={L('소장 순서','Copy index','所蔵順')} onChange={e=>slot(Number(e.target.value))}>
  {Array.from({length:copies},(_,i)=><option key={i} value={i}>#{i+1}</option>)}
 </select>}
 <label>{L('민팅일','Mint day','発行日')} UTC　<select value={values[card.id]?.[copy]||0} onChange={e=>{
  const days=Array.from({length:copies},(_,i)=>i===copy?Number(e.target.value):values[card.id]?.[i]||0)
  const next={...values,[card.id]:days}
  if(!days.some(Boolean))delete next[card.id]
  save(next)
 }}>
 <option value="0">{L('미등록','Unset','未登録')}</option>
 {Array.from({length:31},(_,i)=><option key={i+1}>{i+1}</option>)}
 </select></label>
 </div><p>{L('입력한 카드','Copies entered','入力済み')} {table.filled} / {table.eligible}　·　09:00 KST</p></>:<a className="text-link" href="#/objekt/catalog">{L('도감에서 Special · Premier 소장 등록','Add a Special or Premier Objekt','図鑑でSpecial・Premierを登録')} ↗</a>}
 <small>{L('Special 1 · Premier 2 COMO　해당 일이 없으면 그달 말일로 계산해요　실제 지급은 COSMO에서 확인해 주세요','Special 1 · Premier 2 COMO · short months use the last day · confirm credits in COSMO','Special 1・Premier 2 COMO　存在しない日は月末に集計　実際の配布はCOSMOで確認してください')}</small>
 {error&&<p role="alert">{storageWarning()}</p>}
 </div>
}
