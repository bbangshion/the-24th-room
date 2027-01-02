import { StepLabel205 } from '../StepLabel205'
import { wording } from '../../i18n/wording.js'
import {href} from '../../app/routes'
import './agenda121.css'
import './almanac210.css'
import {useKstMinute,upcoming186} from './activity186'
import {Planner,EventTools,usePlans} from '../wav70/Calendar'
import { programs } from './programCalendar'
import { fanMatch } from './fansigns'
import { t, useLocale } from '../../i18n/locale'
import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { calendarMonth, dateText, ddi, shiftMonth, validDay } from '../../app/dates'
import { ActivityLine } from '../../components/Cards'
import { Empty, FeedNote, SectionTitle, Select } from '../../components/ui'
import { eventLabels, members } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import { anniversariesAt } from './scheduleModel'
import { downloadCalendar } from './calendarExport'
import { special191,units191 } from './tokyo191'
import { optionsForMembers, activityTitle } from '../../i18n/records'

const weekdays=['일','월','화','수','목','금','토']
function fields(day:string) {return {year:Number(day.slice(0,4)),month:Number(day.slice(5,7))}}
export default function Schedule({initial,activeEvent}:{initial:string|null;activeEvent?:string|null}) {
  const stamp=useKstMinute()
  const today=stamp.slice(0,10)
  const plans=usePlans()
  const starting=validDay(initial)?initial:today
  const [view,setView]=useState(()=>fields(starting))
  const [day,selectDate]=useState(starting)
  const [member,selectMember]=useState('')
  const setDay=(date:string)=>{selectDate(date);selectMember('')}
  const [filter,setFilter]=useState('all')
  const locale=useLocale()
  const l=(ko:string,en:string,ja:string)=>({ko,en,ja})[locale]
  const feed=useFeed('latest')
  const {base,featured,fans,live,air,applications,links}=useMemo(()=>programs(locale,feed.value.events),[locale,feed.value.events])
  const extra=filter==='application'?applications:filter==='music-show'?[...base.filter(x=>x.id==='kbs-festival'||x.id==='ena-27-aura'||x.id==='mbc-gayo-2026'),...air]:null
  const fanOnly=['fans','meet','call','film'].includes(filter)
  const dates=[...new Set(fans.filter(row=>!fanOnly||fanMatch(row.id,filter)).map(row=>row.date))]
  const upcoming=dates.filter(d=>d>=today)
  const past=dates.filter(d=>d<today).reverse()
  const jump=(date:string)=>{
    if(!date)return
    if(!fanOnly)setFilter('fans')
    setView(fields(date))
    setDay(date)
  }

  const monthKey=`${view.year}-${String(view.month).padStart(2,'0')}`
  const rows=useMemo(()=>(extra??[...base,...featured,...live,...air,...fans,...anniversariesAt(String(view.year),members)])
    .filter(item=>item.date.startsWith(monthKey)&&(extra||filter==='all'||filter===item.type||fanMatch(item.id,filter))).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'99').localeCompare(b.time||'99')),[extra,air,live,fans,base,featured,view.year,monthKey,filter])
  const selected=day?rows.filter(item=>item.date===day):rows
  const sessions=day?selected.filter(e=>e.type==='event'&&(e.source===special191||e.source===units191)):[]
  const active=member&&sessions.length?sessions.filter(e=>e.members.some(id=>id===member)):selected
  const shift=(amount:number)=>{setView(shiftMonth(view.year,view.month,amount));setDay('')}
  const [more,showMore]=useState(false)
  const next=upcoming186([...base,...featured,...live,...fans,...air],stamp).slice(0,16)
  const monthName=new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(monthKey+'-01T00:00Z'))
  const weekDay=new Intl.DateTimeFormat(locale,{weekday:'short',timeZone:'UTC'})
  return <section className="schedule almanac210" aria-label={t('공식 일정 캘린더')}>
    <div className="month210">
    <div className="calendar-toolbar"><div className="inline-actions">
      <button type="button" className="icon-button" onClick={()=>shift(-1)} aria-label={t('이전 달')}><StepLabel205 action="prev"/></button>
      <h2 aria-live="polite" aria-label={monthKey.replace('-', ' / ')}><em>{monthName}</em> {view.year}</h2>
      <button type="button" className="icon-button" onClick={()=>shift(1)} aria-label={t('다음 달')}><StepLabel205 action="next"/></button>
    </div><div className="inline-actions"><button type="button" className="button outline" onClick={()=>{setView(fields(today));setDay(today)}}>{t('오늘')}</button>
      <Select label={t('일정 분류')} value={filter} onChange={value=>{setFilter(value);setDay('')}} choices={[["all",t('전체')],['application',l('팬싸 응모 시작 마감','Fansign entries','サイン会応募')],['music-show',l('음방 출연 기록','Music show archive','音楽番組記録')],['fans',l('팬싸 전체','Fansigns','サイン会一覧')],['meet',l('대면 팬싸','In person','対面')],['call',l('영상통화 팬싸','Video calls','ビデオ通話')],['film',l('팬싸 직캠 기록','Fancams','ファン撮影')],...Object.entries(eventLabels)]}/></div></div>
    <div className="fan210 inline-actions">
      <button className="button outline" type="button" aria-pressed={fanOnly} onClick={()=>{setFilter(fanOnly?'all':'fans');setDay('')}}>
        {fanOnly?l('전체 일정','All events','全日程'):l('팬싸만 보기','Fansigns only','サイン会のみ')}</button>
      <label className="field" style={{minWidth:0,maxWidth:'100%'}}>
        <span>{l('팬싸 바로가기','Jump to fansign','サイン会へ')}</span>
        <select value={fanOnly&&dates.includes(day)?day:''} onChange={e=>jump(e.target.value)} style={{maxWidth:'100%'}}>
          <option value="">{l('날짜 선택','Choose date','日付を選択')}</option>
          {upcoming.length>0&&<optgroup label={l('오늘부터','From today','今日以降')}>{upcoming.map(d=><option key={d}>{d}</option>)}</optgroup>}
          {past.length>0&&<optgroup label={l('지난 팬싸','Past fansigns','過去のサイン会')}>{past.map(d=><option key={d}>{d}</option>)}</optgroup>}
        </select>
      </label>
    </div>
    {extra&&<label className="field"><span>{l('전체 기간 바로가기','All dates','全期間')} KST</span>
      <select style={{maxWidth:'100%'}} value="" onChange={e=>{const d=e.target.value;if(d){setView(fields(d));setDay(d)}}}>
      <option value="">{l('날짜 선택','Choose date','日付を選択')}</option>
      {[...extra].sort((a,b)=>b.date.localeCompare(a.date)).map(x=><option key={x.id} value={x.date}>{x.date} {wording(x.title)}</option>)}</select></label>}
    {fanOnly&&<p className="meta-label">{l('행사일 기준 일부 일정 수록 제목을 눌러 출처 확인','Selected event dates Open titles for sources','開催日基準 一部掲載 タイトルから出典へ')}</p>}
    <div className="calendar">
      {weekdays.map(name=><span className="weekday" key={name}>{t(name)}</span>)}
      {calendarMonth(view.year,view.month).map((date,index)=>{
        const events=date?rows.filter(item=>item.date===date):[]
        return date?<button type="button" key={date} aria-label={t('{0} 일정 {1}개',date,events.length)} data-today={date===today||undefined} aria-pressed={date===day} onClick={()=>setDay(day===date?'':date)} className="calendar-cell">
          <strong>{Number(date.slice(8))}</strong>{events.length>0&&<><span className="calendar-dot" aria-hidden/><small>{activityTitle(events[0])}</small>{events.length>1&&<span className="calendar-more">+{events.length-1}</span>}</>}
        </button>:<span className="calendar-cell vacant" key={`cell-${index}`} aria-hidden="true"/>
      })}
    </div>
    </div>
    <aside className="upcoming210">
      {next.length>0&&<details className="agenda121" open={initial==null}>
        <summary>{l('다가오는 일정','Coming up','今後の予定')}</summary>
        <div className="nextDates210">
          {next.slice(0,more?next.length:5).map((e,i)=><button key={e.id} type="button" aria-pressed={day===e.date}
            onClick={()=>{setView(fields(e.date));setDay(e.date);setFilter('all')
              requestAnimationFrame(()=>document.querySelector('.schedule-list')?.scrollIntoView({block:'start'}))}}>
            {i===0&&<span className="day210"><span>UP NEXT</span><b>{ddi(today,e.date)}</b></span>}
            <time dateTime={e.date}>{!e.date.startsWith(today.slice(0,4))&&<small>{e.date.slice(0,4)}</small>}{e.date.slice(5).replace('-',' / ')}
              <small>{weekDay.format(new Date(e.date+'T00:00Z'))}</small>
            </time>
            <span className="event210">{activityTitle(e)}{e.time&&<small>{e.time} {e.localDate?l('현지','local','現地'):'KST'}</small>}</span>
          </button>)}
        </div>
        {next.length>5&&<button className="expand210" type="button" aria-expanded={more} onClick={()=>showMore(!more)}>
          {more?l('접기','Show less','閉じる'):l('다가오는 일정 더 보기','More upcoming dates','予定をもっと見る')}
        </button>}
      </details>}
    <Planner plans={plans} all={[...base,...live,...fans,...applications,...air,...anniversariesAt(String(view.year),members),...anniversariesAt(today.slice(0,4),members)]}/>
    </aside>
    <FeedNote fallback={feed.status==='fallback'}/>
    <div className="schedule-list"><SectionTitle tag="SCHEDULE" title={day?t('{0} 일정',dateText(day)):t('{0}월 전체 일정',view.month)}>
      <div className="inline-actions">{day&&<button type="button" className="button outline" onClick={()=>setDay('')}>{t('이달 일정 모두 보기')}</button>}
        <button type="button" className="button outline" disabled={!active.length} onClick={()=>downloadCalendar(active,day||monthKey)}><Download size={16} aria-hidden/>{t('선택 일정 .ics')}</button>
      </div></SectionTitle>
      {sessions.length>0&&<div className="tokyo191">
        <Select label={l('특전회 멤버','Event member','特典会のメンバー')} value={member} onChange={selectMember}
          choices={[[ '',l('전체 멤버','All members','全メンバー') ],...optionsForMembers(locale)]}/>
        <small aria-live="polite">{l('해당 회차','Sessions','対象の回')} {member?active.length:sessions.length} / {sessions.length}</small>
        {fanOnly&&day==='2027-02-13'&&<button type="button" className="button outline" onClick={()=>setFilter('all')}>
          {l('투샷과 배웅회 함께 보기','Include photos & send-off','撮影会とお見送り会も表示')}</button>}
      </div>}
      {active.length?<div className="activity-list">{active.map(item=><div className="calendar-result" key={item.id} data-current={item.id===activeEvent||undefined}>
        <ActivityLine item={item}/>
        <div className="eventActions186">
          {item.stageVideo&&<a className="text-link" href={href('media','all',{video:item.stageVideo})}>{l('공식 무대','Official stage','公式ステージ')}</a>}
          {item.camVideo&&<a className="text-link" href={href('media','all',{video:item.camVideo})}>{l('단체 직캠','Group fancam','グループ直カメラ')}</a>}
          {item.id==='mbc-gayo-2026'&&!item.stageVideo&&<a className="text-link" href="https://program.imbc.com/2026gayo" target="_blank" rel="noreferrer">{l('MBC 프로그램','MBC show page','MBC番組ページ')}</a>}
          {item.id==='wa-2026-12-06-25'&&<a className="text-link" href="https://www.sonymusic.co.jp/artist/tripleS/info/589212" target="_blank" rel="noreferrer">{l('수상 공지','Award notice','受賞のお知らせ')}</a>}
          {links.has(item.id)&&<>
            <a className="text-link" href={links.get(item.id)}>{l('무대 직캠 모아보기','Stage & cams','ステージ・チッケム')}</a>
            <a className="text-link" href={href('media','record',{event:item.id})}>{l('회차 기록','Show record','放送記録')}</a>
          </>}
          <a className="text-link" href={'#/home/haus/mine?panel=rotation&member='+(item.members[0]??'')+'&date='+item.date}>{l('HAUS 기념 액자','HAUS frame','HAUS 記念フレーム')}</a>
          <button className="text-link calendar-export" type="button" aria-label={t('{0} .ics 내려받기',activityTitle(item))}
            onClick={()=>downloadCalendar([item],item.date)}><Download size={14} aria-hidden/>.ics</button>
          <EventTools plans={plans} item={item}/>
        </div>
      </div>)}</div>:<Empty>{t('이 기간에 수록된 일정이 없어요')}</Empty>}
    </div>
  </section>
}
