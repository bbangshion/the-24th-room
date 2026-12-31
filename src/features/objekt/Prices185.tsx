import {useEffect,useMemo,useState} from 'react'
import {Source183} from '../../components/Sources183'
import {LazyImage} from '../../components/ui'
import {kstTimestamp} from '../../app/dates'
import {recordText} from '../../i18n/records'
import type {Objekt} from '../../data/model'
import {L,num,useLocal,storageWarning} from '../os/common'
import {origin185} from './origin185'
import {market185,windows185,type Window185,type Tick185} from './prices185'
import './desk185.css'

const usd=(n:number|null)=>n===null?'—':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:4}).format(n)
type Price=Awaited<ReturnType<typeof market185>>
const floorLabel=()=>L('최저가','Lowest','最安値')
const medianLabel=()=>L('중앙값','Median','中央値')
function History({points}:{points:Tick185[]}){
 const [i,focus]=useState(points.length-1)
 const p=points[i]??points[points.length-1]
 const values=points.flatMap(x=>[x.floorUsd,x.medianUsd])
 const min=Math.min(...values),max=Math.max(...values)
 const start=Date.parse(points[0].date),end=Date.parse(points.at(-1)!.date)
 const x=(v:Tick185)=>end===start?160:6+(Date.parse(v.date)-start)/(end-start)*308
 const y=(v:number)=>min===max?50:91-(v-min)/(max-min)*80
 return <div className="curve185">
   <svg viewBox="0 0 320 102" aria-hidden="true">
    {[11,51,91].map(y=><path key={y} d={'M6 '+y+' H314'} fill="none" stroke="var(--line)"/>)}
    {(['medianUsd','floorUsd'] as const).map(k=><g key={k} fill={k==='floorUsd'?'var(--accent)':'var(--muted)'} stroke={k==='floorUsd'?'var(--accent)':'var(--muted)'}>
     {points.map((v,j)=><g key={v.date}>
       {j>0&&Date.parse(v.date)-Date.parse(points[j-1].date)===86400000&&<line x1={x(points[j-1])} y1={y(points[j-1][k])} x2={x(v)} y2={y(v[k])} strokeWidth="1.5"/>}
       <circle cx={x(v)} cy={y(v[k])} r={v===p?3:1}/>
     </g>)}
    </g>)}
    <path d={'M'+x(p)+' 3V99'} stroke="var(--ink)" strokeDasharray="3 4" opacity=".52"/>
   </svg>
   <div className="timeline185"><span>{points[0].date}</span><span>{points.at(-1)!.date}</span></div>
   {points.length>1&&<input aria-label={L('가격 기록 날짜','Date on chart','記録日')} type="range" min={0} max={points.length-1} value={i} aria-valuetext={p.date} onChange={e=>focus(Number(e.target.value))}/>}
   <div className="legend185"><time>{p.date}</time><b>{floorLabel()} {usd(p.floorUsd)}</b><span>{medianLabel()} {usd(p.medianUsd)}</span></div>
   <details><summary>{L('날짜별 등록가','Daily listings','日別の価格')}</summary>
    <div className="quoteTable185"><table><thead><tr><th>{L('날짜','Date','日付')}</th><th>{floorLabel()}</th><th>{medianLabel()}</th><th>{L('등록','Listings','出品')}</th></tr></thead>
     <tbody>{[...points].reverse().map(row=><tr key={row.date}><td>{row.date}</td><td>{usd(row.floorUsd)}</td><td>{usd(row.medianUsd)}</td><td>{num(row.listingCount)}</td></tr>)}</tbody>
    </table></div></details>
 </div>
}

export default function Prices185({items,fixed}:{items:Objekt[];fixed?:Objekt}){
 const [query,search]=useState(''),[choice,pick]=useState(fixed)
 const [range,period]=useState<Window185>('30d'),[value,set]=useState<Price>(),[error,fail]=useState(''),[attempt,retry]=useState(0)
 const [raw,save,unsaved]=useLocal<unknown>('quotes.185',[])
 const cat=useMemo(()=>new Map(items.map(c=>[c.id,c])),[items])
 const watching=Array.isArray(raw)?[...new Set(raw.filter((id):id is string=>typeof id==='string'&&/^[a-z0-9-]{1,144}$/.test(id)))].slice(0,12):[]
 const members=watching.flatMap(k=>{const c=cat.get(k);return c?[c]:[]})
 const matches=useMemo(()=>{
  if(!query.trim())return []
  const words=query.trim().toLowerCase().split(/\s+/)
  const results:Objekt[]=[]
  for(const c of items){
   const label=(c.title+' '+recordText(c.title)+' '+c.members.join(' ')+' '+c.id).toLowerCase()
   if(words.every(w=>label.includes(w)))results.push(c)
   if(results.length===6)break
  }
  return results
 },[items,query])
 useEffect(()=>{
  set(undefined);fail('')
  if(!choice)return
  const ctl=new AbortController(),end=setTimeout(()=>ctl.abort(),28000)
  let alive=true
  origin185(ctl.signal).then(b=>market185(b,choice.id,range,ctl.signal)).then(v=>{if(alive)set(v)})
   .catch(e=>{if(alive)fail(e instanceof Error?e.message:'market')}).finally(()=>clearTimeout(end))
  return ()=>{alive=false;clearTimeout(end);ctl.abort()}
 },[choice,range,attempt])
 const choose=(c:Objekt)=>{search('');pick(c)}
 return <section className="desk185 prices185">
  <Source183 group="Objekt" label="Objekt Tracker" url="https://objekt.top/"/>
  {!fixed&&<>
   <label>{L('판매 등록가 찾기','Asking prices','出品価格を検索')}
    <input type="search" value={query} onChange={e=>search(e.target.value)} placeholder={L('멤버, 시즌, 카드 번호','Member, season, card number','メンバー、シーズン、番号')}/>
   </label>
   {query.trim()?<div className="choices185">{matches.map(c=><button key={c.id} onClick={()=>choose(c)}>
    <LazyImage as="span" src={c.image} backup={c.original} alt=""/>{recordText(c.title)}</button>)}
    {!matches.length&&<p>{L('검색 결과가 없어요','No matches','一致するカードがありません')}</p>}</div>:!!members.length&&
    <div className="pills185">{members.map(c=><button key={c.id} aria-pressed={choice?.id===c.id} onClick={()=>choose(c)}>{recordText(c.title)}</button>)}</div>}
  </>}
  {choice&&<>
   <div className="quoteName185"><strong>{recordText(choice.title)}</strong>
    <button type="button" aria-pressed={watching.includes(choice.id)} disabled={!watching.includes(choice.id)&&watching.length>=12} onClick={()=>{
     save(watching.includes(choice.id)?watching.filter(k=>k!==choice.id):[choice.id,...watching])
    }}>{watching.includes(choice.id)?L('관심 해제','Unwatch','登録解除'):L('관심 등록','Watch','登録')}</button></div>
    {watching.length>=12&&<p>{L('관심 카드는 12종까지 저장할 수 있어요','Watch up to 12 cards','登録は12種までです')}</p>}
    {unsaved&&<p role="alert">{storageWarning()}</p>}
    <div className="segments185">{windows185.map(d=><button type="button" key={d} aria-pressed={d===range} onClick={()=>period(d)}>{parseInt(d)}{L('일',' days','日')}</button>)}</div>
    {error?<p role="status">{error==='slow'?L('잠시 후 다시 확인해 주세요','Please wait before retrying','少し待ってからお試しください'):L('등록가를 불러오지 못했어요','Price data unavailable','出品価格を取得できません')} <button onClick={()=>retry(attempt+1)}>{L('다시 조회','Retry','再試行')}</button></p>:
    !value?<p role="status">{L('등록가를 확인하고 있어요','Loading prices','出品価格を確認中')}</p>:<>
     <div className="figures185">{[[floorLabel(),usd(value.floor)],[medianLabel(),usd(value.median)],[L('판매 등록','Listings','出品'),num(value.total)]].map(([title,n])=><div key={title}><small>{title}</small><strong>{n}</strong></div>)}</div>
     <p>{kstTimestamp(value.at)}　{L('판매자','Sellers','出品者')} {num(value.sellers)}</p>
     {!value.total&&<p>{L('현재 판매 등록이 없어요','No current listings','現在の出品はありません')}</p>}
     {!!value.total&&value.floor===null&&<p>{L('등록된 금액이 없어요','No priced listings','価格の提示はありません')}</p>}
     {value.points.length?<History points={value.points} key={choice.id+range+value.at}/>:<p>{L('이 기간에 기록된 가격이 없어요','No recorded prices for this period','期間内の価格記録がありません')}</p>}
    </>}
  </>}
  <small>{L('판매자가 올린 달러 기준 가격으로 실제 거래 금액과 다를 수 있어요','Asking prices in USD. Sale prices may differ.','米ドル換算の出品価格です。実際の取引額とは異なる場合があります')}</small>
 </section>
}
