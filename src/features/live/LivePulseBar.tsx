import { homeLabel } from '../home/homeLabel'
import {Faces} from '../../components/Cast'
import {useScreenCredits} from '../../components/useScreenCredits'
import './liveCopy'
import {recordText} from '../../i18n/records'
import './live.css'
import { useState } from 'react'
import { VideoModal } from '../../components/Cards'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import type { Video } from '../../data/model'
import {recentMV} from '../pulse15/metrics'
import {useMusic,useMinute} from '../pulse15/feed'
import {RunningTotal,Broadcasts,lang} from '../pulse15/renders'
import { Layers, Orbit } from 'lucide-react'
import { kstTimestamp, useToday } from '../../app/dates'
import { href } from '../../app/routes'
import { observe } from '../../data/archiveLive'
import { liveMeasurement } from '../../data/archivePulse'
import { featuredMusicVideos, mergeCharts } from '../../data/pulseSources'
import { t, useLocale } from '../../i18n/locale'
import AppleMusicChart from './AppleMusicChart'
import { useArchivePulse, usePulseHealth203 } from './useArchivePulse'
import { useLiveArchive } from './useLiveArchive'

export default function LivePulseBar() {
  const cast=useScreenCredits()
  const locale=useLocale()
  const today=useToday()
  const {value}=useLiveArchive('home')
  const feed=value?.kind==='home'?value:null
  const pulse=useArchivePulse(feed?.pulseBase)
  const health=usePulseHealth203(feed?.pulseBase)
  const asOf=(v?:string|number)=>v?kstTimestamp(typeof v==='number'?new Date(v).toISOString():v)?.slice(5):lang('확인 대기','Pending','確認待ち')
  const format=(count:number)=>new Intl.NumberFormat(locale).format(count)
  const additions=feed?.data.additions
  const fast=liveMeasurement(pulse?.videos,Date.now())
  const slow=liveMeasurement(feed?.observations?.videos,Date.now())
  const [playing,setPlaying]=useState<Video|null>(null)
  const now=useMinute()
  const {music:shows,speeds,latest}=useMusic(fast,slow)
  const measured=new Map(latest.map(row=>[row.id,row]))
  const incoming=[...(fast?.value??[]),...(slow?.value??[])].filter(r=>measured.has(r.id))
  const visible=[...new Map([...incoming,...featuredMusicVideos,...latest].map(row=>[row.id,row])).values()]
  const time=(id:string)=>Date.parse(measured.get(id)?.at??'')||0
  const primary=new Set(incoming.map(row=>row.id))
  const videos=visible.sort((a,b)=>Number(primary.has(b.id))-Number(primary.has(a.id))||time(b.id)-time(a.id)).slice(0,3)
  const charts=mergeCharts(feed?.appleCharts??null,pulse?.charts?.charts??[])
  const music=observe(feed?.observations?.music??null,Date.now())
  const latestTrack=music.status==='available'?[...music.value].sort((a,b)=>b.at.localeCompare(a.at))[0]:null
  return <section className="live-pulse" aria-labelledby="live-pulse-title">
    <header className="live-region-header"><div><span className="eyebrow">{t('아카이브 관측')}</span><h2 id="live-pulse-title">LIVE PULSE</h2></div>
      <nav className="pulse-links home-links" aria-label={lang('LIVE PULSE 바로가기','Live Pulse shortcuts','LIVE PULSE ショートカット')}>
        <a href={href('archive','gravity')}><Orbit aria-hidden/>Gravity</a>
        <a href={href('objekt','live')}><Layers aria-hidden/>{homeLabel(t('발행·민팅'))}</a>
      </nav>
    </header>
    <Broadcasts music={shows} brief/><div className="pulse-readings">
      <article><h3>{t('오늘 추가')}</h3>
        {additions?.day===today?<><strong className="live-number">{format(additions.total)}</strong>
          <time dateTime={additions.day}>{additions.day} KST</time></>:<span className="live-muted">{t('수집 확인 중')}</span>}
      </article>
      <article><h3>{t('공식 MV 조회수')} <a style={{float:'right',fontSize:'.82rem',fontWeight:500,color:'var(--accent)'}} href={href('media','mv')}>{lang('뮤직비디오','Music videos','ミュージックビデオ')}</a></h3>
        <ul className="pulse-mvs">{videos.map(video=>{
          const reading=measured.get(video.id)
          const stats=speeds.get(video.id)
          const title=homeLabel(recordText(reading?.title??video.title))
          const hit=featuredMusicVideos.find(item=>item.id===video.id)
          const track=hit?.title.split('·').at(-1)?.trim() || title
          return <li key={video.id}>
            <button type="button" className="pulse-watch" aria-label={t('동영상 재생')+' '+title} title={title}
              onClick={()=>setPlaying({id:video.id,title,channel:'tripleS official',members:cast[video.id]||[],kind:'official',official:true})}>
              <span className="homeMVStill"><VideoThumbnail id={video.id} label="MV"/></span>
              <span className="homeMVName">{track}</span>
            </button>
            <div>{reading?<><a className="v15NumberLink" href={href('home','os',{mv:video.id},'pulse')} aria-label={title+' '+lang('조회 속도','view rate','再生ペース')}>{stats?<RunningTotal stats={stats} compact now={now}/>:<strong className="live-number">{format(reading.views)}</strong>}</a>
              <time dateTime={reading.at}>{!recentMV(reading.at,now)?t('최근 확인 값')+' ':''}{kstTimestamp(reading.at)}</time></>
              :<span className="live-muted">{t('수집 확인 중')}</span>}{cast[video.id]&&<Faces members={cast[video.id]} limit={2}/>}</div>
          </li>
        })}</ul>
        <a className="text-link v15More" href={href('home','os',{},'pulse')}>{lang('전체 MV 조회수와 추이','All MV counts and trends','すべてのMVと推移')+(latest.length?' ('+latest.length+')':'')}</a>
        {playing && <VideoModal key={playing.id} video={playing} autoPlay onClose={()=>setPlaying(null)}/>}
      </article>
      <article><AppleMusicChart snapshot={charts}/>
        {latestTrack?<><a className="pulse-track" href={latestTrack.source} target="_blank" rel="noopener noreferrer">
          <span>{homeLabel(recordText(latestTrack.title))} {homeLabel(latestTrack.publisher)}</span>
          <strong className="live-number">{t(latestTrack.unit==='rank'?'순위 {0}위':'재생 {0}회',format(latestTrack.value))}</strong>
        </a><time dateTime={latestTrack.at}>{kstTimestamp(latestTrack.at)}</time></>:null}
      </article>
    </div>
    <details className="pulse203">
      <summary>{lang('자료별 기준 시각','Data timestamps','データの基準時刻')}　{health.failed&&lang('연결 지연','Delayed','更新遅延')}</summary>
      <p>{lang('최근 확인','Last check','最終確認')}　{asOf(health.at)}　{lang('마지막 응답 성공','Last success','最終成功')}　{asOf(health.success)}</p>
      <div>MV <span>{asOf(pulse?.videos?.at)}</span></div>
      <div>Objekt <span>{asOf(pulse?.objekt?.through)}</span></div>
      {pulse?.charts?.charts?.map(c=><div key={c.region}>Apple Music {c.region.toUpperCase()} <span>{asOf(c.publishedAt)}</span></div>)}
    </details>
  </section>
}
