import {Faces} from '../../components/Cast'
import {useScreenCredits} from '../../components/useScreenCredits'
import './liveCopy'
import {recordText} from '../../i18n/records'
import './live.css'
import { useState } from 'react'
import { VideoModal } from '../../components/Cards'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import type { Video } from '../../data/model'
import {useMusic} from '../pulse15/feed'
import {RunningTotal,Broadcasts,lang} from '../pulse15/renders'
import { Layers, Orbit, Play } from 'lucide-react'
import { kstTimestamp, useToday } from '../../app/dates'
import { href } from '../../app/routes'
import { observe } from '../../data/archiveLive'
import { liveMeasurement } from '../../data/archivePulse'
import { featuredMusicVideos, isOfficialMusicVideo, mergeCharts } from '../../data/pulseSources'
import { t, useLocale } from '../../i18n/locale'
import AppleMusicChart from './AppleMusicChart'
import { useArchivePulse } from './useArchivePulse'
import { useLiveArchive } from './useLiveArchive'

export default function LivePulseBar() {
  const cast=useScreenCredits()
  const locale=useLocale()
  const today=useToday()
  const {value,retained}=useLiveArchive('home')
  const feed=value?.kind==='home'?value:null
  const pulse=useArchivePulse(feed?.pulseBase)
  const format=(count:number)=>new Intl.NumberFormat(locale).format(count)
  const additions=feed?.data.additions
  const fast=liveMeasurement(pulse?.videos,Date.now())
  const slow=liveMeasurement(feed?.observations?.videos,Date.now())
  const [playing,setPlaying]=useState<Video|null>(null)
  const measured=new Map<string,{id:string;title:string;views:number;at:string;stale:boolean}>()
  for (const source of [fast,slow]) {
    if (!source) continue
    const stale=source===fast?Date.now()-Date.parse(source.at)>150_000:retained||Date.now()-Date.parse(source.at)>35*60_000
    for (const row of source.value) {
      if (!isOfficialMusicVideo(row.title) && !featuredMusicVideos.some(video=>video.id===row.id)) continue
      const previous=measured.get(row.id)
      if (!previous || Date.parse(source.at)>Date.parse(previous.at)) measured.set(row.id,{...row,at:source.at,stale})
    }
  }
  const {music:shows,speeds}=useMusic(fast,slow)
  for(const id of new Set([...featuredMusicVideos.map(x=>x.id),...measured.keys()])){
    const entry=speeds.get(id)?.last
    if(entry&&(!measured.has(id)||entry.at>measured.get(id)!.at))measured.set(id,{...entry,stale:Date.now()-Date.parse(entry.at)>18*60000})
  }
  const videos=[...new Map([...measured.values(),...featuredMusicVideos].map(row=>[row.id,row])).values()]
    .sort((a,b)=>Number(measured.has(b.id))-Number(measured.has(a.id))).slice(0,3)
  const charts=mergeCharts(feed?.appleCharts??null,pulse?.charts?.charts??[])
  const music=observe(feed?.observations?.music??null,Date.now())
  const latestTrack=music.status==='available'?[...music.value].sort((a,b)=>b.at.localeCompare(a.at))[0]:null
  return <section className="live-pulse" aria-labelledby="live-pulse-title">
    <header className="live-region-header"><div><span className="eyebrow">{t('아카이브 관측')}</span><h2 id="live-pulse-title">LIVE PULSE</h2></div>
      <nav className="pulse-links home-links" aria-label={lang('LIVE PULSE 바로가기','Live Pulse shortcuts','LIVE PULSE ショートカット')}>
        <a href={href('archive','gravity')}><Orbit aria-hidden/>Gravity</a>
        <a href={href('objekt','live')}><Layers aria-hidden/>{t('발행·민팅')}</a>
      </nav>
    </header>
    <Broadcasts music={shows} brief/><div className="pulse-readings">
      <article><h3>{t('오늘 추가')}</h3>
        {additions?.day===today?<><strong className="live-number">{format(additions.total)}</strong>
          <time dateTime={additions.day}>{additions.day} KST</time></>:<span className="live-muted">{t('수집 확인 중')}</span>}
      </article>
      <article><h3>{t('공식 MV 조회수')}</h3>
        <ul className="pulse-mvs">{videos.map(video=>{
          const reading=measured.get(video.id)
          const stats=speeds.get(video.id)
          const title=recordText(reading?.title??video.title)
          return <li key={video.id}>
            <button type="button" className="pulse-watch" aria-label={t('동영상 재생')+' '+title} title={title}
              onClick={()=>setPlaying({id:video.id,title,channel:'tripleS official',members:cast[video.id]||[],kind:'official',official:true})}>
              <VideoThumbnail id={video.id} label="MV"/><Play size={19} fill="currentColor" aria-hidden/>
            </button>
            <div>{reading?<><a className="v15NumberLink" href={href('home','os',{mv:video.id},'pulse')} aria-label={title+' '+lang('조회 속도','view rate','再生ペース')}>{stats?<RunningTotal stats={stats} compact/>:<strong className="live-number">{format(reading.views)}</strong>}</a>
              <time dateTime={reading.at}>{reading.stale?t('최근 확인 값')+' ':''}{kstTimestamp(reading.at)}</time></>
              :<span className="live-muted">{t('수집 확인 중')}</span>}{cast[video.id]&&<Faces members={cast[video.id]} limit={2}/>}</div>
          </li>
        })}</ul>
        <a className="text-link v15More" href={href('home','os',{},'pulse')}>{lang('상승 속도와 다음 기록','Pace and milestones','再生ペースと目標')}</a>
        {playing && <VideoModal key={playing.id} video={playing} autoPlay onClose={()=>setPlaying(null)}/>}
      </article>
      <article><AppleMusicChart snapshot={charts}/>
        {latestTrack?<><a className="pulse-track" href={latestTrack.source} target="_blank" rel="noopener noreferrer">
          <span>{recordText(latestTrack.title)} {latestTrack.publisher}</span>
          <strong className="live-number">{t(latestTrack.unit==='rank'?'순위 {0}위':'재생 {0}회',format(latestTrack.value))}</strong>
        </a><time dateTime={latestTrack.at}>{kstTimestamp(latestTrack.at)}</time></>:null}
      </article>
    </div>
  </section>
}
