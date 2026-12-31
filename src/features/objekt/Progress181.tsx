import {useMemo,useState} from 'react'
import type {Objekt,MemberId} from '../../data/model'
import {useWav} from '../../app/wavState'
import {nameFor} from '../../i18n/records'
import {L,num} from '../os/common'
import {progress181,type Axis181} from './totals181'
import '../trade/ledger181.css'

export default function Progress181({items,apply,partial}:{items:Objekt[];partial:boolean;apply:(axis:Axis181,key:string,stock:string)=>void}){
 const wav=useWav(),[axis,setAxis]=useState<Axis181>('member'),[view,set]=useState('missing')
 const {all,rows}=useMemo(()=>progress181(items,wav,axis),[items,wav.owned,wav.copies,wav.wish,axis])
 return <div className="ledger181">
 <dl className="fig181">
  {[[L('소장 종류','Editions','所蔵種類'),all.owned],[L('소장 수량','Copies','所蔵枚数'),all.copies],[L('여분','Spare copies','余分'),all.over],[L('미소장 위시','Missing wishes','未所蔵の希望'),all.wish]].map(([t,n])=><div key={t}><dt>{t}</dt><dd>{num(Number(n))}</dd></div>)}
 </dl>
 <div className="tools181">
  <select aria-label={L('수집률 분류','Progress by','収集率の分類')} value={axis} onChange={e=>setAxis(e.target.value as Axis181)}>
   <option value="member">{L('멤버별','By member','メンバー別')}</option><option value="season">{L('시즌별','By season','シーズン別')}</option><option value="klass">{L('클래스별','By class','クラス別')}</option>
  </select>
  <select aria-label={L('도감으로 열기','Open in catalogue','図鑑で見る')} value={view} onChange={e=>set(e.target.value)}>
   <option value="missing">{L('미소장 보기','Missing','未所持')}</option><option value="extra">{L('중복 보기','Duplicates','重複')}</option>
   <option value="want">{L('미소장 위시 보기','Missing wishes','未所持の希望')}</option><option value="all">{L('전체 보기','View all','全て')}</option>
  </select>
 </div>
 <p>{partial?L('일부 도감만 불러온 상태예요','Partial catalogue','一部のデータのみ'):L('도감 전체 기준 · 유닛 카드는 해당 멤버마다 한 번씩 포함','Full catalogue · group cards count for each member','図鑑全体基準 · ユニットは各メンバーに含めます')}</p>
 <div className="rows181">{rows.map(g=>{
  const target=view==='want'?g.wish:view==='extra'?g.over:view==='missing'?g.total-g.owned:g.total
  return <button key={g.label} disabled={!target} onClick={()=>apply(axis,g.label,view)}>
   <strong>{g.label} {axis==='member'&&nameFor(g.label as MemberId)}</strong>
   <span>{num(g.owned)} / {num(g.total)}　{(100*g.owned/g.total).toFixed(1)}%</span>
   <progress max={g.total} value={g.owned}/><small>{L('여분','Extras','余分')} {num(g.over)}　WISH {num(g.wish)} {target?'↗':''}</small>
  </button>
 })}</div>
 <div className="tools181"><a href="#/objekt/owned" className="text-link">{L('내 소장 · COMO 달력','Collection · COMO calendar','所蔵 · COMOカレンダー')} ↗</a>
 <a href="#/my/trade" className="text-link">{L('교환표와 전송 내역','Trade sheet & transfers','交換表と転送履歴')} ↗</a></div>
 </div>
}
