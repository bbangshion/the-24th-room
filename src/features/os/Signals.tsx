import {useState,useEffect,useMemo} from 'react'
import {useLiveArchive} from '../live/useLiveArchive'
import {archiveMVIds} from '../../data/pulseSources'
import {recheckPulse,useArchivePulse} from '../live/useArchivePulse'
import {useObjektMinute} from '../live/useObjektMinute'
import {useFeed} from '../../data/DataSyncService'
import {VideoModal} from '../../components/Cards'
import {kstTimestamp} from '../../app/dates'
import {href} from '../../app/routes'
import {memberNames,recordText} from '../../i18n/records'
import {L,MemberSelect,link,num,empty} from './common'
import type {MemberId,Video} from '../../data/model'
import {Tape} from './Live'
import {useMusic,useMinute} from '../pulse15/feed'
import {Broadcasts,PacePanel} from '../pulse15/renders'
import {recentMV,trend2041,type Entry} from '../pulse15/metrics'
function Graph({points:all}:{points:Entry[]}){
 const [days,setDays]=useState(29)
 const [pick,set]=useState<string>()
 const {points,path,xy,corrections,gaps}=useMemo(()=>{
  const end=Date.parse(all.at(-1)!.at)
  const points=all.filter(e=>Date.parse(e.at)>=end-days*86400000)
  const values=points.map(v=>v.views)
  const high=Math.max(...values),low=Math.min(...values)
  const start=Date.parse(points[0].at)
  const xy=(e:Entry)=>[12+566*(Date.parse(e.at)-start)/Math.max(1,end-start),155-(high===low?65:(e.views-low)*130/(high-low))]
  const {runs,corrections,gaps}=trend2041(points)
  // A separate move for every observed run. Isolated samples stay visible
  // without drawing any slope across missing time or a downward revision.
  const path=runs.map(run=>run.length===1?'M'+xy(run[0]).join(' ')+'v-4':
    'M'+run.map(e=>xy(e).join(' ')).join('L')).join('')
  return {points,path,xy,corrections,gaps}
 },[all,days])
 const diff=points.at(-1)!.views-points[0].views
 const position=pick?points.findIndex(p=>p.at===pick):-1
 const row=points[position]??points.at(-1)!
 const [x,y]=xy(row)
 const correction=corrections.find(c=>c.after.at===row.at)??corrections.at(-1)
 const gap=gaps.find(c=>c.after.at===row.at)??gaps.at(-1)
 return <article className="osPanel">
  <div className="osTiny">YouTube {kstTimestamp(row.at)}</div>
  <h2>{recordText(row.title)}</h2><strong className="osBig">{num(row.views)}</strong>
  <div className="osActions timeWindow">{[1,7,29].map(n=><button className="osBtn" key={n} aria-pressed={days===n} onClick={()=>{setDays(n);set(undefined)}}>{n===1?'24h':n+L('일','d','日')}</button>)}</div>
  <p className="osHint">{L('마지막 관측 기준','Ending at latest reading','最終観測基準')} {L('관측 횟수','Readings','観測回数')} {num(points.length)}</p>
  {points.length>1?<><div className="osBetween"><span>{L('첫 관측 대비 마지막 관측','Change from first to last','初回からの増減')}</span><strong>{diff>0?'+':''}{num(diff)}</strong></div><svg viewBox="0 0 590 180" className="osPlot" role="img" aria-label={L('시간별 조회수','View history','再生数の推移')}>
    {[25,90,155].map(h=><path key={h} d={'M12 '+h+'H578'} stroke="currentColor" opacity=".16"/>)}
    <path data-trend="observed" data-gaps={gaps.length} data-revisions={corrections.length} d={path} fill="none" stroke="currentColor" strokeWidth="3"/>
    <rect x={x-3} y={y-7} width="6" height="14" fill="currentColor"/>
    </svg>
    <input type="range" min={0} max={points.length-1} aria-valuetext={kstTimestamp(row.at)+' '+num(row.views)} value={position===-1?points.length-1:position} onChange={e=>{const i=Number(e.target.value);set(i===points.length-1?undefined:points[i]?.at)}} aria-label={L('관측 시각','Reading','観測時刻')}/>
    <div className="osBetween"><small>{kstTimestamp(points[0].at)}</small><small>{kstTimestamp(points.at(-1)!.at)}</small></div>
    {gap&&<p className="osHint" data-trend="gap">
      {L('관측 간격이 긴 구간','Long intervals','観測間隔の長い区間')} {num(gaps.length)}
      <br/>{kstTimestamp(gap.before.at)}　/　{kstTimestamp(gap.after.at)}
      <br/>{L('실측 간격이 7분 30초를 넘으면 선을 연결하지 않아요','Lines stop where readings are more than 7 min 30 s apart','観測間隔が7分30秒を超えると線をつなぎません')}
    </p>}
    {correction&&<p className="osHint" data-trend="correction">
      <strong>{L('조회수 하향 정정','Downward revisions','再生数の下方修正')} {num(corrections.length)}</strong>
      <br/>{L('이전','Before','変更前')}　{num(correction.before.views)}　{kstTimestamp(correction.before.at)}
      <br/>{L('정정','Revised','変更後')}　{num(correction.after.views)}　{kstTimestamp(correction.after.at)}
    </p>}
    </>:
   <p>{L('이 기간의 관측값이 한 건이에요','Only one reading in this window','この期間の観測は1回です')}</p>}
 </article>
}
export default function Signals({chain}:{chain:boolean}){
 const {value}=useLiveArchive('home')
 const feed=value?.kind==='home'?value:null
 return chain?<Chain base={feed?.pulseBase}/>:<Charts base={feed?.pulseBase} recorded={feed?.observations?.videos}/>
}
function Charts({base,recorded}:{base?:string;recorded?:import('../../data/archiveLive').Observations['videos']}){
 const fast=useArchivePulse(base)?.videos
 const {music,latest,speeds,groups}=useMusic(fast,recorded)
 const [query,search]=useState('')
 const now=useMinute()
 const [locked,setLocked]=useState(false)
 useEffect(()=>{if(locked){const id=setTimeout(()=>setLocked(false),8000);return ()=>clearTimeout(id)}},[locked])
 const expected=new Set([...archiveMVIds,...latest.map(x=>x.id)]).size
 const hot=latest.filter(x=>recentMV(x.at,now)).length
 const delayed=latest.length-hot
 const missing=expected-latest.length
 const [selected,choose]=useState(()=>new URLSearchParams(location.hash.split('?')[1]).get('mv')||'')
 const [playing,play]=useState<Video>()
 const [index,advance]=useState(0)
 const [auto,rotate]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
 useEffect(()=>{
  if(!auto||latest.length<2)return
  const timer=setInterval(()=>{if(!document.hidden)advance(n=>(n+1)%latest.length)},6000)
  return ()=>clearInterval(timer)
 },[auto,latest.length])
 const ticker=latest[index%latest.length]
 const prev=groups.get(ticker?.id)?.at(-2)
 const terms=query.normalize('NFKC').trim().toLowerCase().split(/\s+/)
 const visible=latest.filter(e=>terms.every(t=>(e.title+' '+recordText(e.title)).normalize('NFKC').toLowerCase().includes(t)))
 const picked=visible.find(x=>x.id===selected)??visible.find(x=>recentMV(x.at,now))??visible[0]
 const films=useFeed('videos').value.items
 return <>
 <section className="mvHealth188" aria-label={L('뮤비 조회수 갱신 상태','MV update status','MV更新状況')}>
   <div>
    <span className="v15Kicker">YouTube　/　MV</span>
    <strong>{L('최근 2분 내 실측','Verified in the last 2 min','直近2分の実測')}　{hot} / {expected}</strong>
    <small>{delayed>0&&L('갱신 지연 ','Delayed ','更新遅延 ')+delayed+'　'}{missing>0&&L('집계 대기 ','Pending ','確認中 ')+missing+'　'}
      {L('조회수는 YouTube 집계에 따라 달라져요','Counts follow YouTube updates','再生数はYouTubeの集計に基づきます')}</small>
   </div>
   {base&&<button type="button" className="osBtn" disabled={locked} onClick={()=>{setLocked(true);recheckPulse(base)}}>{L('다시 확인','Refresh','再確認')}</button>}
 </section>
 {picked&&<PacePanel stats={speeds.get(picked.id)!}/>}
 <Broadcasts music={music}/>
 {ticker&&<div className="osTicker"><button onClick={()=>{search('');choose(ticker.id)}}><b>MV {index%latest.length+1}</b><span>{recordText(ticker.title)}</span><strong>{num(ticker.views)}</strong>
 {prev&&<small title={kstTimestamp(prev.at)+' – '+kstTimestamp(ticker.at)}>{ticker.views>=prev.views?'+':''}{num(ticker.views-prev.views)}</small>}</button>
 <button className="osBtn" aria-pressed={auto} aria-label={L('자동 순환','Auto cycle','自動切替')} onClick={()=>rotate(!auto)}>{auto?'Ⅱ':'▶'}</button></div>}
 <p className="osHint">{L('조회수가 확인된 공식 MV만 누적 조회수순으로 표시해요 관측 시각은 곡마다 다를 수 있어요','Official MVs ranked by last observed view count Reading times may differ','確認済みの公式MVを累計再生数順に表示。観測時刻は曲ごとに異なります')}</p>
 {!!latest.length&&<div className="osBetween chartSearch"><input type="search" aria-label={L('뮤비 검색','Search MVs','MV検索')} placeholder={L('곡명으로 검색','Find a song','曲名で検索')} value={query} onChange={e=>search(e.target.value)}/><small role="status">{visible.length} / {latest.length}</small></div>}
 {picked?<div className="osDuo chartGrid"><div className="osList">
  {visible.map(e=><button className="osLine" key={e.id} aria-pressed={picked===e} onClick={()=>choose(e.id)}><b>{latest.indexOf(e)+1}</b><span>{recordText(e.title)}<small>{kstTimestamp(e.at)}{!recentMV(e.at,now)&&'　'+L('지연','Delayed','遅延')}</small></span><strong>{num(e.views)}</strong></button>)}
 </div><div><Graph key={picked.id} points={groups.get(picked.id)!}/>
 <button className="osBtn" onClick={()=>play(films.find(x=>x.id===picked.id)??{id:picked.id,title:picked.title,members:[],kind:'official',official:true})}>▶ YouTube</button><a className="osBtn" href={"#/home/haus/lounge?panel=tv&ch=1&video="+picked.id}>Haus TV로 보기</a></div></div>:
 <p>{latest.length?empty():L('확인된 조회수 없음','No available measurements','確認できる再生数がありません')}</p>}
 {playing&&<VideoModal video={playing} onClose={()=>play(undefined)}/>}</>
}
function Chain({base}:{base?:string}){
 const [now,tick]=useState(Date.now)
 const [attempt,retry]=useState(0)
 const [until,cool]=useState(0)
 useEffect(()=>{const id=setInterval(()=>tick(Date.now()),5000);return ()=>clearInterval(id)},[])
 const data=useObjektMinute(base,attempt)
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
 const age=value?Math.max(0,now-Date.parse(value.through)):0
 const stale=data?.failed||value?.retrying||age>150000
 const status=!base?L('연결 설정 대기','Awaiting setup','接続設定待ち'):data?.failed?L('새 데이터 수신 실패','Refresh failed','更新失敗'):value?.retrying?L('수집 재시도 중','Retrying','再試行中'):!value?L('확인 중','Checking','確認中'):stale?L('갱신 지연','Delayed','更新遅延'):L('최근 수신','Recent data','受信済み')
 return <>
  <div className="osActions"><MemberSelect id={id} onChange={select} all/><select value={metric} onChange={e=>pick(e.target.value)} aria-label={L('유형','Type','種類')}><option value="any">{L('전체','All','すべて')}</option>{Object.entries(metricNames).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><a className="text-link" href={href('objekt','live')}>Base {L('기간 통계','Period totals','期間別集計')}</a></div>
  <Tape/><div className="osBetween chainStatus">
   <span role="status"><strong>{status}</strong>{value&&' '+Math.floor(age/60000)+L('분 전',' min ago','分前')}</span>
   {base&&<button className="osBtn" disabled={until>now} onClick={()=>{cool(Date.now()+10000);retry(n=>n+1)}}>{L('다시 확인','Refresh','再確認')}</button>}
  </div>
  <p className="osHint">Base {L('60초마다 갱신 최근 수신한 이벤트 표본','60 s refresh Recent events sample','60秒更新 最近のイベント標本')} {value?kstTimestamp(value.through):''} {value&&stale&&L('이전 수신값','Last known data','前回の受信値')}</p>
  {value?.minute&&<div className="osPanel"><div className="osTiny">{L('전체 1분 집계','Full minute, all members','全員の1分集計')} {kstTimestamp(value.minute.start)}</div><div className="osActions">{(Object.keys(metricNames) as (keyof typeof metricNames)[]).map(k=><strong key={k}>{metricNames[k]} {num(value.minute!.counts[k])}</strong>)}</div></div>}
  <div className="osDuo"><article className="osPanel"><h2>{L('선택한 표본의 멤버별 수량','Units in selection by member','選択中のメンバー別枚数')}</h2>
   {!rank.size&&<p>{L('선택한 조건에서 멤버가 확인된 표본이 없어요','No identified members in this sample','この条件ではメンバーが特定された記録がありません')}</p>}
   {[...rank].sort((a,b)=>b[1]-a[1]).map(([key,n])=><div key={key} className="osLine"><a href={link('desk',{member:key})}>{memberNames([key as MemberId])}</a><meter min={0} max={Math.max(...rank.values())} value={n}/>{num(n)}</div>)}
  </article><div>{list.map(({e})=><div key={e.id} className="osLine"><span>{metricNames[e.metric]} × {e.units}</span><a href={link('ar',{card:e.editionId})}>{recordText(e.label)}<small>{kstTimestamp(e.at)}</small></a>
  {e.detail?.tokenId&&<a rel="noreferrer" target="_blank" href={'https://basescan.org/nft/0xfff1b07ea8439d571c35dd36e942c66e3f63f56c/'+e.detail.tokenId}>BaseScan</a>}</div>)}
  {!list.length&&<p>{value?empty():L('수신 대기 중 집계되지 않은 값은 표시하지 않아요','Awaiting verified events','確認済みのイベントを待機中')}</p>}</div></div>
 </>
}
