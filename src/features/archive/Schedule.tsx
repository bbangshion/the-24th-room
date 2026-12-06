import { t } from '../../i18n/locale'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { calendarMonth, dateText, shiftMonth, useToday, validDay } from '../../app/dates'
import { ActivityLine } from '../../components/Cards'
import { Empty, FeedNote, SectionTitle, Select } from '../../components/ui'
import { eventLabels, members } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import { anniversariesAt } from './scheduleModel'
import { downloadCalendar } from './calendarExport'
import { activityTitle } from '../../i18n/records'

const weekdays=['일','월','화','수','목','금','토']
function fields(day:string) {return {year:Number(day.slice(0,4)),month:Number(day.slice(5,7))}}
export default function Schedule({initial,activeEvent}:{initial:string|null;activeEvent?:string|null}) {
  const today=useToday()
  const starting=validDay(initial)?initial:today
  const [view,setView]=useState(()=>fields(starting))
  const [day,setDay]=useState(starting)
  const [filter,setFilter]=useState('all')
  const feed=useFeed('latest')
  const monthKey=`${view.year}-${String(view.month).padStart(2,'0')}`
  const rows=useMemo(()=>[...feed.value.events,...anniversariesAt(String(view.year),members)]
    .filter(item=>item.date.startsWith(monthKey)&&(filter==='all'||filter===item.type)).sort((a,b)=>a.date.localeCompare(b.date)),[feed.value.events,view.year,monthKey,filter])
  const active=day?rows.filter(item=>item.date===day):rows
  const shift=(amount:number)=>{setView(shiftMonth(view.year,view.month,amount));setDay('')}
  return <section className="schedule" aria-label={t('공식 일정 캘린더')}>
    <div className="calendar-toolbar"><div className="inline-actions">
      <button type="button" className="icon-button" onClick={()=>shift(-1)} aria-label={t('이전 달')}><ChevronLeft size={19} aria-hidden/></button>
      <h2 aria-live="polite">{monthKey.replace('-',' / ')}</h2>
      <button type="button" className="icon-button" onClick={()=>shift(1)} aria-label={t('다음 달')}><ChevronRight size={19} aria-hidden/></button>
    </div><div className="inline-actions"><button type="button" className="button outline" onClick={()=>{setView(fields(today));setDay(today)}}>{t('오늘')}</button>
      <Select label={t('일정 분류')} value={filter} onChange={setFilter} choices={[["all",t('전체')],...Object.entries(eventLabels)]}/></div></div>
    <div className="calendar">
      {weekdays.map(name=><span className="weekday" key={name}>{t(name)}</span>)}
      {calendarMonth(view.year,view.month).map((date,index)=>{
        const events=date?rows.filter(item=>item.date===date):[]
        return date?<button type="button" key={date} aria-label={t('{0} 일정 {1}개',date,events.length)} data-today={date===today||undefined} aria-pressed={date===day} onClick={()=>setDay(day===date?'':date)} className="calendar-cell">
          <strong>{Number(date.slice(8))}</strong>{events.length>0&&<><span className="calendar-dot" aria-hidden/><small>{activityTitle(events[0])}</small>{events.length>1&&<span className="calendar-more">+{events.length-1}</span>}</>}
        </button>:<span className="calendar-cell vacant" key={`cell-${index}`} aria-hidden="true"/>
      })}
    </div>
    <FeedNote fallback={feed.status==='fallback'}/>
    <div className="schedule-list"><SectionTitle tag="SCHEDULE" title={day?t('{0} 일정',dateText(day)):t('{0}월 전체 일정',view.month)}>
      <div className="inline-actions">{day&&<button type="button" className="button outline" onClick={()=>setDay('')}>{t('이달 일정 모두 보기')}</button>}
        <button type="button" className="button outline" disabled={!active.length} onClick={()=>downloadCalendar(active,day||monthKey)}><Download size={16} aria-hidden/>{t('선택 일정 .ics')}</button>
      </div></SectionTitle>
      {active.length?<div className="activity-list">{active.map(item=><div className="calendar-result" key={item.id} data-current={item.id===activeEvent||undefined}>
        <ActivityLine item={item}/><button className="text-link calendar-export" type="button" aria-label={t('{0} .ics 내려받기',activityTitle(item))}
          onClick={()=>downloadCalendar([item],item.date)}><Download size={14} aria-hidden/>.ics</button>
      </div>)}</div>:<Empty>{t('이 기간에 수록된 일정이 없어요')}</Empty>}
    </div>
  </section>
}
