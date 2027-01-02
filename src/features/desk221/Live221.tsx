import {Board223} from "./Board223"
import {useState} from 'react'
import {href} from '../../app/routes'
import {kstTimestamp} from '../../app/dates'
import {members,memberIndex} from '../../data/catalog'
import {asset,useFeed} from '../../data/DataSyncService'
import {useGravityFeed} from '../../data/CompetitionFeeds'
import type {MemberId} from '../../data/model'
import {activityTitle,memberName,recordText} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {usePicks212} from '../brief/picks212'
import {albumPortrait,firstLook,focusPoint} from '../members/portraitSet205'
import {useMinute,useMusic} from '../pulse15/feed'
import {Broadcasts} from '../live/Broadcasts2041'
import '../pulse15/pulse15.css'
import {useLiveArchive} from '../live/useLiveArchive'
import {useArchivePulse} from '../live/useArchivePulse'
import {liveMeasurement} from '../../data/archivePulse'
import {kstMinute,upcoming186} from '../archive/activity186'
import {alerts221,connect221,disconnect221,refresh221,supportsFile,useMonitor221} from './monitor221'
import {alertMember221,readNotes221,state221,maxAge,type Note221} from './sessions221'
import './live221.css'

const when=(at:number)=>kstTimestamp(new Date(at).toISOString())!.slice(5)
const name=(id:MemberId)=>memberName(memberIndex.get(id)!)
const noteKey='wav.cosmo221.notes'
function read(){
 try{return readNotes221(sessionStorage.getItem(noteKey),Date.now())}catch{return []}
}
function Portrait({id}:{id:MemberId}){
 const m=memberIndex.get(id)!,i=firstLook[m.index-1]
 return <img alt="" src={asset(albumPortrait(m,i))} style={{objectPosition:focusPoint(m,i)+' 26%'}}/>
}
function Manual({now,first}:{now:number;first:MemberId}){
 const [notes,replace]=useState(read)
 const [raw,type]=useState('')
 const [member,pick]=useState(first)
 const [volatile,warn]=useState(false)
 const found=alertMember221(raw)
 function save(next:Note221[]){
  replace(next)
  try{sessionStorage.setItem(noteKey,JSON.stringify(next));warn(false)}catch{warn(true)}
 }
 function log(id:MemberId,kind:Note221['kind']){
  save([{id,kind,at:Date.now()},...notes.filter(n=>n.id!==id&&Date.now()-n.at<86400000)])
  type('');pick(id)
 }
 const visible=notes.filter(n=>now-n.at<86400000)
 return <div className="private221">
  <details className="manual221">
   <summary>{L('내가 받은 알림 기록하기','Log a notification','通知を記録する')}</summary>
   <p>{L('알림 문구를 붙여 넣거나 멤버를 골라 주세요  이 탭에 멤버와 기록 시각만 하루 동안 남아요','Paste an alert or pick a member  Notes stay in this tab for a day without the original text','通知を貼り付けるかメンバーを選んでください  本文を残さずこのタブに1日だけ記録します')}</p>
   <label htmlFor="alert221">COSMO LIVE</label>
   <input autoComplete="off" type="text" maxLength={200} id="alert221" value={raw} onChange={e=>type(e.target.value)} placeholder={L('알림 문구 붙여넣기','Paste alert text','通知を貼り付ける')}/>
   {raw&&!found&&<p role="alert">{L('문구를 확인할 수 없어요  지우고 직접 멤버를 골라 주세요','Unrecognized alert  Clear it and pick a member','通知を認識できません  消してメンバーを選んでください')}</p>}
   <div className="log221">
    <select aria-label={L('멤버','Member','メンバー')} value={found||member} disabled={!!raw} onChange={e=>pick(e.target.value as MemberId)}>
     {members.map(m=><option key={m.id} value={m.id}>{m.id}　{memberName(m)}</option>)}
    </select>
    <button id="log221" disabled={!!raw&&!found} onClick={()=>log(found||member,'alert')}>{L('시작 알림 기록','Log start alert','開始通知を記録')}</button>
    <button disabled={!!raw} onClick={()=>log(member,'observed')}>{L('직접 시청 확인','I watched live','視聴を記録')}</button>
   </div>
  </details>
  {volatile&&<small>{L('기록을 저장할 수 없어요','Storage unavailable','保存できません')}</small>}
  {!!visible.length&&<section className="notes221" aria-live="polite">
   <h3>{L('내 기록','My notes','自分の記録')}</h3>
   {visible.map(n=><div key={n.id} data-id={n.id}>
    <div><b>{name(n.id)}</b>　{n.kind==='alert'?L('시작 알림','Start alert','開始通知'):n.kind==='closed'?L('직접 종료 확인','End observed','終了を確認'):L('직접 시청 확인','Seen live','視聴を確認')}
    <small>{L('기록 ','Logged ','記録 ')}{when(n.at)}</small></div>
    {n.kind!=='closed'&&<button onClick={()=>log(n.id,'closed')}>{L('종료 확인','Confirm end','終了を記録')}</button>}
    <button onClick={()=>save(notes.filter(a=>a.id!==n.id))}>{L('지우기','Remove','削除')}</button>
   </div>)}
  </section>}
 </div>
}

function Cosmo(){
 const now=Date.now()
 const {ids}=usePicks212()
 const {feed,connected,alerts,problem}=useMonitor221()
 const states={
  live:L('방송 확인','Live now','配信を確認'),pending:L('종료 확인 중','Checking for an end','終了を確認中'),
  unknown:L('갱신 지연','Update delayed','更新待ち'),ended:L('종료 추정','Likely ended','終了の可能性')
 }
 const active=feed.rows.filter(r=>state221(r,feed,now)==='live')
 const stale=feed.failed||now-feed.at>maxAge||feed.at>now+5000
 const mobile=!supportsFile()
 const title=!connected?L('누가 WAV를 기다리고 있을까','Who’s waiting for WAV','WAVを待っているのは誰かな'):
  stale?L('방송 상태 확인 대기','Waiting for a current reading','配信状況を確認中'):
  active.length?active.map(r=>name(r.id)).join('  '):
  feed.rows.some(r=>r.miss&&!r.ended)?states.pending:L('현재 확인된 방송이 없어요','No broadcasts detected','確認できた配信はありません')
 const portraits=active.length?active.map(r=>r.id):ids
 const ranked=feed.rows.slice().sort((a,b)=>Number(!!a.ended)-Number(!!b.ended)||Number(!!a.miss)-Number(!!b.miss)||Number(ids.includes(b.id))-Number(ids.includes(a.id))||b.seen-a.seen)
 return <section className="cosmo221">
  <div className="station221">
   <div className="broadcast221">
    <div className="label221">COSMO LIVE <span>{!connected?L('연결 안 됨','Not connected','未接続'):stale?L('확인 필요','Check source','要確認'):L('PC 연동','PC connected','PC 連携中')}</span></div>
    <h2 aria-live="polite">{title}</h2>
    <p>{!connected?L('시작 알림은 내 기록에 남겨 두고 실제 방송 여부는 COSMO에서 확인해 주세요','Save an alert to your notes and check COSMO for the current broadcast','開始通知を記録して配信状況はCOSMOで確認してください'):
     stale?L('새 정보를 받기 전까지 방송 여부를 표시하지 않아요','Live status is paused until fresh data arrives','新しい情報を待っています'):
     L('내 PC에서 확인한 방송만 표시해요','Only broadcasts observed on this PC are shown','このPCで確認できた配信のみ表示します')}</p>
    {feed.at>0&&<small>{L('마지막 확인  ','Last check  ','最終確認  ')}{when(feed.at)}</small>}
    <div className="control221">
     {!mobile&&<button className="connect221" id="connect221" onClick={connect221}>{connected?L('파일 다시 선택','Change file','ファイル再選択'):L('PC 상태 파일 연결','Connect PC file','PC ファイルを接続')}</button>}
     {connected&&<><button id="refresh221" onClick={refresh221}>{L('다시 확인','Refresh','再確認')}</button>
      {'Notification' in window&&<button aria-pressed={alerts} onClick={alerts221}>{alerts?L('알림 끄기','Mute alerts','通知オフ'):L('방송 알림 켜기','Get alerts','通知オン')}</button>}
      <button id="disconnect221" onClick={disconnect221}>{L('연결 해제','Disconnect','解除')}</button></>}
     {!connected&&<a href={href('my','four')}>MY FOUR</a>}
    </div>
    {problem&&<p role="alert">{L('브리지에서 만든 wav-live.json을 골라 주세요','Choose wav-live.json created by the bridge','ブリッジの wav-live.json を選択してください')}</p>}
    {connected&&'Notification' in window&&Notification.permission==='denied'&&<p>{L('브라우저에서 알림을 차단했어요','Browser alerts blocked','通知がブロックされています')}</p>}
   </div>
   <div className="cast221"><div>{active.length?L('방송 확인','On air','配信を確認'):'MY FOUR'}</div>
    <div className="prints221" data-count={Math.min(4,portraits.length)}>{portraits.slice(0,4).map(id=><a key={id} href={href('members',id)}>
     <Portrait id={id}/><small>{id}</small> {name(id)}
    </a>)}</div>
   </div>
  </div>
  <div className="automatic221" aria-live="polite">
   {ranked.map(r=>{
    const state=state221(r,feed,now)
    return <div key={r.id} data-id={r.id} data-state={state}>
      <Portrait id={r.id}/><div><strong>{name(r.id)}</strong>{ids.includes(r.id)&&<small>MY FOUR</small>}</div>
      <div><b>{states[state]}</b><small>{L('최근 방송 확인 ','Seen live ','配信確認 ')}{when(r.seen)}</small></div>
    </div>
   })}
  </div>
  <Manual now={now} first={ids[0]}/>
  <details className="help221"><summary>{L('PC 연결 방법과 종료 알림 기준','PC setup and status rules','PC接続と終了通知')}</summary>
   <p>{L('허용된 개인 계정으로 PC에서 WAV Live Bridge를 실행하고 같은 PC의 Chrome이나 Edge에서 wav-live.json을 선택해 주세요  새로고침하면 다시 연결해야 해요','Run WAV Live Bridge with an authorized personal account and select wav-live.json in Chrome or Edge on the same PC  Reconnect on reload','許可された個人アカウントで WAV Live Bridge を起動し同じPCの Chrome または Edge で wav-live.json を選びます  再読み込み時は再接続してください')}</p>
   <p>{L('비공식 연동으로 약 1분마다 확인해요  방송 중이던 멤버가 연속 두 번 목록에서 빠지면 종료로 추정해요  정확한 종료 시각은 알 수 없어요','Unofficial connection checked about once a minute  Two consecutive absences suggest an end without confirming the exact time','非公式連携で約1分ごとに確認します  連続2回一覧から消えたら終了と推定します  正確な終了時刻はわかりません')}</p>
   <p>{L('알림은 연결한 탭이 열려 있을 때만 동작하며 절전 중에는 늦어질 수 있어요  휴대폰의 COSMO 알림은 자동으로 읽지 않아요','Keep this tab open for alerts  Power saving may delay them  Mobile notifications are never read automatically','通知にはタブを開いたままにしてください  省電力時は遅れる場合があります  スマホの通知は自動で読み取りません')}</p>
  </details>
 </section>
}

function Air(){
 const {value}=useLiveArchive('home')
 const feed=value?.kind==='home'?value:null
 const pulse=useArchivePulse(feed?.pulseBase)
 const {music}=useMusic(liveMeasurement(pulse?.videos,Date.now()),liveMeasurement(feed?.observations?.videos,Date.now()))
 return <section className="air221"><h2>YouTube</h2><Broadcasts music={music}/></section>
}
function Calendar({now}:{now:number}){
 const {value}=useFeed('latest')
 const upcoming=upcoming186(value.events,kstMinute(now)).filter(e=>['tour','broadcast','release','event'].includes(e.type)).slice(0,4)
 const {value:votes}=useGravityFeed()
 const windows=votes?.items.flatMap(row=>row.polls.map(p=>({p,id:row.id}))).filter(({p})=>
   p.start?.includes('T')&&p.end?.includes('T')&&Date.parse(p.start)<=now&&Date.parse(p.end)>now)
   .sort((a,b)=>Date.parse(a.p.end!)-Date.parse(b.p.end!))||[]
 return <div className="dates221">
  <section><h2>{L('다음 일정','Up next','次の予定')}</h2>
   {upcoming.map(e=><a key={e.id} href={href('archive','schedule',{date:e.date,event:e.id})}>
    <small>{e.date}{e.time&&!e.localDate?'　'+e.time+' KST':''}</small><b>{activityTitle(e)}</b></a>)}
   <a className="end221" href={href('home',undefined,{desk:'ticket'})}>WAV TICKET</a>
  </section>
  <section><h2>Gravity</h2>
   {windows.map(({p,id})=><a key={p.id} href={href('archive','gravity',{},id)}>
    <small>{L('마감 ','Closes ','締切 ')}{kstTimestamp(p.end)}</small><b>{recordText(p.title)}</b></a>)}
   {!windows.length&&<p>{L('공개 일정에서 투표 기간을 확인해 주세요','Check voting windows in the archive','投票期間は公開日程をご確認ください')}</p>}
   <a className="end221" href={href('archive','gravity')}>{L('투표 아카이브','Voting archive','投票記録')}</a>
  </section>
 </div>
}
export default function Live221(){
 useMinute()
 const now=Date.now()
 return <div className="live221">
  <Board223/>
  <div className="privateTitle223">{L('나만 보는 연결과 기록','My private connection and notes','自分だけの連携と記録')}</div>
  <Cosmo/>
  <div className="lower221"><Air/><Calendar now={now}/></div>
 </div>
}
