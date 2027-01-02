import '../features/haus/entry.css'
import { t, useLocale } from '../i18n/locale'
import { useUpdateClock2204 } from './updateClock2204'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { href } from '../app/routes'
import type { Section } from '../app/routes'
import { navigation } from '../app/navigation'
import { useFeed } from '../data/DataSyncService'
import { kstTimestamp } from '../app/dates'

// Entry indicators share the portal chunk. A link is available even before it arrives.
const HausIndicator = lazy(() => import('../features/haus/Entry'))
export function HausDoor({ desktop=false,active=false }:{ desktop?:boolean;active?:boolean }) {
  return <a aria-current={active?'page':undefined} className={desktop?'hausTop':'hausDock'} href="#/home/haus/lobby">
    <i><Suspense fallback={null}><HausIndicator showSeal={!desktop}/></Suspense></i>
    <span>HAUS</span>
  </a>
}

const bottom = [
  ['home','홈'],['archive','아카이브'],['media','미디어'],['my','MY WAV'],
] as const

export function MobileNavigation({ section }: { section:Section|'haus' }) {
  return <nav className="mobile-dock" aria-label={t('모바일 주 메뉴')}>
    {bottom.flatMap(([id,label],i)=>{
      const Icon = navigation.find(item=>item.id===id)!.icon
      return [i===2?<HausDoor key='haus' active={section==='haus'}/>:null,<a key={id} href={href(id)} aria-current={id===section?'page':undefined}><Icon size={19} strokeWidth={1.65} aria-hidden/><span>{t(label)}</span></a>]
    })}
  </nav>
}

const clocks={
  ko:{archive:'아카이브',mv:'MV 조회수',chart:'차트 발표',track:'음원 지표'},
  en:{archive:'Archive',mv:'MV views',chart:'Chart release',track:'Music stats'},
  ja:{archive:'アーカイブ',mv:'MV再生数',chart:'チャート発表',track:'音楽指標'},
}

export function LastUpdated() {
  const { value } = useFeed('latest')
  const labels=clocks[useLocale()]
  const reading=useUpdateClock2204(value.syncedAt)
  const stamp=reading===null?value.syncedAt:reading?.at
  const display=kstTimestamp(stamp)
  const archive=kstTimestamp(value.syncedAt)
  return <div className="last-updated" data-source={reading?.source}
    title={archive && reading && reading.source!=='archive' && Date.parse(value.syncedAt!)<=Date.now()?labels.archive+'  '+archive:undefined}>
    <span>{t('LAST UPDATED')}</span>{' '}
    {reading&&<span>{labels[reading.source]}</span>}{' '}
    {display ? <time dateTime={stamp}>{display}</time> : <span>{t('동기화 시각 미확인')}</span>}
  </div>
}

export function ScrollProgress() {
  const bar = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let frame = 0
    function update() {
      frame = 0
      const root = document.scrollingElement
      if (!root || !bar.current) return
      const distance = root.scrollHeight - root.clientHeight
      const ratio = distance > 0 ? Math.max(0, Math.min(root.scrollTop / distance,1)) : 0
      bar.current.style.setProperty('--scroll-ratio',String(ratio))
    }
    const schedule = () => { if (!frame) frame=window.requestAnimationFrame(update) }
    const layout = 'ResizeObserver' in window ? new ResizeObserver(schedule) : undefined
    layout?.observe(document.body)
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule,{passive:true})
    schedule()
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      layout?.disconnect()
      window.removeEventListener('scroll',schedule)
      window.removeEventListener('resize',schedule)
    }
  },[])
  return <div className="scroll-progress" aria-hidden="true"><span ref={bar}/></div>
}
