import {Source183} from '../../components/Sources183'
import {useState,useEffect,useMemo} from 'react'
import {href} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
import type {GravityRecord,GravityPoll} from '../../data/competitions'
import {pulseJson} from '../../data/pulseSources'
import {kstTimestamp} from '../../app/dates'
import {recordText} from '../../i18n/records'
import {L,num} from '../os/common'
import {labels181,isSnapshot181,newer181,rank181,record181,round181,same181,slotMs,type Reading181,type Snapshot181,type Window181} from './tally181'
import {poll181} from './chain181'
import {gravityAddress} from '../live/base181'
import {Compare182,useDirect182} from './Compare182'
import type {BaseReading,Direct182} from './direct182'
import './gravity181.css'
import {News203} from './News203'
import {trend2041,total2041} from './live2041'

type Option={row?:GravityRecord;poll:GravityPoll;k:Window181;direct?:Direct182}
type Display={tick?:Reading181;last?:Reading181;seed?:Snapshot181;busy?:boolean;failed?:boolean;offline?:boolean}
const format=(n?:number)=>n==null?'—':num(n)
const timing=(at:number)=>kstTimestamp(new Date(at).toISOString())!.slice(5)
const minute=60000,day=86400000
const cache=new Map<number,Display>()
function useReading({poll,k,direct}:Option){
 // Direct reads and legacy seeds never contribute to the same running total.
 const key=direct?-k.id:k.id
 const initial=()=>{
  const old=cache.get(key)
  const r=direct?.reading
  if(r&&(!old?.tick||!same181(old.tick,k)||r.at>=old.tick.at&&newer181(r,old.tick))){
   const names=r.results&&labels181(r.results.map(x=>x.name),poll.choices)
   const tick={...r,results:r.results?.map((x,i)=>({...x,name:names![i]}))}
   return {tick,last:tick}
  }
  return old?.tick&&same181(old.tick,k)?old:{}
 }
 const [state,show]=useState<Display>(initial)
 const [attempt,reload]=useState(0)
 useEffect(()=>{
  let active=true,loading:AbortController|undefined,timer=0,failures=0,sourceAt=0
  let data:Display=initial()
  const update=(patch:Display)=>{
   if(!active)return
   data={...data,...patch}
   if(cache.size>12)cache.delete(cache.keys().next().value!)
   cache.set(key,data);show(data)
  }
  const schedule=(ms:number)=>{clearTimeout(timer);timer=window.setTimeout(()=>void check(),ms)}
  async function check(){
   if(!active||loading||document.hidden||navigator.onLine===false)return
   if(Date.now()<k.start){schedule(Math.min(minute,k.start-Date.now()+300));return}
   if(!attempt&&data.tick?.complete&&data.tick.bars){update({offline:false,busy:false});return}
   const ctl=loading=new AbortController(),guard=window.setTimeout(()=>ctl.abort(),28000)
   const ok=()=>active&&ctl===loading&&!ctl.signal.aborted
   update({busy:true,offline:false})
   try{
    if(!direct&&(!sourceAt||data.failed||Date.now()-sourceAt>2*minute)){
     sourceAt=Date.now()
     try{
      const payload=await pulseJson(await fetch(asset('data/gravity-live.json'),{signal:ctl.signal,credentials:'omit',cache:'no-cache'}),620000)
      const seed=record181(payload)&&payload.schema===1&&Array.isArray(payload.items)?payload.items.find(s=>isSnapshot181(s,k,Date.now())):undefined
      if(ok()&&seed&&(!data.seed||seed.at>=data.seed.at&&seed.votes>=data.seed.votes&&seed.como>=data.seed.como))update({seed})
     }catch{/* Read directly if the scheduled file isn't available */}
    }
    if(!ok())throw Error()
    const tick=await poll181(k,poll.choices,ctl.signal,data.seed,data.last)
    if(!ok()||!newer181(tick,data.tick)||data.seed&&tick.at>=data.seed.at&&tick.votes<data.seed.votes)throw Error()
    failures=0
    update({tick,failed:false,...(tick.como!=null?{last:tick}:{})})
   }catch{if(active&&loading===ctl){failures++;update({failed:true})}}
   finally{
    clearTimeout(guard)
    if(active&&loading===ctl){
     loading=undefined;update({busy:false})
     if(!data.tick?.complete&&Date.now()<k.end+2*day)schedule(minute*Math.min(3,Math.max(1,failures)))
    }
   }
  }
  function wake(e?:Event){
   if(document.hidden||navigator.onLine===false||e?.type==='pagehide'){
    clearTimeout(timer);loading?.abort();loading=undefined
    update({busy:false,offline:navigator.onLine===false})
   }else {clearTimeout(timer);void check()}
  }
  wake()
  const events=['offline','online','pageshow','pagehide']
  events.forEach(name=>window.addEventListener(name,wake));document.addEventListener('visibilitychange',wake)
  return ()=>{active=false;clearTimeout(timer);loading?.abort();events.forEach(name=>window.removeEventListener(name,wake));document.removeEventListener('visibilitychange',wake)}
 },[attempt,k.id,k.start,k.end,poll,direct])
 return {state,retry:()=>reload(n=>n+1)}
}

function Trend({data}:{data:Snapshot181|Reading181}){
 const [metric,setMetric]=useState<'n'|'c'>('c')
 const [cursor,select]=useState<number>()
 const trend=trend2041(data)
 if(!trend)return <p>{L('집계 구간을 확인할 수 없어 추이 표시를 보류했어요','Trend unavailable for these intervals','集計区間の確認待ちです')}</p>
 const {origin,cut,last,rows,external}=trend
 const i=Math.min(last,cursor??last),b=rows[i],bar=rows.map(x=>x[metric])
 const max=Math.max(1,...bar),fmt=(x:number)=>timing(Math.min(cut,origin+x*slotMs)).replace(' KST','')
 const partial=cut<Math.min(data.end,origin+(i+1)*slotMs)
 const width=640/(last+1)
 return <div className="tr181">
  <div className="line181"><h4>{L('30분마다 모인 표','30-minute trend','30分ごとの推移')}</h4>
   <div className="switch181">{(['c','n'] as const).map(m=><button type="button" key={m} aria-pressed={metric===m} onClick={()=>setMetric(m)}>{m==='c'?'COMO':L('투표 건수','Votes','投票件数')}</button>)}</div>
  </div>
  <p className="basis2041"><strong>{external?L('외부 집계 시각 기준','Clock-aligned intervals','外部集計時刻基準'):L('투표 시작 기준','From poll start','投票開始基準')}</strong>　{timing(data.start)} {L('시작','opened','開始')}
   {external&&<span>　{L('첫 구간은 투표 개시 전부터 시작해요. 회차 비교에서는 제외해요','The first interval starts before opening. Excluded from poll comparisons.','最初の区間は開始前を含むため、投票の比較対象外です')}</span>}</p>
  <div className="plot181">
   <svg viewBox="0 0 640 85" preserveAspectRatio="none" aria-hidden>
    {[0,1,2,3].map(j=><path key={j} d={'M0 '+(84-j*26)+'H640'} stroke="currentColor" opacity=".14"/>)}
    {bar.slice(0,last+1).map((v,j)=>{
     const h=v===0?0:Math.max(j===i?2:1,82*v/max),size=Math.min(width*.72,68)
     return <rect key={j} x={(j+.5)*width-size/2} width={size} y={84-h} height={h} fill={i===j?'var(--ink)':'var(--accent)'} opacity={j===i?1:.72}/>
    })}
   </svg>
   <input type="range" aria-label={L('시간대 선택','Select a time interval','時間帯を選択')} aria-valuetext={fmt(i)+' '+num(b.c)+' COMO / '+num(b.n)}
    value={i} min={0} disabled={!last} max={Math.max(1,last)} onChange={e=>select(Math.min(last,Number(e.target.value)))}/>
  </div>
  {last>0&&<div className="ticks181">{bar.slice(0,last+1).map((_,j)=> <span key={j}>{j%Math.max(1,Math.ceil((last+1)/5))===0?fmt(j).slice(-5):''}</span>)}</div>}
  <div className="line181"><small>{fmt(i)} – {fmt(i+1).slice(-5)} KST{partial&&L('　집계 중','　Partial','　集計中')}</small><strong className="numbers183"><span>{num(b.c)} COMO</span><span>{num(b.n)} {L('건','votes','件')}</span></strong></div>
 </div>
}
function Panel({option,detail,now,items}:{option:Option;detail:boolean;now:number;items:Direct182[]}){
 const {row,k,poll,direct}=option,{state:s,retry}=useReading(option)
 const {tick,seed}=s,done=tick?.complete,started=now>=k.start,closed=now>=k.end
 const latest=total2041(tick,seed),ranked=tick?.results&&rank181(tick.results)
 const stale=!!(s.offline||s.failed||latest&&now-latest.at>2*minute&&!done)
 const visible=ranked?.reduce((n,r)=>n+r.amount,0)??0
 const [full,expand]=useState(false)
 const status=!started?L('예정','Upcoming','予定'):done?L('개표 완료','Fully counted','開票完了'):!closed?L('투표 중','Voting','投票中'):tick?.revealed?L('개표 중','Counting','開票中'):L('개표 대기','Awaiting results','開票待ち')
 const remaining=Math.max(0,Math.ceil(((started?k.end:k.start)-now)/minute))
 const until=remaining>=60?Math.floor(remaining/60)+'h '+(remaining%60)+'m':remaining+'m'
 // Prefer the selected total's own intervals. Keep external clock-aligned data
 // separate from poll-relative bins and from the direct-only comparison panel.
 const plot=latest?.bars?latest:tick?.bars?tick:seed??s.last
 return <div className="read181">
  <div className="line181"><span className="tag181">GRAVITY <span>{status}</span></span>
   {started&&<button className="retry181" onClick={retry} disabled={!!s.busy||!!s.offline}>{s.busy?L('확인 중','Checking','確認中'):L('다시 확인','Refresh','再確認')}</button>}
  </div>
  <h3>{detail||!row?recordText(poll.title):<a href={href('archive','gravity',{},row.id)}>{recordText(poll.title)}</a>}</h3>
  <p>{timing(started?k.end:k.start)}　{!started?L('시작까지','Opens in','開始まで'):!closed?L('마감까지','Closes in','締切まで'):L('투표 마감','Poll closed','締切')}{!closed?' '+until:''}</p>
  {started&&<>
   <dl className="totals181">
    <div><dt>{L('누적 COMO','Total COMO','累計 COMO')}</dt><dd>{format(latest?.como)}</dd></div>
    <div><dt>{L('투표 건수','Votes cast','投票件数')}</dt><dd>{format(latest?.votes)}</dd></div>
    <div><dt>{closed?L('개표 진행률','Revealed','開票率'):L('건당 COMO','COMO per vote','平均 COMO')}</dt>
    <dd>{latest?.votes?(closed?((100*latest.revealed/latest.votes).toFixed(latest.revealed===latest.votes?0:2)+'%'):latest.como!=null?(latest.como/latest.votes).toFixed(1):'—'):'—'}</dd></div>
   </dl>
   <p className="fresh181" role="status">
    {s.offline?L('오프라인','Offline','オフライン'):stale?L('갱신 지연','Delayed','更新遅延'):tick&&latest===tick?L('Base 확인','Checked on Base','Base 確認'):seed?L('저장된 집계','Saved reading','保存された集計'):s.busy?L('집계 확인 중','Checking totals','集計を確認中'):L('집계 대기','Totals pending','集計待ち')}
    {latest&&<time>{timing(latest.at)}</time>}{!done&&now<k.end+day*2&&!s.offline?<span>{L('1분마다 확인','Checks every minute','1分ごとに確認')}</span>:null}
   </p>
   {latest&&latest.como==null&&<p>{L('투표 기록을 확인하고 있어요','Verifying vote history','検証中')}　{(s.last||seed)&&L('직전 집계','Previous','前回')+' '+format((s.last||seed)?.como)+' COMO ('+timing((s.last||seed)!.at)+')'}</p>}
   {ranked&&visible>0?<div className="ranks181">
    <div className="line181"><h4>{done?L('최종 순위','Revealed ranking','公開得票順'):L('지금까지 공개된 순위','Votes revealed so far','暫定順位 開票分')}</h4>
     {ranked.length>3&&<button onClick={()=>expand(!full)} aria-expanded={full}>{full?L('접기','Collapse','閉じる'):L('전체 순위','All ranks','全順位')}</button>}</div>
    {ranked.filter(r=>full||r.rank<=3).map((r,j)=><div key={j} className="rank181">
     <em>{r.rank}</em><div>{recordText(r.name)}<span><i style={{width:100*r.amount/visible+'%'}}/></span></div><b>{num(r.amount)} COMO　{(r.amount/visible*100).toFixed(2)}%</b>
    </div>)}
    {ranked.length>1&&<small>{L('1위와 2위 차이','Top two gap','上位2候補の差')}　{num(ranked[0].amount-ranked[1].amount)} COMO</small>}
   </div>:<p>{L('후보별 순위는 개표가 시작되면 공개돼요','Rankings appear when counting starts','候補別順位は開票開始後に表示されます')}</p>}
   {plot?.bars&&<><Trend data={plot}/>{plot!==latest&&<p>{L('추이 기준','Chart as of','グラフ基準')}　{timing(plot.at)}</p>}</>}
  </>}
  {direct?.reading&&<Compare182 items={items} data={tick?.bars&&tick.como!=null?tick as BaseReading:direct.reading}/>}
  {row&&<Source183 url={poll.source} label={recordText(poll.title)} group="Gravity"/>}
  {direct&&<Source183 url={'https://basescan.org/block/'+direct.created} label={L('투표 생성 기록','Poll creation','投票の作成記録')+' #'+k.id} group="Gravity"/>}
  <Source183 url={'https://basescan.org/address/'+gravityAddress+'#readProxyContract'} label="Gravity" group="Base"/>
  {tick&&<Source183 url={'https://basescan.org/block/'+tick.block} label={L('집계 블록','Tally block','集計ブロック')+' #'+num(tick.block)} group="Base"/>}
 </div>
}

export default function Live181({rows,detail=false,includeNew=false,all=rows,retry,focus='',live=false}:{rows:GravityRecord[];detail?:boolean;includeNew?:boolean;all?:GravityRecord[];retry?:()=>void;focus?:string;live?:boolean}){
 const direct=useDirect182()
 const [choice,pick]=useState(0),[now,clock]=useState(Date.now)
 useEffect(()=>{
  // Do not wait for the next 30 s tick to retire a short poll.
  const boundaries=[...all.flatMap(r=>r.polls.flatMap(p=>[Date.parse(p.start||''),Date.parse(p.end||'')])),...direct.flatMap(p=>[p.start,p.end])]
  let timer=0
  const update=()=>{
   clearTimeout(timer)
   if(document.hidden)return
   const at=Date.now()
   clock(at)
   const wait=boundaries.reduce((min,x)=>x>at?Math.min(min,x-at):min,30000)
   timer=window.setTimeout(update,wait)
  }
  update();document.addEventListener('visibilitychange',update);window.addEventListener('pageshow',update)
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',update);window.removeEventListener('pageshow',update)}
 },[all,direct])
 const available=useMemo(()=>{
  const known=new Set<string>()
  const list:Option[]=rows.flatMap(row=>row.polls.flatMap(poll=>{
   known.add(poll.id)
   const k=round181(poll)
   return k?[{row,k,poll,direct:direct.find(v=>same181(k,v))}]:[]
  }))
  if(includeNew)for(const item of direct){
   const id='cosmo-poll-'+item.id
   if(known.has(id))continue
   const {start,end,title}=item
   const poll={id,title,start:new Date(start).toISOString(),end:new Date(end).toISOString(),
      choices:[],source:'https://basescan.org/block/'+item.created,totalComo:null}
   list.push({poll,k:{id:item.id,start,end},direct:item})
  }
  return list.sort((a,b)=>b.k.start-a.k.start)
 },[rows,direct,includeNew])
 const options=available.filter(({k})=>(detail||k.end>=now-9*day)&&k.start<now+2*day)
 const current=options.find(o=>o.k.id===choice)||options.find(o=>o.k.start<=now&&o.k.end>now)||options[0]
 const news=<News203 all={all} rows={rows} detail={detail} now={now} focus={focus} live={live} retry={retry} direct={direct.flatMap(r=>r.reading?[r.reading]:[])}/>
 if(!current)return news
 return <>{detail&&news}<section className="gravity181" aria-label={L('Gravity 투표 현황','Gravity voting','Gravity 投票状況')}>
  {!detail&&<div className="face210" aria-hidden="true">
    <svg viewBox="0 0 78 78" fill="none" stroke="currentColor" strokeWidth=".8">
      {Array.from({length:24},(_,i)=><ellipse key={i} cx="39" cy="39" rx="36" ry="18" transform={'rotate('+(i*7.5)+' 39 39)'}/>)}
    </svg>
    <span>tripleS</span><em>Ballot</em><span>#{current.k.id}</span>
  </div>}
  {options.length>1&&<select value={current.k.id} onChange={e=>pick(Number(e.target.value))} aria-label={L('집계 회차','Poll round','集計対象')}>
   {options.map(({k,poll})=><option key={k.id} value={k.id}>#{k.id}　{recordText(poll.title).replace(/^20[0-9]{2} tripleS Awards\s+/i,'')}</option>)}
  </select>}
  <Panel key={current.direct?-current.k.id:current.k.id} option={current} detail={detail} now={now} items={direct}/>
 </section>{!detail&&news}</>
}
