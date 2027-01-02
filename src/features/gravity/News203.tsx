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
import {activeIds203,award203,awardPolls203,select204,memberAmount204,type Check204,type Hold204,changes203,eventTopic203,quality203,related203,type Event203,type Tag203} from './relation203'
import './news203.css'
import {members} from '../../data/catalog'
import {albumPortrait,firstLook,focusPoint} from '../members/portraitSet205'
import {asset} from '../../data/DataSyncService'
import './live2041.css'
import {blocks2041,scanned2041,classify2041,empty2041,history2041} from './live2041'

const url=(id:string)=>href('archive','gravity',{},id)
const time=(s:string)=>kstTimestamp(s)?.slice(5).replace(' KST','')||s.slice(0,10)
const stamp=(n:number)=>time(new Date(n).toISOString())
const member=(v:string)=>isMemberId(v)?nameFor(v):v
const idOf=(v:string)=>v.replace('cosmo-poll-','#')
const day=86400000
const names=(xs:Tag203[])=>xs.map(x=>x.members.length===1?member(x.members[0]):recordText(x.title)).join(', ')
function Message({c,events}:{c:Event203;events:Event203[]}){
 const period=history2041(c,events)
 return <div className="deltas203">
  {period&&<small className="since2041">{idOf(c.pollId)}　{L('명단 확인 구간','Roster observation window','候補一覧の確認期間')}　{stamp(period.start)} KST
   {period.next?' / '+L('다음 변경 확인','Next observed change','次の変更確認')+' '+stamp(period.next)+' KST':' / '+L('마지막 확인 명단','Last known list','最終確認の一覧')}</small>}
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
   {e.c?<Message c={e.c} events={changes203(e.row)}/>:<p>{L('후보','Nominees','候補')}　{e.fav.map(v=>member(v)).join(', ')}　{idOf(e.p.id)}</p>}
  </article>)}
 </details>
}

function reason204(key:Hold204){
 return ({
  roster:L('회차와 후보 명단 또는 일정이 일치하지 않아요','Check the poll IDs, rosters and schedule','投票番号、候補、日程を確認してください'),
  notStarted:L('두 회차가 모두 시작되어야 해요','Both polls must have opened','両投票の開始を待っています'),
  missing:L('한쪽 이상의 집계가 없어요','A poll reading is missing','集計が揃っていません'),
  duplicate:L('같은 회차의 집계가 중복됐어요','Duplicate poll readings','集計が重複しています'),
  window:L('집계 대상 시간이 다릅니다','Poll window mismatch','対象期間が一致しません'),
  invalid:L('집계 시각이나 투표 건수를 확인해야 해요','Check the timestamp and vote count','集計時刻または投票数を再確認してください'),
  identity:L('개표 결과의 후보 ID가 명단과 달라요','Candidate IDs do not match the ballot','開票結果の候補 ID が一致しません'),
  sum:L('후보별 수치와 총계를 다시 확인해야 해요','Check the candidate amounts and total','候補別の数値と総計を再確認してください'),
  asOf:L('두 회차의 기준 시각 또는 블록이 달라요','Different timestamps or blocks','集計時刻またはブロックが異なります')
 })[key]
}

function Proof204({check}:{check:Check204}){
 const {rounds,record,hold}=check
 return <details className="proof204">
  <summary>{L('합산 검증 내역','Check the totals','合算の確認')}<span>{record?.rank?L('개표 검증','Counts checked','開票確認済み'):record?L('총계만 확인','Totals only','総計のみ'):L('합산 보류','On hold','合算保留')}</span></summary>
  <p>{L('공지에 따라 #306과 #307을 더해요. 시온은 #307만 반영해요','The notice combines #306 and #307. Only #307 counts for ShiOn.','告知に基づき #306 と #307 を合算します。シオンは #307 のみです')}</p>
  {rounds.length>0&&<p>{record?.rank&&record.at===undefined?
   L('마감 후 검증된 회차별 블록을 사용해요','Uses separately verified final blocks','締切後に検証した各投票のブロックを使用します'):
   L('진행 중에는 같은 시각의 동일 블록만 합산해요','Live totals require the same block and timestamp','進行中は同じ時刻とブロックの集計のみ合算します')}</p>}
  {rounds.map(r=>{
   const error=r.hold
   const verified=!!r.amounts
   return <div key={r.id} className="round204">
    <div className="line203"><b>#{r.id}</b><span>{error?reason204(error):verified?L('개표 검증 완료','Count verified','開票確認済み'):L('개표 미확정','Count pending','開票未確定')}</span></div>
    <p>{r.at?new Date(r.at+32400000).toISOString().slice(0,23).replace('T',' ')+' KST':L('기준 시각 미확인','Time unconfirmed','集計時刻未確認')}</p>
    {r.block!==undefined&&<a href={'https://basescan.org/block/'+r.block} target="_blank" rel="noreferrer">Base #{r.block}</a>}
    {!error&&r.total!==undefined&&<p>{num(r.total)} COMO　{L('개표','Revealed','開票')} {num(r.revealed!)} / {num(r.votes!)}</p>}
    <small>{L('명단','Roster','候補')} {r.listed.size}　{L('개표 ID','Result IDs','開票 ID')} {error==='identity'?L('불일치','Mismatch','不一致'):verified?L('일치','Matched','一致'):L('검증 대기','Pending','確認待ち')}</small>
   </div>
  })}
  {hold&&<p>{L('공식 공지와 각 회차를 확인한 뒤 다시 비교해 주세요','Review the notice and both polls, then compare again','告知と両投票を確認してから再度比較してください')}</p>}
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
 const check=select204(all,direct,fresh,now)
 const record=check.record
 const pivot=polls&&polls[1].choices.some(c=>c.members.some(m=>m===focus))?focus:'S20'
 const portrait=members.find(m=>m.id===pivot)
 const print=portrait&&firstLook[portrait.index-1]
 return <div className="award203">
  {!selected&&portrait&&print&&<a className="subject210" href={href('members',portrait.id)} aria-label={member(pivot)}>
    <img width="200" height="240" style={{objectPosition:focusPoint(portrait,print)+' 25%'}} loading="lazy" src={asset(albumPortrait(portrait,print))} alt=""/>
  </a>}
  <div className="head203"><span>2026 AWARDS &nbsp; / &nbsp; DAY 3</span><a href={award203.notice} target="_blank" rel="noreferrer">{L('공식 공지','Notice','お知らせ')}</a></div>
  <h3>{award203.title}</h3>
  <p>{L('시온이 추가된 두 번째 투표까지 합산해 수상자를 정해요','Both polls count toward the award. ShiOn joined the second poll.','シオンが追加された2回目を含め、両投票の合算で決定します')}</p>
  {!polls?<><p>{reason204('roster')}</p><Proof204 check={check}/></>:<>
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
   </>:<p role="status">{check.hold&&reason204(check.hold)}</p>}
   <Proof204 check={check}/>
   <p>{record?.rank?L('두 회차의 합산 득표 순위예요. 수상 발표는 공지를 확인해 주세요','Ranked by combined COMO. Check the announcement for the winner.','合算得票順です。受賞者は告知をご確認ください'):L('두 회차의 개표가 모두 검증된 후에만 합산 순위를 표시해요','Ranks wait for both verified counts','両方の開票を確認後に合算順位を表示します')}</p>
   <div className="line203 resultHead204"><b>{L('멤버','Member','メンバー')}</b><span>#306</span><span>#307</span>{record?.rank&&<span>{L('합계','Total','合計')}</span>}</div>
   {(record?.rank?.map(r=>r.name)||polls[1].choices.map(c=>c.members[0])).map((id,i)=>{
    const ranked=record?.rank?.[i]
    return <div className="line203 result203" key={id}><b>{ranked&&ranked.rank+'　'}{member(id)}</b>
     {check.rounds.map(r=>{
      const value=isMemberId(id)?memberAmount204(r,id):'pending'
      const label=value==='unlisted'?L('후보 아님','Not listed','候補外'):value==='pending'?
        r.hold?L('확인 중','Pending','確認中'):L('미공개','Unrevealed','未公開'):num(value)
      return <span key={r.id} aria-label={'#'+r.id+' '+label}>{label}</span>
     })}
     {ranked&&<strong>{num(ranked.amount)}</strong>}</div>
   })}
  </div>}
  </>}
 </div>
}

const concertTime=(ms:number)=>new Date(ms+32400000).toISOString().slice(11,19)
function Encore({all,retry,now,live}:{all:GravityRecord[];retry:()=>void;now:number;live:boolean}){
 const [end,setEnd]=useState(0),[scan,update]=useState(empty2041)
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
    const lo=block-blocks2041+1
    const entries=await rpc181('eth_getLogs',[{address:gravityAddress,topics:[eventTopic203,token],fromBlock:hex181(lo),toBlock:hex181(block)}],ctl.signal,2300000)
    const ids=activeIds203(entries,lo,block,token)
    if(!stop&&poll===ctl&&!ctl.signal.aborted&&Date.now()<end)update(prev=>scanned2041(prev,at,ids))
   }catch{if(!stop&&poll===ctl)update(prev=>({...prev,failed:true}))}
   finally{clearTimeout(guard);if(poll===ctl)poll=undefined}
  }
  let timer=0
  const pause=()=>{clearInterval(timer);poll?.abort();poll=undefined}
  const wake=(event?:Event)=>{
   if(Date.now()>=end){pause();setEnd(0);return}
   if(document.hidden||navigator.onLine===false||event?.type==='pagehide'){
    pause();update(prev=>({...prev,paused:true}));return
   }
   clearInterval(timer)
   timer=window.setInterval(check,30000)
   void check()
  }
  const expiry=setTimeout(()=>setEnd(0),Math.max(0,end-Date.now()))
  const events=['online','offline','pagehide','pageshow']
  document.addEventListener('visibilitychange',wake)
  events.forEach(name=>window.addEventListener(name,wake));wake()
  return ()=>{stop=true;clearTimeout(expiry);pause();document.removeEventListener('visibilitychange',wake);events.forEach(name=>window.removeEventListener(name,wake))}
 },[on,end,retry])
 const {delayed,windows,unknown}=classify2041(all,scan,now)
 const lag=scan.at&&now-scan.at>120000
 return <div className="encore203">
  <div className="line203"><b>{L('공연 모드','Concert mode','公演モード')}</b><button aria-pressed={on} onClick={()=>{update(empty2041());setEnd(on?0:Date.now()+3600000)}}>{on?L('끄기','Stop','オフ'):L('1시간 켜기','Start for 1 hour','1時間オン')}</button></div>
  {on&&<div role="status">
   {scan.gap&&<p className="gap2041">{L('최근 미확인 구간','Latest uncovered interval','直近の未確認区間')}　{concertTime(scan.gap.from)} ~ {concertTime(scan.gap.to)} KST<br/>
    {L('이 사이에 끝난 투표를 놓쳤을 수 있어요','A short vote may have ended during this gap','この間に終了した投票を見逃した可能性があります')}</p>}
   <p>{L('이 화면을 보는 동안 30초마다 최근 90초의 활동을 확인해요','Checks the last 90 seconds of activity every 30 seconds while visible','表示中は30秒ごとに直近90秒の動きを確認します')}</p>
   <small>{scan.at?concertTime(scan.at)+' KST　':''}{delayed?L('감지 지연','Delayed','遅延中'):!scan.at?L('조회 중','Checking','確認中'):L('Base 확인','Base checked','Base確認')}</small>
   {scan.at>0&&delayed&&<p>{L('마지막 확인 이후 활동 미확인','Activity since this reading is unverified','以降の動きは未確認です')}{lag?'　'+Math.ceil((now-scan.at)/60000)+L('분',' min','分'):''}</p>}
   {windows.map(({row,p,k,observed})=><div className="poll2041" key={p.id}>
    <a href={url(row.id)}>#{k.id}　{recordText(p.title)}</a>
    <small>{observed&&live?L('투표 활동 확인','Activity confirmed','投票を確認'):live?L('등록된 일정','Listed schedule','登録日程'):L('저장된 일정','Saved schedule','保存日程')}　{L('마감','Closes','締切')} {concertTime(k.end)} KST</small>
   </div>)}
   {unknown.map(n=><p key={n}>#{n}　{L('번호만 감지, 안건과 마감 미확인','Number only, title and deadline pending','番号のみ検出、議題と締切は未確認')}</p>)}
   {!delayed&&!!scan.at&&!windows.length&&!unknown.length&&<p>{L('이번 조회에서 확인한 짧은 투표가 없어요','No short polls confirmed in this check','今回は短い投票を確認できませんでした')}</p>}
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
  {!detail&&retry&&<Encore all={all} retry={retry} now={now} live={live}/>}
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
