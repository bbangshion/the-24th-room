import type { Activity } from '../../data/model'
import { fromFeed, object, publicUrl } from '../../data/feedValidation'
import { validDay } from '../../app/dates'
import { registerCopy, type Locale } from '../../i18n/locale'
import { L } from '../../i18n/inline183'
import { activityTitle, recordText } from '../../i18n/records'
import { wording } from '../../i18n/wording.js'
import { programs } from '../archive/programCalendar'

registerCopy({
  '대만대학교 종합체육관 · 타이베이 현지 18:00 · 윤서연, 정혜린, 김유연, 곽연지, 니엔, 마유, 박시온, 설린': [
    'National Taiwan University Sports Center / 18:00 Taipei time / SeoYeon, HyeRin, YooYeon, YeonJi, Nien, Mayu, ShiOn, Sullin',
    '台湾大学総合体育館 / 台北時間 18:00 / ソヨン、ヘリン、ユヨン、ヨンジ、ニエン、マユ、シオン、ソルリン'
  ]
})

export const activeTicket = (event:Activity) => event.status !== 'cancelled' && event.status !== 'postponed'
export const eventName = (event:Activity) => wording(activityTitle(event))
export const clockOf = (event:Activity) => event.time && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(event.time) ? event.time : ''
export const isFansign = (event:Activity) => event.id.startsWith('fs-') || /^jp-(photo|farewell)-/.test(event.id) ||
  (event.type === 'event' && /팬사인회|팬싸|특전회|팬사인|영상통화|fansign|fan sign|サイン会|特典会/i.test(event.title))
export const statusLabel = (event:Activity) => ({
  announced:L('공지','Announced','告知'),
  confirmed:L('확정','Confirmed','確定'),
  postponed:L('연기','Postponed','延期'),
  cancelled:L('취소','Cancelled','中止')
})[event.status]

export const zoneOf = (event:Activity) => event.localDate ? L('현지','Local','現地') : 'KST'
export const eventTime = (event:Activity) => [
  clockOf(event) ? clockOf(event)+(event.endTime?' – '+event.endTime:'') : L('시간 미기재','Time not listed','時刻未記載'),
  clockOf(event)?zoneOf(event):''
].filter(Boolean).join(' ')

export function eventNote(event:Activity) {
  // The calendar may append all entry periods to its description. Our timeline renders them separately.
  const note=recordText(event.detail).replace(/(?:^|\s)(?:응모|Entry|応募)\s+\d+\s+\d{4}-\d{2}-\d{2} .*/u,'').trim()
  return wording(note).replace(/\s*\/\s*$/,'').trim()
}

function order(a:Activity,b:Activity) {
  return a.date.localeCompare(b.date) || (clockOf(a)||'99').localeCompare(clockOf(b)||'99')
}
export function ticketIndex(locale:Locale, input:Activity[]) {
  const {base,live,fans,applications}=programs(locale,input)
  const raw = new Map(input.map(x=>[x.id,x]))
  // Respect feed corrections even if a notice predates the curated entry windows.
  function reviewed(item:Activity) {
    const source = raw.get(item.id)
    return source && (!activeTicket(source) || source.date!==item.date || source.time!==item.time || source.source!==item.source)
      ? source : item
  }
  const events=new Map<string,Activity>()
  for(const item of [...base,...live,...fans]){
    if(item.id==='aura-seoul-stage'||/^(fs-film-|entry-)/.test(item.id))continue
    if(item.type!=='tour'&&!isFansign(item)&&!(item.type==='event'&&/페스티벌|쇼케이스|콘서트|WATERBOMB|FESTA|FESTIVAL|CONCERT|SHOWCASE/i.test(item.title)))continue
    const event=reviewed(item)
    if(validDay(event.date)&&publicUrl(event.source))events.set(event.id,event)
  }
  const bySource=new Map<string,Activity[]>()
  for(const row of applications.map(reviewed).sort(order)){
    if(!activeTicket(row)||!validDay(row.date))continue
    const entries=bySource.get(row.source)??[]
    if(!entries.some(e=>e.id===row.id))entries.push(row)
    bySource.set(row.source,entries)
  }
  return {events:[...events.values()].sort(order),bySource}
}

// Entry IDs encode the round and an opening (0) or closing (1) marker.
// Do not infer a clock from a date-only notice, nor reuse a deadline for a different source.
export function windowsFor(event:Activity, bySource:Map<string,Activity[]>) {
  if(!activeTicket(event)||!isFansign(event))return []
  const entries=bySource.get(event.source)??[]
  return entries.filter(x=>/^entry-fs-.*\d1$/.test(x.id)&&x.date<=event.date).map(close=>{
    const open=entries.find(x=>x.id===close.id.slice(0,-1)+'0'&&order(x,close)<=0)
    return {open,close,round:Number(close.id.match(/-(\d+)1$/)?.[1]??0)+1}
  })
}
export function elapsed(event:Activity,stamp:string) {
  return event.date < stamp.slice(0,10) || (event.date===stamp.slice(0,10) && !event.localDate && !!clockOf(event) && clockOf(event)<=stamp.slice(11))
}

export const ticketKey='24th.ticket221.private'
export const feedKey='24th.ticket221.calendar'
export function readCalendar() {
  try{return fromFeed('latest',JSON.parse(localStorage.getItem(feedKey)??'null'))}
  catch{return undefined}
}
export type TicketMemo={ note:string; checks:string[] }
export type TicketNotes=Record<string,TicketMemo>
export function readNotes():TicketNotes{
  try {
    const data:unknown=JSON.parse(localStorage.getItem(ticketKey)??'null')
    if(!object(data))return {}
    return Object.fromEntries(Object.entries(data).flatMap(([id,entry])=>{
      if(!object(entry)||typeof entry.note!=='string'||!Array.isArray(entry.checks))return []
      return [[id,{note:entry.note.slice(0,500),checks:entry.checks.filter(v=>typeof v==='string')}]]
    }))
  } catch {return {}}
}
