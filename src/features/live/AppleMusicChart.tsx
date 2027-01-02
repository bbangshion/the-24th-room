import {useShownStamp2204} from '../../components/updateClock2204'
import { homeLabel } from '../home/homeLabel'
import {lang} from '../pulse15/renders'
import { useState, useEffect } from 'react'
import { kstDay, kstTimestamp } from '../../app/dates'
import { chartRegions } from '../../data/archivePulse'
import { coverage2041, chartHistory2041, chartCompare2041 } from './chartState2041'
import './chart2041.css'
import type { ChartRegion, ChartSnapshot, AppleChart } from '../../data/archivePulse'
import {recordText} from '../../i18n/records'
import { t } from '../../i18n/locale'

const storefront = {kr:'한국',jp:'일본',us:'미국'} as const

const key='wav.os.9.chart2041'
function previous(){
  try{
    const raw=localStorage.getItem(key)
    if(raw&&raw.length<480000)return chartHistory2041(JSON.parse(raw),[],Date.now())
  }catch{/* Private mode or corrupt cache */}
  return []
}

function change(current:number,prior?:number){
  if(prior===undefined)return lang('이전 순위 밖','Previously outside Top 100','前回は圏外')
  const n=Math.abs(current-prior)
  return current===prior?lang('순위 유지','Unchanged','変動なし'):current<prior?
    lang(n+'계단 상승','Up '+n,n+'位上昇'):lang(n+'계단 하락','Down '+n,n+'位下落')
}

export default function AppleMusicChart({snapshot}:{snapshot:ChartSnapshot|null}) {
  const [choice,setRegion] = useState<ChartRegion|null>(null)
  const [history,save]=useState<AppleChart[]>(previous)
  const [selection,select]=useState('')
  const now=Date.now()
  const today=kstDay(new Date(now))
  const publication=(at:string)=>kstDay(new Date(at))===today?kstTimestamp(at)?.slice(11):kstTimestamp(at)
  const charts=snapshot?.charts
  const region=choice??chartRegions.find(id=>charts?.some(c=>c.region===id&&coverage2041(c,now)==='ok'))??'kr'
  const raw=charts?.find(row=>row.region===region)
  const status=coverage2041(raw,now)
  const chart=status==='ok'?raw:undefined
  useShownStamp2204('chart',chart?.publishedAt)
  useEffect(()=>{
    if(!charts?.length)return
    const next=chartHistory2041(history,charts,Date.now())
    if(next.length===history.length&&next.every((v,i)=>v===history[i]))return
    save(next)
    try{
      const raw=JSON.stringify(next)
      if(raw.length<480000)localStorage.setItem(key,raw)
    }catch{/* In-memory history is sufficient */}
  },[charts,history,status])
  const {options,otherDay}=chart?chartCompare2041(chart,history,now):{options:[],otherDay:false}
  const prior=options.find(p=>p.publishedAt===selection)??options[0]
  const outside=prior?.tracks.filter(old=>!chart?.tracks.some(t=>t.id===old.id))??[]
  return <>
    <div className="heading207">
      <h3>Apple Music Top 100</h3>
      {chart&&<time dateTime={chart.publishedAt} title={kstTimestamp(chart.publishedAt)}>{lang('발표','Issued','発表')} {publication(chart.publishedAt)}</time>}
    </div>
    <div className="pulse-choice" role="group" aria-label={t('차트 국가')}>
      {chartRegions.map(id=><button type="button" key={id} aria-pressed={region===id} onClick={()=>{setRegion(id);select('')}}>
        {t(storefront[id])}
      </button>)}
    </div>
    {chart&&chart.tracks.length>0&&<span className="chartScope2041">{t(storefront[region])}　{lang('전체 100곡 중 tripleS 수록곡','tripleS in the full Top 100','全100曲中のtripleS楽曲')}</span>}
    {chart ? <>
      {chart.tracks.length ? <ol className="apple-track-list">{chart.tracks.map(track=>
        <li key={track.id}><a href={track.url} target="_blank" rel="noopener noreferrer">
          <span className="live-number chart-rank">{track.rank}</span>
          <span><strong>{homeLabel(recordText(track.name))}</strong><small>{homeLabel(recordText(track.artist))}</small>
          {prior&&<small>{change(track.rank,prior.tracks.find(t=>t.id===track.id)?.rank)}</small>}</span>
        </a></li>)}</ol> : <span className="live-muted">{t('이번 Top 100에 진입한 tripleS 곡이 없어요')}</span>}
      {outside.map(track=><span className="chartScope2041" key={track.id}>{homeLabel(recordText(track.name))}　{lang('이번 순위 밖','Outside Top 100','今回は圏外')}</span>)}
      <time className="chartCheck207" dateTime={chart.checkedAt}><span>{lang('마지막 확인','Last checked','最終確認')}</span> {kstTimestamp(chart.checkedAt)}
        {now-Date.parse(chart.checkedAt)>=180000 && <span className="homeChartDelay">{lang('갱신 지연','Delayed','更新遅延')}</span>}
      </time>
      {prior?<label className="compare2041">{lang('비교할 발표 시각 선택','Select release to compare','比較する発表時刻を選択')}
        <select value={prior.publishedAt} onChange={event=>select(event.target.value)}>
          {options.map(c=><option key={c.publishedAt} value={c.publishedAt}>{kstTimestamp(c.publishedAt)}</option>)}
        </select>
      </label>:<span className="chartScope2041">{otherDay?
        lang('한국 날짜가 달라 순위 비교를 보류했어요','Different KST dates, comparison paused','韓国の日付が異なるため比較保留'):
        lang('같은 날의 이전 발표를 기다려요','Waiting for a second release on the same KST day','同じ韓国日付の別の発表を待っています')}</span>}
    </> : <span className="live-muted">{status==='expired'?
      lang('발표 후 7일이 지나 최신 차트를 기다려요','Publication over 7 days old','発表から7日以上経過'):
      status==='clock'?lang('차트 기준 시각 확인 중','Verifying chart timestamps','チャート時刻を確認中'):
      lang('이 국가의 차트 미수집','No chart observation for this region','この国のチャートは未取得')}</span>}
  </>
}
