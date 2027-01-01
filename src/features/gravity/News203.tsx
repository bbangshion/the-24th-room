import {useEffect,useMemo,useRef,useState} from 'react'
import type {GravityRecord} from '../../data/competitions'
import {isMemberId} from '../../data/competitions'
import {useWav} from '../../app/wavState'
import {href} from '../../app/routes'
import {kstTimestamp} from '../../app/dates'
import {nameFor,recordText} from '../../i18n/records'
import {L,num,read,write} from '../os/common'
import {gravityAddress,hex181,rpc181,safe181,word181} from '../live/base181'
import {poll181} from './chain181'
import {round181,same181,type Reading181} from './tally181'
import {activeIds203,award203,awardPolls203,awardTotal203,changes203,eventTopic203,quality203,related203,type Event203,type Tag203} from './relation203'
import './news203.css'

const url=(id:string)=>href('archive','gravity',{},id)
const time=(s:string)=>kstTimestamp(s)?.slice(5).replace(' KST','')||s.slice(0,10)
const stamp=(n:number)=>time(new Date(n).toISOString())
const member=(v:string)=>isMemberId(v)?nameFor(v):v
const idOf=(v:string)=>v.replace('cosmo-poll-','#')
const day=86400000
const names=(xs:Tag203[])=>xs.map(x=>x.members.length===1?member(x.members[0]):recordText(x.title)).join(', ')
function Message({c}:{c:Event203}){
 return <div className="deltas203">
  {!!c.added.length&&<p><strong>{L('후보 추가','Added','候補追加')}</strong> {names(c.added)}</p>}
  {!!c.removed.length&&<p><strong>{L('후보 제외','Removed','候補除外')}</strong> {names(c.removed)}</p>}
  {(['start','end'] as const).map(k=>{const range=c[k];return range&&<p key={k}><strong>{k==='start'?L('시작','Opens','開始'):L('마감','Closes','締切')}</strong> <s>{time(range.before)}</s>　{time(range.after)} KST</p>})}
 </div>
}

export function Updates203({all,selected,now,live}:{all:GravityRecord[];selected?:GravityRecord;now:number;live:boolean}){
 const {favorites}=useWav()
 const [seen,setSeen]=useState<string[]>(()=>{const saved=read<unknown>('vote203',[]);return Array.isArray(saved)?saved.filter(x=>typeof x==='string').slice(0,180):[]})
 const [failed,setFail]=useState(false)
 const events=useMemo(()=>all.flatMap(row=>{
  if(selected&&row.id!==selected.id)return []
  const history=changes203(row).map(c=>({at:c.at,row,c,key:c.pollId+'@'+c.at,
   fav:[...new Set([...c.added,...c.removed].flatMap(x=>x.members).concat(c.start||c.end?row.members:[]).filter(id=>favorites.includes(id)))]}))
  const news=row.polls.flatMap(p=>{
   const k=round181(p),fav=[...new Set(p.choices.flatMap(c=>c.members).filter(id=>favorites.includes(id)))]
   if(!k||!fav.length||k.end<now-day||k.start>now+2*day||selected)return []
   return [{row,key:p.id+'-'+fav.sort().join('-'),at:p.start!,fav,c:undefined,p}]
  })
  return [...history,...news]
 }).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)),[all,selected,favorites,now])
 const alerts=events.filter(e=>e.fav.length&&!seen.includes(e.key))
 const unread=new Set(alerts.map(e=>e.key))
 if(!events.length)return null
 function mark(){
  const next=Array.from(new Set([...unread,...seen])).slice(0,180)
  setFail(!write('vote203',next));setSeen(next)
 }
 return <details className="updates203">
  <summary>{L('후보와 일정 변경','Candidates and dates','候補と日程の変更')} <b>{alerts.length?L('최애 소식 ','Updates ','お気に入り ')+alerts.length:L('기록 보기','History','履歴')}</b></summary>
  {!!alerts.length&&<button onClick={mark}>{L('모두 읽음','Mark all read','すべて既読')}</button>}
  {!live&&<p>{L('이전 저장 기록','Saved data','保存済み記録')}</p>}
  {failed&&<p>{L('이 창에서만 읽음 처리했어요','Saved for this view only','この画面のみ既読')}</p>}
  {events.map(e=><article key={e.key}>
   <small>{stamp(Date.parse(e.at))} KST　{e.c?L('변경 확인','Change observed','変更確認'):L('투표 시작','Start','投票開始')} {unread.has(e.key)&&' NEW'}</small>
   <a href={url(e.row.id)}>{recordText(e.row.title)}</a>
   {e.c?<Message c={e.c}/>:<p>{L('후보','Nominees','候補')}　{e.fav.map(v=>member(v)).join(', ')}　{idOf(e.p.id)}</p>}
  </article>)}
 </details>
}

function Relation({all,direct,now,selected,focus}:{all:GravityRecord[];direct:Reading181[];now:number;selected?:GravityRecord;focus:string}){
 const [open,expand]=useState(false),[fresh,set]=useState<Reading181[]>([]),[failed,warn]=useState(false)
 const polls=useMemo(()=>awardPolls203(all),[all])
 const seed=useRef(direct)
 seed.current=direct
 const times=polls?.map(p=>[p.start,p.end,p.tallyBlock].join('/')).join('|')
 const canRead=!!polls&&now>=Date.parse(polls[1].start!)&&now<Date.parse(polls[1].end!)+2*day&&!polls.every(p=>p.tallyBlock)
 useEffect(()=>{
  if(!open||!canRead||!polls)return
  const pair=polls
  let active=true,busy:AbortController|undefined,timer=0,last:Reading181[]=[]
  async function check(){
   if(!active||busy||document.hidden||!navigator.onLine)return
   const ctl=busy=new AbortController(),timeout=window.setTimeout(()=>ctl.abort(),23500)
   try{
    const head=await safe181(ctl.signal)
    const readings=await Promise.all(pair.map(p=>{
     const k=round181(p)!
     const prev=[...last,...seed.current].filter(x=>same181(x,k)&&x.at<=head.at).sort((a,b)=>b.at-a.at)[0]
     return poll181(k,p.choices,ctl.signal,undefined,prev,Date.now(),head)
    }))
    if(readings.some(r=>r.como==null||last.some(v=>v.id===r.id&&(v.block>r.block||v.votes>r.votes||v.como!>r.como!))))throw Error()
    if(active&&busy===ctl&&!ctl.signal.aborted){last=readings;set(last);warn(false)}
   }catch{if(active&&busy===ctl)warn(true)}
   finally{
    clearTimeout(timeout)
    if(active&&busy===ctl){busy=undefined;if(!last.length||last.some(x=>!x.complete))timer=window.setTimeout(check,60000)}
   }
  }
  function pause(){clearTimeout(timer);busy?.abort();busy=undefined}
  function wake(){pause();if(!document.hidden&&navigator.onLine)void check();else if(!navigator.onLine)warn(true)}
  document.addEventListener('visibilitychange',wake);window.addEventListener('online',wake);window.addEventListener('offline',wake);wake()
  return ()=>{active=false;pause();document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake);window.removeEventListener('offline',wake)}
 },[open,canRead,times])
 const candidates=[awardTotal203(all,direct,now),awardTotal203(all,fresh,now)].filter(v=>v!=null).sort((a,b)=>(b.at??Infinity)-(a.at??Infinity))
 const record=candidates[0]
 const pivot=polls&&polls[1].choices.some(c=>c.members.some(m=>m===focus))?focus:'S20'
 return <div className="award203">
  <div className="head203"><span>2026 AWARDS &nbsp; / &nbsp; DAY 3</span><a href={award203.notice} target="_blank" rel="noreferrer">{L('공식 공지','Notice','お知らせ')}</a></div>
  <h3>{award203.title}</h3>
  <p>{L('시온이 추가된 두 번째 투표까지 합산해 수상자를 정해요','Both polls count toward the award. ShiOn joined the second poll.','シオンが追加された2回目を含め、両投票の合算で決定します')}</p>
  {!polls?<p>{L('두 회차의 후보 명단을 확인하고 있어요','Checking both rosters','候補を確認中')}</p>:<>
  <div className="pair203">{polls.map((p,i)=>{
   const included=p.choices.some(c=>c.members.some(m=>m===pivot))
   const event=award203.rounds[i].event
   return <a key={p.id} href={url(event)} aria-current={event===selected?.id?'page':undefined}>
    <span>{idOf(p.id)}　{i?L('추가','Added','追加'):L('기존','Original','当初')}　{p.choices.length}{L('명',' names','人')}</span>
    <b data-on={included}>{member(pivot)} {included?L('포함','listed','あり'):L('미포함','not listed','なし')}</b>
    <small>{time(p.start!)} {L('시작','opens','開始')}</small>
   </a>
  })}</div>
  <div className="line203"><span>{time(polls[1].end!)} KST {L('마감','close','締切')}</span>
   <button onClick={()=>expand(!open)} aria-expanded={open}>{open?L('비교 닫기','Close','閉じる'):L('두 회차 비교','Compare polls','両投票を比較')}</button>
  </div>
  {open&&<div className="expanded203">
   {record?<><div className="line203"><b>{L('전체 사용량','Combined spend','合計使用量')}</b><strong>{num(record.total)} COMO</strong></div>
    <small>#306　{num(record.parts[0])}　 /　 #307　{num(record.parts[1])}</small>
    <p>{record.at?stamp(record.at)+' KST　'+(failed||now-record.at>180000?L('저장된 집계','Saved totals','保存済み集計'):L('동일 블록','Same block','同一ブロック')):L('검증된 회차별 집계','Verified individual totals','検証済みの各回の集計')}</p>
   </>:<p>{L('같은 시점의 두 집계가 있어야 합계를 표시해요','Totals require a matching pair of readings','同時点のデータが揃うまで合計は保留します')}</p>}
   <p>{record?.rank?L('두 회차의 합산 득표 순위예요. 수상 발표는 공지를 확인해 주세요','Ranked by combined COMO. Check the announcement for the winner.','合算得票順です。受賞者は告知をご確認ください'):L('두 회차의 개표가 모두 검증된 후에만 합산 순위를 표시해요','Ranks wait for both verified counts','両方の開票を確認後に合算順位を表示します')}</p>
   {(record?.rank?.map(r=>r.name)||polls[1].choices.map(c=>c.members[0])).map((id,i)=>{
    const ranked=record?.rank?.[i]
    return <div className="line203 result203" key={id}><b>{ranked&&ranked.rank+'　'}{member(id)}</b>
     <span>{id==='S20'?'#307':'#306　#307'}</span>{ranked&&<strong>{num(ranked.amount)}</strong>}</div>
   })}
  </div>}
  </>}
 </div>
}

function Encore({all,retry,now}:{all:GravityRecord[];retry:()=>void;now:number}){
 const [end,setEnd]=useState(0),[scan,update]=useState<{ids:number[];at:number;failed?:boolean}>({ids:[],at:0})
 const on=end>now
 useEffect(()=>{
  if(!on)return
  let poll:AbortController|undefined,stop=false
  const token='0x'+word181(1)
  async function check(){
   if(stop||document.hidden||poll||Date.now()>=end||!navigator.onLine)return
   retry()
   const ctl=poll=new AbortController(),guard=setTimeout(()=>ctl.abort(),16000)
   try{
    const {block,at}=await safe181(ctl.signal)
    const lo=block-449
    const entries=await rpc181('eth_getLogs',[{address:gravityAddress,topics:[eventTopic203,token],fromBlock:hex181(lo),toBlock:hex181(block)}],ctl.signal,2300000)
    if(!stop&&poll===ctl&&!ctl.signal.aborted)update({ids:activeIds203(entries,lo,block,token),at})
   }catch{if(!stop&&poll===ctl)update(prev=>({...prev,failed:true}))}
   finally{clearTimeout(guard);if(poll===ctl)poll=undefined}
  }
  const pause=()=>{poll?.abort();poll=undefined}
  const wake=()=>{if(document.hidden||!navigator.onLine){pause();if(!navigator.onLine)update(prev=>({...prev,failed:true}))}else void check()}
  const timer=setInterval(check,30000),expiry=setTimeout(()=>setEnd(0),Math.max(0,end-Date.now()))
  document.addEventListener('visibilitychange',wake);window.addEventListener('online',wake);window.addEventListener('offline',wake);wake()
  return ()=>{stop=true;clearInterval(timer);clearTimeout(expiry);pause();document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake);window.removeEventListener('offline',wake)}
 },[on,end,retry])
 const known=new Set(all.flatMap(r=>r.polls.map(p=>p.id)))
 const unknown=scan.ids.filter(id=>!known.has('cosmo-poll-'+id))
 const short=all.flatMap(row=>row.polls.flatMap(p=>{const k=round181(p);return k&&k.end>now&&k.start<=now&&k.end-k.start<=3600000?[{row,p,k}]:[]}))
 return <div className="encore203">
  <div className="line203"><b>{L('공연 모드','Concert mode','公演モード')}</b><button aria-pressed={on} onClick={()=>{update({at:0,ids:[]});setEnd(on?0:Date.now()+3600000)}}>{on?L('끄기','Stop','オフ'):L('1시간 켜기','Start for 1 hour','1時間オン')}</button></div>
  {on&&<div role="status"><p>{L('이 화면을 보는 동안 30초마다 짧은 투표를 찾아요','Checks for short polls every 30 seconds while visible','表示中は30秒ごとに短い投票を探します')}</p>
   <small>{scan.at?stamp(scan.at)+' KST　':''}{scan.failed||scan.at>0&&now-scan.at>120000?L('감지 지연','Delayed','遅延中'):!scan.at?L('조회 중','Checking','確認中'):L('Base 확인','Base checked','Base確認')}</small>
   {short.map(({row,p,k})=><a key={p.id} href={url(row.id)}>{recordText(p.title)}　{Math.ceil((k.end-now)/60000)}{L('분 남음',' min left','分残り')}</a>)}
   {unknown.map(n=><p key={n}>#{n}　{L('투표 활동 감지, 안건 확인 중','Voting activity, title pending','投票を検出、詳細を確認中')}</p>)}
   <p>{L('실제 후보와 마감은 COSMO 앱에서 확인해 주세요','Check options and closing time in COSMO','候補と締切はCOSMOでご確認ください')}</p>
  </div>}
 </div>
}

type Props={all:GravityRecord[];rows:GravityRecord[];direct:Reading181[];now:number;detail:boolean;focus:string;retry?:()=>void;live:boolean}
export function News203({all,rows,direct,now,detail,focus,retry,live}:Props){
 const related=rows.some(r=>related203(r.id)&&r.polls.some(p=>detail||Date.parse(p.end||'')>now-7*day))
 const current=detail?rows[0]:undefined
 return <div className="news203">
  {related&&<Relation all={all} direct={direct} now={now} selected={current} focus={focus}/>}
  {!detail&&retry&&<Encore all={all} retry={retry} now={now}/>}
  <Updates203 all={all} selected={current} now={now} live={live}/>
 </div>
}

export function Coverage203({all}:{all:GravityRecord[]}){
 const {polls,ok,held,partial,missing}=useMemo(()=>quality203(all),[all])
 return <details className="audit203"><summary>{L('집계 자료 점검','Record coverage','集計状況')}　{num(polls.length)}{L('회',' polls','回')}</summary>
  <p>{L('후보 합계 일치','Matched totals','合計一致')} {ok}　{L('일부 기록','Partial','一部のみ')} {partial.length}　{L('총계 미확인','Unreported','総計未確認')} {held.length}</p>
  <p>{L('결과가 없는 안건은 위 집계와 겹칠 수 있어요','Outcome gaps may overlap the totals above','結果未記載は上記と重複します')}</p>
  {missing.map(r=><a key={r.id} href={url(r.id)}>{recordText(r.title)}<span>{r.polls.some(p=>p.totalComo==null)?L('집계 확인 중','Totals pending','集計確認中'):L('선정 확인 중','Outcome pending','選定確認中')}</span></a>)}
 </details>
}
