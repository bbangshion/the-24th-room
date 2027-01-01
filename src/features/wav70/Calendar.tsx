import {useState,useEffect,useMemo} from 'react'
import {L,read,write} from '../os/common'
import type {Activity} from '../../data/model'
import {activityTitle, recordText,memberNames} from '../../i18n/records'
import {downloadCalendar} from '../archive/calendarExport'
import {useFeed} from '../../data/DataSyncService'
import {members} from '../../data/catalog'
import {anniversariesAt} from '../archive/scheduleModel'
import {programs} from '../archive/programCalendar'
import {kstTimestamp} from '../../app/dates'
import {readPlans203,reconcile203,schedule203,type Plan203} from './schedule203'
import './style.css'
const time=(a:Activity)=>a.time&&!a.localDate&&/^\d\d:\d\d$/.test(a.time)?Date.parse(a.date+'T'+a.time+':00+09:00'):NaN
const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
function google(a:Activity){
 const start=time(a),day=Date.parse(a.date)
 const local=a.localDate&&a.time&&/^\d\d:\d\d$/.test(a.time)?Date.parse(a.date+'T'+a.time+':00Z'):NaN
 const finish=time({...a,time:a.endTime})
 const dates=Number.isFinite(start)?stamp(start)+'/'+stamp(finish>start?finish:start+3600000):Number.isFinite(local)?stamp(local).slice(0,15)+'/'+stamp(local+3600000).slice(0,15):stamp(day).slice(0,8)+'/'+stamp(day+86400000).slice(0,8)
 return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:activityTitle(a),dates,details:[recordText(a.detail),a.source].filter(Boolean).join('\n')})
}
function loadIds(){
 const ids=read<unknown>('plans70',[])
 return Array.isArray(ids)?[...new Set(ids.filter((v):v is string=>typeof v==='string'&&!!v))]:[]
}
function readSaved(){
 const ids=loadIds()
 return {ids,prior:readPlans203(read('planNotice203',[])).filter(v=>ids.includes(v.id))}
}
export function usePlans(){
 const [{ids,prior},set]=useState(readSaved)
 const [saved,ok]=useState(true)
 const {value,status}=useFeed('latest')
 const ready=status==='live'&&!value.sources.some(s=>s.status==='retained'&&/공식 일정|official schedule/i.test(s.label))
 // Use a single language for comparisons. Locale switches and calendar
 // filters must never be mistaken for changes to a schedule.
 const index=useMemo(()=>{
  const {base,live,fans,applications,air}=programs('ko',value.events)
  const years=new Set(ids.filter(id=>/^(birthday|anniversary)-S\d\d-\d{4}$/.test(id)).map(id=>id.slice(-4)))
  const anniversaries=[...years].flatMap(year=>anniversariesAt(year,members))
  return schedule203([...base,...live,...fans,...applications,...air,...anniversaries],value.events,Date.parse(value.syncedAt||'')||0)
 },[value,ids])
 const tracked=useMemo(()=>reconcile203(ids,prior,index,ready),[ids,prior,index,ready])
 function commit(next:string[],snapshot:Plan203[]){
  set({ids:next,prior:snapshot})
  const notices=write('planNotice203',snapshot)
  ok(write('plans70',next)&&notices)
 }
 useEffect(()=>{
  // Existing plans had only an ID. Establish a baseline once a live record is available.
  const baseline=tracked.flatMap(v=>!v.prior&&v.current?[v.current]:[])
  if(!baseline.length)return
  const next=[...prior,...baseline]
  set({ids,prior:next})
  if(!write('planNotice203',next))ok(false)
 },[tracked,prior,ids])
 useEffect(()=>{
  function sync(e:StorageEvent){
   if(!e.key||['wav.os.9.plans70','wav.os.9.planNotice203'].includes(e.key))set(readSaved())
  }
  window.addEventListener('storage',sync)
  return ()=>window.removeEventListener('storage',sync)
 },[])
 function toggle(id:string){
  const existing=tracked.find(v=>v.id===id||v.current?.id===id)
  if(existing)commit(ids.filter(v=>v!==existing.id),prior.filter(v=>v.id!==existing.id))
  else{
   const entry=ready?index.get(id):undefined
   commit([...ids,id],entry?[...prior,entry]:prior)
  }
 }
 function acknowledge(id:string,current:Plan203){
  commit(ids.map(v=>v===id?current.id:v),[...prior.filter(v=>v.id!==id),current])
 }
 return {tracked,saved,toggle,acknowledge,ready,asOf:kstTimestamp(value.syncedAt)}
}
const clean=(v:string)=>v.replace(/\s*·\s*/g,' / ')
const when=(p:Plan203)=>[p.date,p.time&&p.time+(p.endTime?' ~ '+p.endTime:''),p.time&&(p.localDate?L('현지','Local','現地'):'KST')].filter(Boolean).join(' ')
const state=(s:Activity['status'])=>({
 confirmed:L('확정','Confirmed','確定'),announced:L('공지','Announced','告知'),
 postponed:L('연기','Postponed','延期'),cancelled:L('취소','Cancelled','中止')
})[s]
function Diff({before,after}:{before:Plan203;after:Plan203}){
 const fields=[
  [L('일정명','Event','予定名'),recordText(before.title),recordText(after.title)],
  [/^entry-.*1$/.test(after.id)?L('응모 마감','Deadline','応募締切'):L('일시','Date and time','日時'),when(before),when(after)],
  [L('상태','Status','状態'),state(before.status),state(after.status)],
  [L('멤버','Members','メンバー'),memberNames(before.members),memberNames(after.members)],
  [L('응모 마감','Deadline','応募締切'),before.closes,after.closes],
  [L('장소 및 안내','Venue and notes','会場と案内'),recordText(before.detail),recordText(after.detail)],
  [L('안내 링크','Source','出典'),before.source,after.source]
 ]
 const unset=L('미기재','Not listed','記載なし')
 return <div style={{fontSize:14}}>
 {fields.filter(([,a,b])=>a!==b).map(([label,a,b],i)=><div key={i} style={{marginBlock:'8px'}}>
  <small>{label}</small>
  <div style={{color:'var(--muted)'}}>{L('저장 당시','Saved','保存時')}　{clean(a||unset)}</div>
  <strong style={{fontWeight:550}}>{L('변경 후','Updated','変更後')}　{clean(b||unset)}</strong>
 </div>)}
 </div>
}
export function Planner({all,plans}:{all:Activity[];plans:ReturnType<typeof usePlans>}){
 const [alarm,pick]=useState(60),[now,tick]=useState(Date.now)
 useEffect(()=>{const id=setInterval(()=>tick(Date.now()),30000);return ()=>clearInterval(id)},[])
 const byId=new Map(all.map(v=>[v.id,v]))
 const unique=[...byId.values()].sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))
 const deadlines=unique.filter(v=>v.id.startsWith('entry-')&&v.id.endsWith('1')&&time(v)>now&&v.status!=='cancelled'&&v.status!=='postponed')
 const next=deadlines[0],mins=next?Math.ceil((time(next)-now)/60000):0
 const rows=plans.tracked.slice().sort((a,b)=>Number(b.changed)-Number(a.changed)||(a.current?.date??'9999').localeCompare(b.current?.date??'9999'))
 const changes=rows.filter(v=>v.changed).length,missing=rows.filter(v=>!v.current).length
 function exported(v:Plan203):Activity{
  const shown=byId.get(v.id)
  // Keep the KST instant from the updated notice and the original iCalendar UID.
  return {...v,id:v.uid,title:v.fromFeed?v.title:shown?.title??v.title,detail:v.fromFeed?v.detail:shown?.detail??v.detail}
 }
 const marked=rows.flatMap(v=>v.current?[exported(v.current)]:[]).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))
 return <div className="panel70" style={{overflowWrap:'anywhere'}}>
 <small>MY CALENDAR</small>
 {next&&<p>{activityTitle(next)}　{Math.floor(mins/60)}h {mins%60}m</p>}
 <details>
 <summary>{L('찜한 일정','Saved dates','保存した日程')}　{rows.length}
 {!!changes&&<small role="status">　{L('변경','Changed','変更')} {changes}</small>}
 {!!missing&&<small>　{L('확인 중','Checking','確認中')} {missing}</small>}</summary>
 {!rows.length&&<p>{L('일정 아래에서 찜할 수 있어요','Save events below','下の日程から保存できます')}</p>}
 {!!rows.length&&plans.asOf&&<small>{L('자료 기준','Feed updated','データ更新')}　{plans.asOf}</small>}
 {!!missing&&<p>{plans.ready?L('확인 중인 일정은 마지막 기록을 유지하고 달력 저장에서 제외해요','Pending dates keep their previous details and are excluded from export','確認中の日程は前の記録を保持し、出力から除外します'):L('최신 일정을 확인하면 비교와 달력 저장을 다시 사용할 수 있어요','Comparison and export resume when current dates are available','最新の予定が確認できると比較と保存を再開します')}</p>}
 {rows.map(({id,current,prior,changed})=>{
   const shown=current??prior
   const title=current&&!current.fromFeed&&byId.get(current.id)
   return <article key={id} style={{borderTop:'1px solid var(--line)',marginBlockStart:10,paddingBlock:10}}>
    <div className="line70">
     <small>{!current?L('확인 중','Checking','確認中'):changed?L('일정 변경','Schedule update','変更あり'):state(current.status)}</small>
     {shown&&<span>{when(shown)}</span>}
    </div>
    {shown?<a className="text-link" href={shown.source} target="_blank" rel="noreferrer">{clean(activityTitle(title||shown))}</a>:<span>{id}</span>}
    {changed&&prior&&current&&<Diff before={prior} after={current}/>}
    <div className="line70">
     {changed&&current&&<>
      <button type="button" onClick={()=>plans.acknowledge(id,current)}>{L('변경 확인','Mark reviewed','確認済みにする')}</button>
      <button type="button" onClick={()=>downloadCalendar([exported(current)],'updated',alarm)}>{L('달력 다시 저장','Export update','再保存')} (.ics)</button>
     </>}
     <button type="button" onClick={()=>plans.toggle(id)}>{L('해제','Remove','解除')}</button>
    </div>
   </article>
 })}
 <div className="line70"><select aria-label={L('알림 시간','Reminder','通知')} value={alarm} onChange={e=>pick(+e.target.value)}>{[0,15,60,1440].map(n=><option value={n} key={n}>{n?L(n+'분 전',n+' min before',n+'分前'):L('알림 없음','Off','なし')}</option>)}</select>
 <button disabled={!marked.length} onClick={()=>downloadCalendar(marked,'my-wav',alarm)}>{L('알림 달력 저장','Save with reminders','通知付きで保存')} (.ics)</button></div>
 <p>{L('저장한 파일을 달력 앱에 추가해 주세요 알림은 앱 설정을 따라요','Import the file in your calendar Reminders depend on app settings','カレンダーに追加してください。通知はアプリ設定によります')}</p></details>
 {!plans.saved&&<p role="alert">{L('기기 저장 실패','Storage unavailable','保存できません')}</p>}
 </div>
}
export function EventTools({item:a,plans}:{item:Activity;plans:ReturnType<typeof usePlans>}){
 const selected=plans.tracked.some(p=>p.id===a.id||p.current?.id===a.id)
 return <div className="line70 event70">
 {Number.isFinite(time(a))&&<small>{new Date(time(a)).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})} {Intl.DateTimeFormat().resolvedOptions().timeZone}</small>}
 <button type="button" aria-pressed={selected} onClick={()=>plans.toggle(a.id)}>{selected?L('찜 해제','Unsave','解除'):L('일정 찜','Save date','保存')}</button>
 {!['cancelled','postponed'].includes(a.status)&&<a href={google(a)} target="_blank" rel="noreferrer">Google Calendar</a>}
 </div>
}
