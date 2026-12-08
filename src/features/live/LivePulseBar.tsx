import './liveCopy'
import './live.css'
import { ArrowUpRight } from 'lucide-react'
import { kstTimestamp, useToday } from '../../app/dates'
import { href } from '../../app/routes'
import { observe } from '../../data/archiveLive'
import { liveMeasurement } from '../../data/archivePulse'
import { mergeCharts } from '../../data/pulseSources'
import { t, useLocale } from '../../i18n/locale'
import AppleMusicChart from './AppleMusicChart'
import { useArchivePulse } from './useArchivePulse'
import { useLiveArchive } from './useLiveArchive'

export default function LivePulseBar() {
  const locale=useLocale()
  const today=useToday()
  const {value,retained}=useLiveArchive('home')
  const feed=value?.kind==='home'?value:null
  const pulse=useArchivePulse(feed?.pulseBase)
  const format=(count:number)=>new Intl.NumberFormat(locale).format(count)
  const additions=feed?.data.additions
  const fast=liveMeasurement(pulse?.videos,Date.now())
  const slow=liveMeasurement(feed?.observations?.videos,Date.now())
  const latestViews=fast&&(!slow||fast.at>=slow.at)?fast:slow
  const views=observe(latestViews,Date.now())
  const charts=mergeCharts(feed?.appleCharts??null,pulse?.charts?.charts??[])
  const music=observe(feed?.observations?.music??null,Date.now())
  const latestTrack=music.status==='available'?[...music.value].sort((a,b)=>b.at.localeCompare(a.at))[0]:null
  const stale=views.status==='available' && (latestViews===fast?Date.now()-Date.parse(views.observedAt)>150_000:
    retained||Date.now()>Date.parse(views.freshUntil))
  return <section className="live-pulse" aria-labelledby="live-pulse-title">
    <header className="live-region-header"><div><span className="eyebrow">{t('아카이브 관측')}</span><h2 id="live-pulse-title">LIVE PULSE</h2></div>
      <a href={href('objekt','live')} className="text-link">{t('발행·민팅')}<ArrowUpRight size={15} aria-hidden/></a>
    </header>
    <div className="pulse-readings">
      <article><h3>{t('오늘 추가')}</h3>
        {additions?.day===today?<><strong className="live-number">{format(additions.total)}</strong>
          <time dateTime={additions.day}>{additions.day} KST</time></>:<span className="live-muted">{t('수집 확인 중')}</span>}
      </article>
      <article><h3>{t('공식 MV 조회수')}</h3>
        {views.status==='available'?<>
          <ul>{views.value.slice(0,3).map(row=><li key={row.id}><a href={'https://www.youtube.com/watch?v='+row.id}
            target="_blank" rel="noopener noreferrer">{row.title}<strong className="live-number">{format(row.views)}</strong></a></li>)}</ul>
          <time dateTime={views.observedAt}>{stale?t('최근 확인 값')+' · ':t('확인 시각')+' · '}{kstTimestamp(views.observedAt)}</time>
        </>:<span className="live-muted">{t('수집 확인 중')}</span>}
      </article>
      <article><AppleMusicChart snapshot={charts}/>
        {latestTrack?<><a className="pulse-track" href={latestTrack.source} target="_blank" rel="noopener noreferrer">
          <span>{latestTrack.title} · {latestTrack.publisher}</span>
          <strong className="live-number">{t(latestTrack.unit==='rank'?'순위 {0}위':'재생 {0}회',format(latestTrack.value))}</strong>
        </a><time dateTime={latestTrack.at}>{kstTimestamp(latestTrack.at)}</time></>:null}
      </article>
    </div>
  </section>
}
