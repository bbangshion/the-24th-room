import {useState,useEffect,useMemo} from 'react'
import {useLiveArchive} from '../live/useLiveArchive'
import {useArchivePulse} from '../live/useArchivePulse'
import {useObjektMinute} from '../live/useObjektMinute'
import {useFeed} from '../../data/DataSyncService'
import {isOfficialMusicVideo,featuredMusicVideos} from '../../data/pulseSources'
import {VideoModal} from '../../components/Cards'
import {kstTimestamp} from '../../app/dates'
import {href} from '../../app/routes'
import {memberNames,recordText} from '../../i18n/records'
import {L,MemberSelect,link,num,useJson,empty,read,write} from './common'
import type {MemberId,Video} from '../../data/model'
type Entry={id:string;title:string;at:string;views:number}
function combine(all:Entry[]){
 const seen=new Map<string,Entry>()
 for(const e of all){
  if(!/^[\w-]{11}$/.test(e?.id)||!Number.isSafeInteger(e.views)||e.views<0||typeof e.title!=='string'||!(Date.parse(e.at)>Date.now()-29*86400000)||Date.parse(e.at)>Date.now()+120000)continue
  if(isOfficialMusicVideo(e.title.normalize('NFC'))||featuredMusicVideos.some(v=>v.id===e.id))
    seen.set(e.id+e.at,e)
 }
 return Array.from(seen.values()).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-16000)
}
function Graph({points}:{points:Entry[]}){
 const [pick,set]=useState<number>()
 const values=points.map(v=>v.views)
 const high=Math.max(...values),low=Math.min(...values)
 const start=Date.parse(points[0].at),end=Date.parse(points.at(-1)!.at)
 const row=points[pick??points.length-1]??points.at(-1)!
 const xy=(e:Entry)=>[12+566*(Date.parse(e.at)-start)/Math.max(1,end-start),155-(high===low?65:(e.views-low)*130/(high-low))]
 const [x,y]=xy(row)
 return <article className="osPanel">
  <div className="osTiny">YouTube · {kstTimestamp(row.at)}</div>
  <h2>{recordText(row.title)}</h2><strong className="osBig">{num(row.views)}</strong>
  {points.length>1?<><svg viewBox="0 0 590 180" className="osPlot" role="img" aria-label={L('시간별 조회수','View history','再生数の推移')}>
    {[25,90,155].map(h=><path key={h} d={'M12 '+h+'H578'} stroke="currentColor" opacity=".16"/>)}
    <polyline points={points.map(e=>xy(e).join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="3"/>
    <circle cx={x} cy={y} r="7" fill="currentColor"/>
    </svg>
    <input type="range" min={0} max={points.length-1} value={pick??points.length-1} onChange={e=>set(+e.target.value)} aria-label={L('관측 시각','Reading','観測時刻')}/>
    <div className="osBetween"><small>{kstTimestamp(points[0].at)}</small><small>{kstTimestamp(points.at(-1)!.at)}</small></div></>:
   <p>{L('다음 관측부터 추이를 표시해요','A second reading will start the graph.','次の観測から推移を表示します')}</p>}
 </article>
}
export default function Signals({chain}:{chain:boolean}){
 const {value}=useLiveArchive('home')
 const feed=value?.kind==='home'?value:null
 return chain?<Chain base={feed?.pulseBase}/>:<Charts base={feed?.pulseBase} recorded={feed?.observations?.videos}/>
}
function Charts({base,recorded}:{base?:string;recorded?:import('../../data/archiveLive').Observations['videos']}){
 const fast=useArchivePulse(base)?.videos
 const disk=useJson<Entry[]>('data/os/mv.json',[])
 const [selected,choose]=useState('')
 const [playing,play]=useState<Video>()
 const history=useMemo(()=>{
  const observations=[fast,recorded].flatMap(s=>s?s.value.map(x=>({...x,at:s.at})):[])
  const local=read<Entry[]>('views',[])
  return combine([...(Array.isArray(disk)?disk:[]),...(Array.isArray(local)?local:[]),...observations])
 },[disk,fast,recorded])
 useEffect(()=>{if(history.length)write('views',history.slice(-600))},[history])
 const latest=Array.from(new Map(history.map(x=>[x.id,x])).values()).sort((a,b)=>b.views-a.views)
 const [index,advance]=useState(0)
 const [auto,rotate]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
 useEffect(()=>{
  if(!auto||latest.length<2)return
  const timer=setInterval(()=>{if(!document.hidden)advance(n=>(n+1)%latest.length)},6000)
  return ()=>clearInterval(timer)
 },[auto,latest.length])
 const ticker=latest[index%latest.length]
 const recent=history.filter(e=>e.id===ticker?.id)
 const prev=recent.at(-2)
 const counts=new Map<string,number>()
 for(const x of history)counts.set(x.id,(counts.get(x.id)??0)+1)
 const picked=latest.find(x=>x.id===selected)??latest.find(x=>counts.get(x.id)!>1)??latest[0]
 const films=useFeed('videos').value.items
 return <>
 {ticker&&<div className="osTicker"><button onClick={()=>choose(ticker.id)}><b>MV · {index%latest.length+1}</b><span>{recordText(ticker.title)}</span><strong>{num(ticker.views)}</strong>
 {prev&&<small title={kstTimestamp(prev.at)+' → '+kstTimestamp(ticker.at)}>{ticker.views>=prev.views?'+':''}{num(ticker.views-prev.views)}</small>}</button>
 <button className="osBtn" aria-pressed={auto} aria-label={L('자동 순환','Auto cycle','自動切替')} onClick={()=>rotate(!auto)}>{auto?'Ⅱ':'▶'}</button></div>}
 <p className="osHint">{L('조회수가 확인된 공식 MV만 누적 조회수순으로 표시해요. 관측 시각은 곡마다 다를 수 있어요','Official MVs ranked by last observed view count. Reading times may differ.','確認済みの公式MVを累計再生数順に表示。観測時刻は曲ごとに異なります')}</p>
 {picked?<div className="osDuo"><div className="osList">
  {latest.map((e,i)=><button className="osLine" key={e.id} aria-pressed={picked===e} onClick={()=>choose(e.id)}><b>{i+1}</b><span>{recordText(e.title)}<small>{kstTimestamp(e.at)}</small></span><strong>{num(e.views)}</strong></button>)}
 </div><div><Graph key={picked.id} points={history.filter(e=>e.id===picked.id)}/>
 <button className="osBtn" onClick={()=>play(films.find(x=>x.id===picked.id)??{id:picked.id,title:picked.title,members:[],kind:'official',official:true})}>▶ YouTube</button></div></div>:
 <p>{L('확인된 조회수 없음','No available measurements','確認できる再生数がありません')}</p>}
 {playing&&<VideoModal video={playing} onClose={()=>play(undefined)}/>}</>
}
function Chain({base}:{base?:string}){
 const data=useObjektMinute(base)
 const value=data?.value
 const [id,select]=useState<MemberId|''>('')
 const [metric,pick]=useState('any')
 const cards=useFeed('archive').value.objekts
 const map=useMemo(()=>new Map(cards.map(x=>[x.id,x])),[cards])
 const rows=[...new Map([...(value?.recent??[]),...(value?.minute?.events??[])].map(x=>[x.id,x])).values()].sort((a,b)=>b.at.localeCompare(a.at))
 const list=rows.map(e=>({e,ids:e.detail?.members??map.get(e.editionId)?.members??[]}))
   .filter(({e,ids})=>(metric==='any'||e.metric===metric)&&(!id||ids.some(x=>x===id)))
 const metricNames={minted:L('민팅','Mint','発行'),sent:L('전송','Transfer','転送'),spun:L('스핀','Spin','スピン')}
 const rank=new Map<string,number>()
 for(const {e,ids} of list)for(const person of ids)rank.set(person,(rank.get(person)??0)+e.units)
 const stale=data?.failed||value?.retrying||(value&&Date.now()-Date.parse(value.through)>150000)
 return <>
  <div className="osActions"><MemberSelect id={id} onChange={select} all/><select value={metric} onChange={e=>pick(e.target.value)} aria-label={L('유형','Type','種類')}><option value="any">{L('전체','All','すべて')}</option>{Object.entries(metricNames).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><a className="text-link" href={href('objekt','live')}>Base · {L('기간 통계','Period totals','期間別集計')} ↗</a></div>
  <p className="osHint">Base · {L('60초마다 갱신 · 최근 수신한 이벤트 표본','60 s refresh · Recent events sample','60秒更新 · 最近のイベント標本')} {value?kstTimestamp(value.through):''} {stale&&L('이전 수신값','Last known data','前回の受信値')}</p>
  {value?.minute&&<div className="osPanel"><div className="osTiny">{L('전체 1분 집계','Full minute, all members','全員の1分集計')} · {kstTimestamp(value.minute.start)}</div><div className="osActions">{(Object.keys(metricNames) as (keyof typeof metricNames)[]).map(k=><strong key={k}>{metricNames[k]} {num(value.minute!.counts[k])}</strong>)}</div></div>}
  <div className="osDuo"><article className="osPanel"><h2>{L('선택한 표본의 멤버별 수량','Units in selection by member','選択中のメンバー別枚数')}</h2>
   {[...rank].sort((a,b)=>b[1]-a[1]).map(([key,n])=><div key={key} className="osLine"><a href={link('desk',{member:key})}>{memberNames([key as MemberId])}</a><meter min={0} max={Math.max(...rank.values())} value={n}/>{num(n)}</div>)}
  </article><div>{list.map(({e})=><div key={e.id} className="osLine"><span>{metricNames[e.metric]} × {e.units}</span><a href={link('ar',{card:e.editionId})}>{recordText(e.label)}<small>{kstTimestamp(e.at)}</small></a>
  {e.detail?.tokenId&&<a rel="noreferrer" target="_blank" href={'https://basescan.org/nft/0xfff1b07ea8439d571c35dd36e942c66e3f63f56c/'+e.detail.tokenId}>BaseScan ↗</a>}</div>)}
  {!list.length&&<p>{value?empty():L('수신 대기 중 · 집계되지 않은 값은 표시하지 않아요','Awaiting verified events','確認済みのイベントを待機中')}</p>}</div></div>
 </>
}
