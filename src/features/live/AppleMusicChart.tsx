import { homeLabel } from '../home/homeLabel'
import {lang} from '../pulse15/renders'
import { useState } from 'react'
import { kstTimestamp } from '../../app/dates'
import { chartRegions, usableCharts } from '../../data/archivePulse'
import type { ChartRegion, ChartSnapshot } from '../../data/archivePulse'
import {recordText} from '../../i18n/records'
import { t } from '../../i18n/locale'

const storefront = {kr:'한국',jp:'일본',us:'미국'} as const

export default function AppleMusicChart({snapshot}:{snapshot:ChartSnapshot|null}) {
  const [choice,setRegion] = useState<ChartRegion|null>(null)
  const charts = usableCharts(snapshot,Date.now())
  const region = choice??chartRegions.find(id=>charts.some(chart=>chart.region===id))??'kr'
  const chart = charts.find(row=>row.region===region)
  return <>
    <h3>Apple Music Top 100</h3>
    <div className="pulse-choice" role="group" aria-label={t('차트 국가')}>
      {chartRegions.map(id=><button type="button" key={id} aria-pressed={region===id} onClick={()=>setRegion(id)}>
        {t(storefront[id])}
      </button>)}
    </div>
    {chart ? <>
      {chart.tracks.length ? <ol className="apple-track-list">{chart.tracks.map(track=>
        <li key={track.id}><a href={track.url} target="_blank" rel="noopener noreferrer">
          <span className="live-number chart-rank">{track.rank}</span>
          <span><strong>{homeLabel(recordText(track.name))}</strong><small>{homeLabel(recordText(track.artist))}</small></span>
        </a></li>)}</ol> : <span className="live-muted">{t('이번 Top 100에 진입한 tripleS 곡이 없어요')}</span>}
      <time dateTime={chart.publishedAt}>{t('차트 발표')} {kstTimestamp(chart.publishedAt)}</time>
      <time dateTime={chart.checkedAt}>{lang('마지막 확인','Last checked','最終確認')} {kstTimestamp(chart.checkedAt)}
        {Date.now()-Date.parse(chart.checkedAt)>180000 && <span className="homeChartDelay">{lang('갱신 지연','Delayed','更新遅延')}</span>}
      </time>
    </> : <span className="live-muted">{t('차트 확인 중')}</span>}
  </>
}
