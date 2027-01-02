import {latestStamp2204, useShownStamp2204} from '../../components/updateClock2204'
import {receiveViews} from '../brief/useInbox212'
import { homeLabel } from '../home/homeLabel'
import {Faces} from '../../components/Cast'
import {useScreenCredits} from '../../components/useScreenCredits'
import './liveCopy'
import {recordText} from '../../i18n/records'
import './live.css'
import './pulse207.css'
import { useEffect,useState } from 'react'
import { VideoModal } from '../../components/Cards'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import type { Video } from '../../data/model'
import {recentMV} from '../pulse15/metrics'
import {useMusic,useMinute} from '../pulse15/feed'
import {RunningTotal,Broadcasts,lang} from '../pulse15/renders'
import { editionMap204 } from '../media/editionMap204'
import { LazyImage } from '../../components/ui'
import { thumbOf } from '../../data/catalog'
import { kstDay, kstTimestamp, useToday } from '../../app/dates'
import { href } from '../../app/routes'
import { additionKinds, observe } from '../../data/archiveLive'
import { liveMeasurement } from '../../data/archivePulse'
import { featuredMusicVideos, mergeCharts } from '../../data/pulseSources'
import { t, useLocale } from '../../i18n/locale'
import Timestamps204 from './Timestamps204'
import AppleMusicChart from './AppleMusicChart'
import { useArchivePulse, usePulseHealth203 } from './useArchivePulse'
import { useLiveArchive } from './useLiveArchive'

export default function LivePulseBar() {
  const cast=useScreenCredits()
  const locale=useLocale()
  const today=useToday()
  const {value,checked,retained}=useLiveArchive('home')
  const feed=value?.kind==='home'?value:null
  const pulse=useArchivePulse(feed?.pulseBase)
  const health=usePulseHealth203(feed?.pulseBase)
  const format=(count:number)=>new Intl.NumberFormat(locale).format(count)
  const additions=feed?.data.additions
  const fast=liveMeasurement(pulse?.videos,Date.now())
  const slow=liveMeasurement(feed?.observations?.videos,Date.now())
  const [playing,setPlaying]=useState<Video|null>(null)
  const minute=useMinute()
  const now=Math.max(minute,Date.now())
  const {music:shows,speeds,latest}=useMusic(fast,slow)
  useEffect(()=>receiveViews(latest),[latest])
  const measured=new Map(latest.map(row=>[row.id,row]))
  const incoming=[...(fast?.value??[]),...(slow?.value??[])].filter(r=>measured.has(r.id))
  const visible=[...new Map([...incoming,...featuredMusicVideos,...latest].map(row=>[row.id,row])).values()]
  const time=(id:string)=>Date.parse(measured.get(id)?.at??'')||0
  const primary=new Set(incoming.map(row=>row.id))
  const videos=visible.sort((a,b)=>Number(primary.has(b.id))-Number(primary.has(a.id))||time(b.id)-time(a.id)).slice(0,3)
  // A shared label is valid only for the same measurement, never just the same minute.
  const firstAt=measured.get(videos[0]?.id)?.at
  const sharedAt=firstAt && recentMV(firstAt,now) && Date.parse(firstAt)<=now &&
    videos.every(video=>measured.get(video.id)?.at===firstAt) ? firstAt : null
  const stamp=sharedAt && kstTimestamp(sharedAt)
  const sources={
    photo:lang('사진','Photos','写真'),objekt:'Objekt',video:lang('영상','Videos','動画'),
    instagram:'Instagram',gravity:'Gravity',activity:lang('활동','Activities','活動'),
  }
  const charts=mergeCharts(feed?.appleCharts??null,pulse?.charts?.charts??[])
  const music=observe(feed?.observations?.music??null,Date.now())
  const latestTrack=music.status==='available'?[...music.value].sort((a,b)=>b.at.localeCompare(a.at))[0]:null
  useShownStamp2204('mv',latestStamp2204(now,...videos.map(video=>measured.get(video.id)?.at)))
  useShownStamp2204('track',latestTrack?.at)
  return <section className="live-pulse editionPulse207" aria-labelledby="live-pulse-title">
    <header className="live-region-header"><h2 id="live-pulse-title" aria-label="LIVE PULSE">Live <em>Pulse</em></h2>
      <nav className="pulse-links home-links" aria-label={lang('LIVE PULSE 바로가기','Live Pulse shortcuts','LIVE PULSE ショートカット')}>
        <a href={href('archive','gravity')}>Gravity</a>
        <a href={href('objekt','live')}>{lang('발행 민팅','Objekt mints','Objekt発行')}</a>
      </nav>
    </header>
    <Broadcasts music={shows} brief/><div className="pulse-readings">
      <article className="total207">
        <div><h3>{lang('오늘 새로 담은 기록','Indexed today','今日追加した記録')}</h3>
          {additions?.day===today?<strong className="live-number">{format(additions.total)}{lang('건','','件')}</strong>:
            <span className="live-muted">{t('수집 확인 중')}</span>}
        </div>
        {additions?.day===today && additions.total>0 &&
          <dl>{additionKinds.filter(k=>additions.byKind[k]>0).map(k=>
            <div key={k}><dt>{sources[k]}</dt><dd>{format(additions.byKind[k])}</dd></div>
          )}</dl>}
      </article>
      <article className="tracks207">
        <div className="heading207">
          <h3>{t('공식 MV 조회수')}</h3>
          {sharedAt&&<time dateTime={sharedAt} title={stamp||undefined}>{kstDay(new Date(sharedAt))===today?stamp?.slice(11):stamp}</time>}
        </div>
        <ul className="pulse-mvs">{videos.map(video=>{
          const reading=measured.get(video.id)
          const stats=speeds.get(video.id)
          const title=homeLabel(recordText(reading?.title??video.title))
          const hit=featuredMusicVideos.find(item=>item.id===video.id)
          const edition=editionMap204[video.id]
          const track=edition?.title || hit?.title.split('·').at(-1)?.trim() || title
          return <li key={video.id}>
            <button type="button" className="pulse-watch" aria-label={t('동영상 재생')+' '+title} title={title}
              onClick={()=>setPlaying({id:video.id,title,channel:'tripleS official',members:cast[video.id]||[],kind:'official',official:true})}>
              <span className="homeMVStill" data-cover={edition?'album':'mv'}>
                {edition?<LazyImage as="span" src={edition.cover} backup={thumbOf(video.id)} alt="" aspect="1" label="MV"/>:
                  <VideoThumbnail id={video.id} label="MV"/>}
              </span>
              <span className="homeMVName">{track}</span>
            </button>
            <div>{reading?<><a className="v15NumberLink" href={href('home','os',{mv:video.id},'pulse')} aria-label={track+' '+format(reading.views)+' '+lang('조회수 추이','views and trends','再生回数の推移')}>{stats?<RunningTotal stats={stats} compact now={now}/>:<strong className="live-number">{format(reading.views)}</strong>}</a>
              {!sharedAt&&<time dateTime={reading.at}>{!recentMV(reading.at,now)?t('최근 확인 값')+' ':''}{kstTimestamp(reading.at)}</time>}</>
              :<span className="live-muted">{t('수집 확인 중')}</span>}{cast[video.id]&&<Faces members={cast[video.id]} limit={2}/>}</div>
          </li>
        })}</ul>
        <div className="links207">
          <a className="text-link v15More" href={href('home','os',{},'pulse')}>{lang('전체 MV 조회수와 추이','All MV counts and trends','すべてのMVと推移')+(latest.length?' ('+latest.length+')':'')}</a>
          <a href={href('media','mv')}>{lang('뮤직비디오 모아보기','Music videos','MV一覧')}</a>
        </div>
        {playing && <VideoModal key={playing.id} video={playing} autoPlay onClose={()=>setPlaying(null)}/>}
      </article>
      <article className="charts207"><AppleMusicChart snapshot={charts}/>
        {latestTrack?<><a className="pulse-track" href={latestTrack.source} target="_blank" rel="noopener noreferrer">
          <span>{homeLabel(recordText(latestTrack.title))} {homeLabel(latestTrack.publisher)}</span>
          <strong className="live-number">{t(latestTrack.unit==='rank'?'순위 {0}위':'재생 {0}회',format(latestTrack.value))}</strong>
        </a><time dateTime={latestTrack.at}>{kstTimestamp(latestTrack.at)}</time></>:null}
      </article>
    </div>
    <Timestamps204 origin={feed?.pulseBase} all={latest} health={health} feed={{checked,retained}} now={Date.now()} charts={charts}
      videos={videos.map(video=>({id:video.id,title:homeLabel(recordText(measured.get(video.id)?.title??video.title)),at:measured.get(video.id)?.at}))}
      primary={pulse?.objekt} backup={feed?.activity}/>
  </section>
}
