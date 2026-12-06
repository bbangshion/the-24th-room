import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { calendarMonth, dateText, shiftMonth, useToday, validDay } from '../../app/dates'
import { ActivityLine } from '../../components/Cards'
import { Empty, FeedNote, SectionTitle, Select } from '../../components/ui'
import { eventLabels, members } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import { anniversariesAt } from './scheduleModel'

const weekdays=['일','월','화','수','목','금','토']
function fields(day:string) {return {year:Number(day.slice(0,4)),month:Number(day.slice(5,7))}}
export default function Schedule({initial}:{initial:string|null}) {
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
  return <section className="schedule" aria-label="공식 일정 캘린더">
    <div className="calendar-toolbar"><div className="inline-actions">
      <button type="button" className="icon-button" onClick={()=>shift(-1)} aria-label="이전 달"><ChevronLeft size={19} aria-hidden/></button>
      <h2 aria-live="polite">{monthKey.replace('-',' / ')}</h2>
      <button type="button" className="icon-button" onClick={()=>shift(1)} aria-label="다음 달"><ChevronRight size={19} aria-hidden/></button>
    </div><div className="inline-actions"><button type="button" className="button outline" onClick={()=>{setView(fields(today));setDay(today)}}>오늘</button>
      <Select label="일정 분류" value={filter} onChange={setFilter} choices={[["all","전체"],...Object.entries(eventLabels)]}/></div></div>
    <div className="calendar">
      {weekdays.map(name=><span className="weekday" key={name}>{name}</span>)}
      {calendarMonth(view.year,view.month).map((date,index)=>{
        const events=date?rows.filter(item=>item.date===date):[]
        return date?<button type="button" key={date} aria-label={`${date} 일정 ${events.length}개`} data-today={date===today||undefined} aria-pressed={date===day} onClick={()=>setDay(day===date?'':date)} className="calendar-cell">
          <strong>{Number(date.slice(8))}</strong>{events.length>0&&<><span className="calendar-dot" aria-hidden/><small>{events[0].title}</small>{events.length>1&&<span className="calendar-more">+{events.length-1}</span>}</>}
        </button>:<span className="calendar-cell vacant" key={`cell-${index}`} aria-hidden="true"/>
      })}
    </div>
    <FeedNote fallback={feed.status==='fallback'}/>
    <div className="schedule-list"><SectionTitle tag="SCHEDULE" title={day?`${dateText(day)} 일정`:`${view.month}월 전체 일정`}>
      {day&&<button type="button" className="button outline" onClick={()=>setDay('')}>이달 일정 모두 보기</button>}</SectionTitle>
      {active.length?<div className="activity-list">{active.map(item=><ActivityLine item={item} key={item.id}/>)}</div>:<Empty>이 기간에 수록된 일정이 없어요</Empty>}
    </div>
  </section>
}
