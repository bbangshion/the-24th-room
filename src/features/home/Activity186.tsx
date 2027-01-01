import { homeLabel } from './homeLabel'
import {useMemo, useState} from 'react'
import {CalendarDays,Play} from 'lucide-react'
import {dateText} from '../../app/dates'
import {href} from '../../app/routes'
import {ActivityLine} from '../../components/Cards'
import {Empty, SectionTitle, TextLink} from '../../components/ui'
import {useFeed} from '../../data/DataSyncService'
import type {Activity, Video} from '../../data/model'
import {t, useLocale} from '../../i18n/locale'
import {recordText} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {programs} from '../archive/programCalendar'
import {onThisDay186, recent186, type RecentRow} from '../archive/activity186'

function Row({row}:{row:RecentRow}) {
  if (!('video' in row)) return <ActivityLine item={row} formatLabel={homeLabel}/>
  const signal=row.video.kind==='signal'
  const label=signal?'SIGNAL':L('공식 영상','Official video','公式動画')
  const title=recordText(row.video.title.split(/\s*[|｜]\s*(?:EN\b|SIGNAL\b|tripleS 트리플에스)/i)[0]) || label
  return <article className="activity-line clip186">
    <time dateTime={row.date}>{dateText(row.date)}{row.time && <small>{row.time} KST</small>}</time>
    <div className="activity-body"><span className="meta-label">{label}</span>
      <h3><a href={href('media','all',{video:row.video.id})}>{homeLabel(title)}</a></h3>
    </div>
    <a className="text-link" href={href('home','day',{date:row.date,view:'official'})}
      aria-label={dateText(row.date)+' '+L('공식 영상 모아보기','Official videos','公式動画一覧')}>
      <Play aria-hidden size={13}/><span>{L('이날 영상','Videos','動画一覧')}</span>
    </a>
  </article>
}

export function Recent186({events,videos,stamp}:{events:Activity[];videos:Video[];stamp:string}) {
  const locale=useLocale()
  const [take,setTake]=useState(5)
  const rows=useMemo(()=>{
    const {base,featured,live,air,fans}=programs(locale,events)
    const verified=fans.filter(row=>/^https:\/\/(?:hellolive\.tv|jumpupent\.com|www\.sonymusic\.co\.jp|link\.withmuu\.com)\//.test(row.source))
      .map(row=>({...row,
        title:row.title.replace(/대면 영상통화(?: 팬사인회)?/,'대면 및 영상통화 팬사인회').replace(/ 영상통화$/,' 영상통화 팬사인회'),
        detail:row.detail?.split(/(?:^| \/ )(?:응모|Entry|応募) \d+/)[0] || undefined}))
    return recent186([...base,...featured,...live,...air,...verified],videos,stamp)
  },[events,videos,stamp,locale])
  return <div className="recent186">
    <SectionTitle tag="TIMELINE" title={t('최근 활동')}>
      <TextLink href={href('archive','schedule')}><CalendarDays aria-hidden size={14}/>{t('전체 일정')}</TextLink>
    </SectionTitle>
    {rows.length ? <div id="history186" className="activity-list">{rows.slice(0,take).map(row=><Row key={row.id} row={row}/>)}</div>:
      <Empty>{t('이 날짜까지 확인된 활동이 없어요')}</Empty>}
    {rows.length>5&&<div className="more186">
      {take>5&&<button className="text-link" type="button" aria-controls="history186" onClick={()=>{
        setTake(5)
        document.querySelector<HTMLAnchorElement>('.recent186 .section-heading a')?.focus()
      }}>{L('접기','Collapse','閉じる')}</button>}
      {rows.length>take&&<button className="text-link" type="button" aria-controls="history186"
        onClick={()=>setTake(n=>n+10)}>{L('활동 더 보기','More activity','活動をもっと見る')}</button>}
    </div>}
  </div>
}

export function OnThisDay186({events,stamp}:{events:Activity[];stamp:string}) {
  // Life already subscribes to the video archive on scroll. Reuse the same store.
  const {value}=useFeed('videos')
  const rows=useMemo(()=>onThisDay186(events,value.items,stamp),[events,value,stamp])
  return rows.length ? <div className="activity-list">{rows.map(row=><Row key={row.id} row={row}/>)}</div>:
    <Empty>{t('이날의 기록은 아직 찾고 있어요')}</Empty>
}
