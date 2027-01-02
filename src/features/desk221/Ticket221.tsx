import {useEffect, useMemo, useState} from 'react'
import {ddi, kstTimestamp} from '../../app/dates'
import {href} from '../../app/routes'
import {useFeed} from '../../data/DataSyncService'
import type {Activity} from '../../data/model'
import {useLocale} from '../../i18n/locale'
import {L} from '../../i18n/inline183'
import {useKstMinute} from '../archive/activity186'
import {downloadCalendar} from '../archive/calendarExport'
import {portrait} from '../os/common'
import {nameFor} from '../../i18n/records'
import {
  activeTicket, clockOf, elapsed, eventName, eventNote, eventTime, feedKey, isFansign,
  readCalendar, readNotes, statusLabel, ticketIndex, ticketKey, windowsFor, zoneOf,
  type TicketMemo
} from './ticketModel221'
import './ticket221.css'

const category=(event:Activity)=>isFansign(event)
  ? L('팬사인회와 특전회','Fansigns & benefits','サイン会と特典会')
  : L('공연','Concerts','公演')
const closeTime=(event:Activity)=>[event.date,clockOf(event),clockOf(event)&&zoneOf(event)].filter(Boolean).join(' ')

function prepFor(event:Activity){
  const call=event.id.startsWith('fs-call-')
  return [
    ['entry',isFansign(event)?L('응모 결과 확인','Check the draw result','当落確認'):L('예매 내역 확인','Review the booking','予約内容の確認')],
    ['proof',L('본인 확인 서류 준비','Prepare identification','本人確認書類の準備')],
    ['route',call?L('통화 앱과 연결 확인','Test the call app','通話アプリの接続確認'):L('이동 경로와 접수 시간 확인','Check travel and admission times','経路と受付時刻の確認')],
    ['extra',isFansign(event)?L('꼭 전하고 싶은 한마디','Choose what to say','伝えたい言葉を考える'):L('응원봉과 배터리 챙기기','Pack light stick and batteries','ペンライトと電池の準備')]
  ]
}

function Pass({event,today}:{event:Activity;today:string}){
  const usable=activeTicket(event)
  const detail=eventNote(event)
  const date=event.date.split('-')
  return <article className="tkPass" data-event={event.id}>
    <div className="tkPrint">
      <div className="tkTop"><span>tripleS　/　{category(event)}</span><span>{statusLabel(event)}</span></div>
      <h2>{eventName(event)}</h2>
      <div className="tkDate"><time dateTime={event.date}>{event.date}</time><span>{eventTime(event)}</span></div>
      {detail&&<p>{detail}</p>}
      {event.members.length>0&&<div className="tkFaces" aria-label={L('참여 멤버','Participants','参加メンバー')}>
        {event.members.map(id=><a key={id} href={href('members',id)} title={nameFor(id)}><img src={portrait(id)} alt={nameFor(id)}/></a>)}
      </div>}
      <div className="tkLinks">
        <a href={event.source} target="_blank" rel="noreferrer">{L('안내 원문','Source','案内原文')}</a>
        <a href={href('archive','schedule',{date:event.date,event:event.id})}>{L('이날 일정','Day schedule','この日の予定')}</a>
        {usable&&<button type="button" onClick={()=>downloadCalendar([event],event.date)}>{L('캘린더에 저장','Save to calendar','カレンダーに保存')}</button>}
      </div>
    </div>
    <div className="tkStub">
      <small>WAV TICKET</small>
      <strong>{usable?ddi(today,event.date):statusLabel(event)}</strong>
      <span>{date[1]} / {date[2]}</span>
      <small>{L('개인 기록용','Personal record','個人記録用')}</small>
    </div>
  </article>
}

function EntryDates({event,periods,stamp}:{event:Activity;periods:ReturnType<typeof windowsFor>;stamp:string}){
  if(!activeTicket(event))return null
  return <section className="tkWindows">
    <h3>{isFansign(event)?L('응모 기간','Entry periods','応募期間'):L('예매 안내','Booking','チケット情報')}</h3>
    {periods.length?periods.map(({open,close,round})=>{
      const closed=elapsed(close,stamp)
      const state=closed?L('마감','Closed','締切済み'):!open?L('마감 예정','Deadline','締切予定'):
        elapsed(open,stamp)?L('응모 중','Open','受付中'):L('시작 전','Upcoming','受付前')
      return <div className="tkWindow" data-closed={closed} key={close.id}>
        <strong>{L(round+'차','Round '+round,'第'+round+'次')}　{state}</strong>
        <div>{open&&<span>{closeTime(open)}　{L('시작','Opens','開始')}</span>}
          <span>{closeTime(close)}　{L('마감','Closes','締切')}</span></div>
        {!closed&&<button type="button" onClick={()=>downloadCalendar([close],close.date+'-entry',60)}>
          {L('마감 일정 저장','Save deadline','締切を保存')}</button>}
      </div>
    }):<p>{L('수록된 마감 시각이 없어요','No deadline on file','締切時刻の記載はありません')}　<a target="_blank" rel="noreferrer" href={event.source}>{L('원문 확인','Check the source','原文を確認')}</a></p>}
  </section>
}

export default function Ticket221(){
  const locale=useLocale()
  const stamp=useKstMinute()
  const today=stamp.slice(0,10)
  const feed=useFeed('latest')
  const [cached]=useState(readCalendar)
  const [offline,setOffline]=useState(()=>!navigator.onLine)
  const [notes,setNotes]=useState(readNotes)
  const [failed,setFailed]=useState(false)
  const [when,setWhen]=useState<'next'|'past'|'mine'>('next')
  const [filter,setFilter]=useState('all')
  const [selected,select]=useState('')
  const latest=feed.status==='fallback'&&cached?cached:feed.value
  const retained=offline||feed.status!=='live'||latest.sources.some(s=>s.status==='retained'&&/공식 일정|official schedule/i.test(s.label))
  useEffect(()=>{
    if(feed.status==='live'){
      try{localStorage.setItem(feedKey,JSON.stringify(feed.value))}catch{/* The built-in schedule remains usable */}
    }
  },[feed.status,feed.value])
  useEffect(()=>{
    const update=()=>setOffline(!navigator.onLine)
    const sync=(event:StorageEvent)=>{if(!failed&&(!event.key||event.key===ticketKey))setNotes(readNotes())}
    window.addEventListener('online',update)
    window.addEventListener('offline',update)
    window.addEventListener('storage',sync)
    return ()=>{
      window.removeEventListener('online',update)
      window.removeEventListener('offline',update)
      window.removeEventListener('storage',sync)
    }
  },[failed])
  const {events,bySource}=useMemo(()=>ticketIndex(locale,latest.events),[locale,latest.events])
  const hasMemo=(id:string)=>Object.hasOwn(notes,id)
  const next=events.filter(x=>x.date>=today&&activeTicket(x))
  const past=events.filter(x=>x.date<today||!activeTicket(x)).reverse()
  const mine=[...next,...past].filter(x=>hasMemo(x.id))
  const groups={next,past,mine}
  const visible=groups[when].filter(x=>filter==='all'||(filter==='fans')===isFansign(x))
  const current=visible.find(x=>x.id===selected)??visible[0]
  const periods=current?windowsFor(current,bySource):[]
  const notice=next.flatMap(event=>windowsFor(event,bySource).filter(({close})=>!elapsed(close,stamp))
    .map(({close})=>({close,event}))).sort((a,b)=>closeTime(a.close).localeCompare(closeTime(b.close)))[0]
  const prep=current?prepFor(current):[]
  const memo:TicketMemo=current&&hasMemo(current.id)?notes[current.id]:{note:'',checks:[]}
  function save(value:TicketMemo){
    if(!current)return
    const nextNotes={...notes,[current.id]:value}
    if(!value.note&&!value.checks.length)delete nextNotes[current.id]
    setNotes(nextNotes)
    try{localStorage.setItem(ticketKey,JSON.stringify(nextNotes));setFailed(false)}catch{setFailed(true)}
  }
  const labels={next:L('다가오는 일정','Upcoming','これから'),past:L('지난 일정과 변경','Past & changed','過去と変更'),mine:L('내 기록','My notes','自分の記録')}
  const knownAt=kstTimestamp(latest.syncedAt)?.replaceAll('.','-')
  return <section className="ticket221" lang={locale} aria-label="WAV TICKET">
    <div className="tkToolbar">
      <div className="tkTabs">{(['next','past','mine'] as const).map(key=>
        <button type="button" key={key} data-when={key} aria-pressed={when===key} onClick={()=>{setWhen(key);setFilter('all');select('')}}>
          {labels[key]} <small>{groups[key].length}</small>
        </button>)}</div>
      <select aria-label={L('행사 종류','Event type','種類')} value={filter} onChange={e=>{setFilter(e.target.value);select('')}}>
        <option value="all">{L('전체','All events','すべて')}</option>
        <option value="tour">{L('공연','Concerts','公演')}</option>
        <option value="fans">{L('팬사인회와 특전회','Fansigns & benefits','サイン会と特典会')}</option>
      </select>
    </div>
    {retained&&<p className="tkFallback" role="status">{L('저장된 일정이에요  변경 사항은 원문에서 확인해 주세요','Saved schedule only  Check the source for changes','保存済みの日程です  変更は原文でご確認ください')}</p>}
    {when==='next'&&notice&&filter!=='tour'&&<button type="button" className="tkAlert" onClick={()=>{select(notice.event.id);setFilter('fans')}}>
      <b>{L('가장 가까운 응모 마감','Next entry deadline','次の応募締切')}</b>
      <span>{closeTime(notice.close)}</span>
      <span>{eventName(notice.event)}</span>
    </button>}
    {current?<div className="tkColumns">
      <div className="tkMain">
        <select className="tkPicker" value={current.id} aria-label={L('회차 선택','Choose a session','回を選択')} onChange={e=>select(e.target.value)}>
          {visible.map(row=><option key={row.id} value={row.id}>{row.date} {clockOf(row)} {eventName(row)}</option>)}
        </select>
        <Pass event={current} today={today}/>
        <EntryDates event={current} periods={periods} stamp={stamp}/>
        <div className="tkPrep">
          <fieldset>
            <legend>{L('준비물','Checklist','持ち物と準備')}　<small>{memo.checks.length} / {prep.length}</small></legend>
            {prep.map(([key,text])=><label key={key}>
              <input type="checkbox" checked={memo.checks.includes(key)} onChange={e=>save({...memo,checks:e.target.checked?[...memo.checks,key]:memo.checks.filter(v=>v!==key)})}/>
              <span>{text}</span>
            </label>)}
          </fieldset>
          <div>
            <label className="tkNote">{L('좌석과 메모','Seat & notes','座席とメモ')}
              <textarea maxLength={500} rows={4} autoComplete="off" spellCheck={false} value={memo.note}
                placeholder={L('구역과 열 또는 꼭 전하고 싶은 말','Section and row, or a message to remember','座席や伝えたいこと')}
                onChange={e=>save({...memo,note:e.target.value})}/>
            </label>
            <small role="status">{failed?L('저장할 수 없어 이 화면에서만 유지돼요','Storage unavailable  Changes are temporary','保存できないため、この画面のみで有効です'):
              L('체크와 메모는 이 브라우저에만 저장돼요','Notes and checks stay in this browser','チェックとメモはこのブラウザだけに保存されます')}</small>
          </div>
        </div>
      </div>
      <aside className="tkList" aria-label={labels[when]}>
        {visible.map(row=><button type="button" key={row.id} data-event={row.id} aria-pressed={row.id===current.id} onClick={()=>select(row.id)}>
          <time dateTime={row.date}>{row.date}<small>{clockOf(row)?clockOf(row)+' '+zoneOf(row):L('시간 미기재','Time not listed','時刻未記載')}</small></time>
          <span>{eventName(row)}<small>{!activeTicket(row)?statusLabel(row):category(row)}{hasMemo(row.id)&&'　'+labels.mine}</small></span>
        </button>)}
      </aside>
    </div>:<div className="tkEmpty">
      <p>{when==='mine'&&filter==='all'?L('회차에 체크하거나 메모를 남기면 여기에 모여요','Check an item or add a note to keep the session here','チェックかメモを入れた回がここに並びます'):
        L('이 조건으로 수록된 일정이 없어요','No matching dates on file','該当する日程がありません')}</p>
      <a href={href('archive','schedule')}>{L('전체 일정 보기','Full calendar','日程一覧')}</a>
    </div>}
    <footer className="tkFooter"><span>{L('일부 공연과 팬사인회를 담았어요  날짜 차이는 한국 시간 기준이에요','Selected shows and fan events  Day counts use the Korean calendar','一部の公演と特典会を掲載  日数は韓国時間基準です')}</span>
      {knownAt&&<span>{L('일정 자료','Schedule data','日程データ')}　{knownAt}</span>}
    </footer>
  </section>
}
