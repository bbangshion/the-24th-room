import {useState,useEffect} from 'react'
import {L,read,write} from '../os/common'
import type {Activity} from '../../data/model'
import {activityTitle, recordText} from '../../i18n/records'
import {downloadCalendar} from '../archive/calendarExport'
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
export function usePlans(){
 const [ids,set]=useState(()=>{const x=read<unknown>('plans70',[]);return Array.isArray(x)?x.filter(v=>typeof v==='string') as string[]:[]})
 const [saved,ok]=useState(true)
 function toggle(id:string){const next=ids.includes(id)?ids.filter(v=>v!==id):[...ids,id];set(next);ok(write('plans70',next))}
 return {ids,toggle,saved}
}
export function Planner({all,plans}:{all:Activity[];plans:ReturnType<typeof usePlans>}){
 const [alarm,pick]=useState(60),[now,tick]=useState(Date.now)
 useEffect(()=>{const id=setInterval(()=>tick(Date.now()),30000);return ()=>clearInterval(id)},[])
 const unique=[...new Map(all.map(v=>[v.id,v])).values()].sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))
 const marked=unique.filter(v=>plans.ids.includes(v.id))
 const deadlines=unique.filter(v=>v.id.startsWith('entry-')&&v.id.endsWith('1')&&time(v)>now&&v.status!=='cancelled'&&v.status!=='postponed')
 const next=deadlines[0],mins=next?Math.ceil((time(next)-now)/60000):0
 return <div className="panel70">
 <small>MY CALENDAR</small>
 {next&&<p>{activityTitle(next)}　{Math.floor(mins/60)}h {mins%60}m</p>}
 <details><summary>{L('찜한 일정','Saved dates','保存した日程')}　{marked.length}</summary>
 {!marked.length&&<p>{L('일정 아래에서 찜할 수 있어요','Save events below','下の日程から保存できます')}</p>}
 {marked.map(v=><div key={v.id} className="line70"><a href={v.source} target="_blank" rel="noreferrer">{v.date}　{activityTitle(v)}</a><button onClick={()=>plans.toggle(v.id)}>{L('해제','Remove','解除')}</button></div>)}
 <div className="line70"><select aria-label={L('알림 시간','Reminder','通知')} value={alarm} onChange={e=>pick(+e.target.value)}>{[0,15,60,1440].map(n=><option value={n} key={n}>{n?L(n+'분 전',n+' min before',n+'分前'):L('알림 없음','Off','なし')}</option>)}</select>
 <button disabled={!marked.length} onClick={()=>downloadCalendar(marked,'my-wav',alarm)}>{L('알림 달력 저장','Save with reminders','通知付きで保存')} (.ics)</button></div>
 <p>{L('저장한 파일을 달력 앱에 추가해 주세요 알림은 앱 설정을 따라요','Import the file in your calendar Reminders depend on app settings','カレンダーに追加してください。通知はアプリ設定によります')}</p></details>
 {!plans.saved&&<p role="alert">{L('기기 저장 실패','Storage unavailable','保存できません')}</p>}
 </div>
}
export function EventTools({item:a,plans}:{item:Activity;plans:ReturnType<typeof usePlans>}){
 const selected=plans.ids.includes(a.id)
 return <div className="line70 event70">
 {Number.isFinite(time(a))&&<small>{new Date(time(a)).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})} {Intl.DateTimeFormat().resolvedOptions().timeZone}</small>}
 <button type="button" aria-pressed={selected} onClick={()=>plans.toggle(a.id)}>{selected?L('찜 해제','Unsave','解除'):L('일정 찜','Save date','保存')}</button>
 {!['cancelled','postponed'].includes(a.status)&&<a href={google(a)} target="_blank" rel="noreferrer">Google Calendar</a>}
 </div>
}
