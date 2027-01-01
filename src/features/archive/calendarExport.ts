import { saveFile } from '../../app/export'
import type { Activity } from '../../data/model'
import { activityTitle, recordText } from '../../i18n/records'
import { t } from '../../i18n/locale'

const encoder=new TextEncoder()
const clean = (text:string) => text.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[;,]/g,character=>`\\${character}`)
const utc = (date: Date) => date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')
function fold(line:string) {
  let bytes=0
  let result=''
  for(const char of line) {
    const size=encoder.encode(char).length
    if(bytes+size>75) {result+='\r\n ';bytes=1}
    bytes+=size
    result+=char
  }
  return result
}
function startFor(item:Activity) {
  const date=item.date.replace(/-/g,'')
  if(item.time && !item.localDate && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.time)) {
    return `DTSTART:${utc(new Date(`${item.date}T${item.time}:00+09:00`))}`
  }
  if(item.time && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.time)) {
    return `DTSTART:${date}T${item.time.replace(':','')}00`
  }
  return `DTSTART;VALUE=DATE:${date}`
}
export function serializeCalendar(rows:Activity[],now=new Date(),alarm=0) {
  const events=[...new Map(rows.map(row=>[row.id,row])).values()]
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//THE 24TH PLATFORM//tripleS Schedule//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH']
  for(const item of events) {
    const parts=[recordText(item.detail),item.localDate ? t('원문에 기록된 현지 일정') : ''].filter(Boolean)
    if(item.status==='postponed')parts.push(t('연기'))
    lines.push('BEGIN:VEVENT',`UID:${encodeURIComponent(item.id)}@24th-archive.bbangshion.github.io`,`DTSTAMP:${utc(now)}`,
      startFor(item),...(item.time&&item.endTime&&item.endTime>item.time&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(item.endTime)?
        [startFor({...item,time:item.endTime}).replace('DTSTART','DTEND')]:[]),`SUMMARY:${clean(activityTitle(item))}`,
      `STATUS:${item.status==='cancelled'?'CANCELLED':item.status==='announced'||item.status==='postponed'?'TENTATIVE':'CONFIRMED'}`)
    if([15,60,1440].includes(alarm)&&item.status!=='cancelled'&&item.status!=='postponed'){
      lines.push('BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT'+alarm+'M','DESCRIPTION:'+clean(activityTitle(item)),'END:VALARM')
    }
    if(parts.length)lines.push(`DESCRIPTION:${clean(parts.join('\n'))}`)
    lines.push(`URL:${item.source.replace(/[\r\n]/g,'')}`,'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n')+'\r\n'
}
export function downloadCalendar(rows:Activity[],suffix:string,alarm=0) {
  if(!rows.length)return
  saveFile(`24TH-PLATFORM-${suffix}.ics`,new Blob([serializeCalendar(rows,new Date(),alarm)],{type:'text/calendar;charset=utf-8'}))
}
