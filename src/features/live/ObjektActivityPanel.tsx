import {Source183} from '../../components/Sources183'
import ObjektMinute from './ObjektMinute'
import { useState } from 'react'
import { kstTimestamp } from '../../app/dates'
import { href } from '../../app/routes'
import { activityMetrics, activityPeriods, latestActivity, periodMs, stepMs } from '../../data/archivePulse'
import type { ActivityMetric, ActivityPeriod, ObjektActivity } from '../../data/archivePulse'
import { t, useLocale } from '../../i18n/locale'
import { nameFor } from '../../i18n/records'
import { useArchivePulse } from './useArchivePulse'
import { useMinute } from '../pulse15/feed'
import { age204 } from './readingAge204'

const labels = { minted:'민팅',sent:'전송',spun:'스핀' } as const
const intervals = { '24h':'24시간','7d':'7일','30d':'30일' } as const

export default function ObjektActivityPanel({origin,backup}:{origin?:string;backup?:ObjektActivity|null}) {
  const live = useArchivePulse(origin)
  const [period,setPeriod] = useState<ActivityPeriod>('24h')
  const [metric,setMetric] = useState<ActivityMetric>('minted')
  const tick=useMinute()
  const activity = latestActivity(live?.objekt, backup, Math.max(tick,Date.now()))
  return <>
    <ObjektMinute origin={origin} backup={activity}/>
    <section className="objekt-activity" aria-labelledby="objekt-activity-title">
    <header className="objekt-activity-heading">
      <h3 id="objekt-activity-title">{t('Objekt 활동 통계')}</h3>
      {activity&&<Source183 url={activity.source} label={t('원장 출처')+' '+activity.chain} group="Objekt"/>}
    </header>
    <div className="pulse-choice" role="group" aria-label={t('활동 집계 기간')}>
      {activityPeriods.map(id=><button type="button" key={id} onClick={()=>setPeriod(id)} aria-pressed={period===id}>{t(intervals[id])}</button>)}
    </div>
    {activity ? <ActivityDetails activity={activity} period={period} metric={metric} choose={setMetric}/> :
      <p className="live-muted">{t('현재 체인의 활동 자료를 확인 중이에요')}</p>}
    </section>
  </>
}

function ActivityDetails({activity,period,metric,choose}:{
  activity:ObjektActivity;period:ActivityPeriod;metric:ActivityMetric;choose:(value:ActivityMetric)=>void
}) {
  const locale = useLocale()
  const number = new Intl.NumberFormat(locale)
  const percent = new Intl.NumberFormat(locale,{style:'percent',signDisplay:'exceptZero',maximumFractionDigits:1})
  const window = activity.windows.find(row=>row.period===period)
  const through = Date.parse(activity.through)
  const from = through-periodMs(period)
  const stale = age204('activity',activity.through,Date.now())!=='recent'
  if (!window) return <p className="live-muted">{t('이 기간의 집계가 아직 확인되지 않았어요')}</p>
  const selected = window.totals[metric]===null ? activityMetrics.find(id=>window.totals[id]!==null)??metric : metric
  const buckets = window.buckets.map(row=>row[selected])
  const peak = Math.max(1,...buckets.filter((n):n is number=>n!==null))
  const compare = window.previous
  const ranked = window.members.filter(row=>(row.counts[selected]??0)>0)
    .sort((left,right)=>(right.counts[selected]??0)-(left.counts[selected]??0)||left.id.localeCompare(right.id))
  const rankedSeasons = window.seasons.filter(row=>(row.counts[selected]??0)>0)
    .sort((left,right)=>(right.counts[selected]??0)-(left.counts[selected]??0)||left.name.localeCompare(right.name))
  const recent=activity.chain==='base'?[]:activity.recent.filter(row=>row.metric===selected && Date.parse(row.at)>=from)
    .sort((left,right)=>right.at.localeCompare(left.at)).slice(0,6)
  return <>
    <div className="objekt-activity-figures" role="group" aria-label={t('활동 종류')}>
      {activityMetrics.map(id=>{
        const total = window.totals[id]
        const prior = compare?.[id]
        return <button type="button" key={id} onClick={()=>choose(id)} disabled={total===null} aria-pressed={selected===id}>
          <span>{t(labels[id])}</span>
          <strong className="live-number">{total===null?'—':number.format(total)}</strong>
          {total!==null && prior!==undefined && prior!==null && prior>0&&
            <small className="live-number">{t('직전 기간 대비')} {percent.format((total-prior)/prior)}</small>}
        </button>
      })}
    </div>
    <figure className="objekt-timeline">
      <figcaption><strong>{t(labels[selected])} {t(intervals[period])}</strong>
        <time dateTime={activity.through}>{stale?t('최근 확인 값')+' ':''}{kstTimestamp(activity.through)}</time>
      </figcaption>
      <div className="objekt-buckets" aria-hidden="true" style={{gridTemplateColumns:'repeat('+buckets.length+',minmax(0,1fr))'}}>
        {buckets.map((units,index)=><span key={index} style={units===null?{height:'100%',opacity:.4,background:'repeating-linear-gradient(135deg,transparent 0 4px,var(--line-strong) 4px 6px)'}:{height:(units/peak*100)+'%'}}
          title={kstTimestamp(new Date(from+index*stepMs(period)).toISOString())+' '+(units===null?'—':number.format(units))}/>)}
      </div>
      {buckets.includes(null)&&<p className="live-muted">{locale==='ko'?'빗금은 집계되지 않은 시간이에요':locale==='ja'?'斜線は未集計の時間です':'Hatching marks missing intervals'}</p>}
      <div className="objekt-time-labels"  aria-hidden="true"><span>{kstTimestamp(new Date(from).toISOString())}</span><span>{kstTimestamp(activity.through)}</span></div>
      <details className="objekt-hourly"><summary>{t('구간별 수치')}</summary>
        <ol>{buckets.map((units,index)=><li key={index}><time dateTime={new Date(from+index*stepMs(period)).toISOString()}>
          {kstTimestamp(new Date(from+index*stepMs(period)).toISOString())}</time><span className="live-number">{units===null?'—':number.format(units)}</span></li>)}</ol>
      </details>
    </figure>
    <div className="tracker-columns objekt-ranks">
      <section><h4>{t('멤버별 활동량')}</h4>
        {ranked.length>0?<ol>{ranked.map(row=><li key={row.id}><a href={href('members',row.id)}>{row.id} {nameFor(row.id)}</a>
          <span className="live-number">{number.format(row.counts[selected]??0)}</span></li>)}</ol>:
          <p className="live-muted">{t('확인된 멤버별 활동 집계가 없어요')}</p>}
      </section>
      <section><h4>{t('시즌별 활동량')}</h4>
        {rankedSeasons.length>0?<ol>{rankedSeasons.map(row=><li key={row.name}><a href={href('objekt','catalog',{season:row.name})}>{row.name}</a>
          <span className="live-number">{number.format(row.counts[selected]??0)}</span></li>)}</ol>:
          <p className="live-muted">{t('확인된 시즌별 활동 집계가 없어요')}</p>}
      </section>
      {recent.length>0&&<section><h4>{t('최근 활동')}</h4><ol>{recent.map(row=><li key={row.id}>
        <a href={href('objekt','catalog',{q:row.label})}>{row.label}</a>
        <time dateTime={row.at}>{kstTimestamp(row.at)}</time><span className="live-number">{number.format(row.units)}</span>
      </li>)}</ol></section>}
    </div>
  </>
}
