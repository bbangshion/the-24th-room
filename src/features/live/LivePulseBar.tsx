import './liveCopy'
import './live.css'
import { ArrowUpRight } from 'lucide-react'
import { kstTimestamp, useToday } from '../../app/dates'
import { href } from '../../app/routes'
import { observe } from '../../data/archiveLive'
import { t, useLocale } from '../../i18n/locale'
import { useLiveArchive } from './useLiveArchive'

export default function LivePulseBar() {
  const locale=useLocale()
  const today=useToday()
  const {value,retained}=useLiveArchive('home')
  const feed=value?.kind==='home'?value:null
  const format=(count:number)=>new Intl.NumberFormat(locale).format(count)
  const additions=feed?.data.additions
  const views=observe(feed?.observations?.videos??null,Date.now())
  const music=observe(feed?.observations?.music??null,Date.now())
  const latestTrack=music.status==='available'?[...music.value].sort((a,b)=>b.at.localeCompare(a.at))[0]:null
  const stale=(at:string)=>retained || Date.now()>Date.parse(at)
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
          <time dateTime={views.observedAt}>{stale(views.freshUntil)?t('최근 확인 값')+' · ':''}{kstTimestamp(views.observedAt)}</time>
        </>:<span className="live-muted">{t('수집 확인 중')}</span>}
      </article>
      <article><h3>{t('음원 관측')}</h3>
        {latestTrack?<><a className="pulse-track" href={latestTrack.source} target="_blank" rel="noopener noreferrer">
          <span>{latestTrack.title} · {latestTrack.publisher}</span>
          <strong className="live-number">{t(latestTrack.unit==='rank'?'순위 {0}위':'재생 {0}회',format(latestTrack.value))}</strong>
        </a><time dateTime={latestTrack.at}>{kstTimestamp(latestTrack.at)}</time></>:<span className="live-muted">{t('수집 확인 중')}</span>}
      </article>
    </div>
  </section>
}
