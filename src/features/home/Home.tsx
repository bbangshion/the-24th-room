import { homeLabel } from './homeLabel'
import {Portal} from '../haus/Entry'
import Cover from '../issues/Cover'
import './entrance.css'
import './activity186.css'
import './homeFolio.css'
import {Recent186, OnThisDay186} from './Activity186'
import {useKstMinute, upcoming186, visibleVideo} from '../archive/activity186'
import {registerCopy as addCaptions} from '../../i18n/locale'
import '../../i18n/v7-nav'
import { activityTitle } from '../../i18n/records'
import { t, getLocale } from '../../i18n/locale'
import { L } from '../../i18n/inline183'
import { Aperture,Archive,Boxes,ScanLine, BookOpen, CalendarDays, Play, CircleDot, Swords, Monitor, Clapperboard, History } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { dateText, ddi } from '../../app/dates'
import { navigation } from '../../app/navigation'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { PhotoCard, PhotoModal, VideoCard, VideoModal } from '../../components/Cards'
import { Eyebrow, formatted, LazyImage, SectionTitle, TextLink } from '../../components/ui'
import { members } from '../../data/catalog'
import { asset, useFeed } from '../../data/DataSyncService'
import type { Activity, Photo, Video } from '../../data/model'
import { anniversariesAt } from '../archive/scheduleModel'

const groupSet=[640,1024,1536].map(width=>`${asset(`media/hero-${width}.webp`)} ${width}w`).join(', ')
const Edition17=lazy(()=>import('../desktop/Edition'))
const Workspace=lazy(()=>import('../os/Workspace'))
const OfficialBlog=lazy(()=>import('../blog/OfficialBlog'))
const InstagramPosts=lazy(()=>import('../instagram/InstagramPosts'))
const LivePulseBar=lazy(()=>import('../live/LivePulseBar'))

function DeferredRegion({className,children}:{className:string;children:ReactNode}){
  const region=useRef<HTMLDivElement>(null)
  const [near,setNear]=useState(false)
  useEffect(()=>{
    if(!region.current) return
    if(typeof IntersectionObserver==='undefined'){setNear(true);return}
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){setNear(true);observer.disconnect()}
    },{rootMargin:'120px'})
    observer.observe(region.current)
    return ()=>observer.disconnect()
  },[])
  return <div ref={region} className={className}><Suspense fallback={null}>{near && children}</Suspense></div>
}

function Countdown({ event,today }: {event?:Activity;today:string}) {
  return <article className="count-card">
    <div className="count-label"><Eyebrow>NEXT RELEASE</Eyebrow><CalendarDays aria-hidden size={19}/></div>
    {event ? <><p className="count-days">{ddi(today,event.date)}</p><h3>{homeLabel(activityTitle(event))}</h3><div className="count-date"><time dateTime={event.date}>{dateText(event.date)}</time>{event.time && <span>{event.time} KST</span>}
      <a className="text-link" href={event.source} target="_blank" rel="noopener noreferrer" aria-label={t('{0} 공식 공지',activityTitle(event))}><span className="notice-label">{t("공식 공지")}</span></a></div></> : <><h3>{t('공개된 다음 발매 일정이 없어요')}</h3><p>{t('예정 일정은 캘린더에 기록돼요')}</p></>}
  </article>
}
export default function Home({route}: {route:IntranetRoute}) {
  if(['day','desk','replay'].includes(route.part||''))return <Suspense fallback={<progress/>}><Edition17 key={route.part==='replay'?route.part:route.part+route.query.toString()} route={route}/></Suspense>
  if(route.part==='editions'||route.part==='collection')return <Suspense fallback={<div className="wrap page" role="status">{t('기록을 불러오는 중')}</div>}>{route.part==='editions'?<Edition query={route.query}/>:<Collection key={route.query.toString()} query={route.query}/>}</Suspense>
  const os=route.part==='os'
  const blog=route.part==='blog'
  return <>
    {(os||blog)&&<Sections os={os} blog={blog}/>}
    {os?<Suspense fallback={<div role="status" className="wrap page">{t('기록을 불러오는 중')}</div>}><Workspace route={route}/></Suspense>:blog?<Suspense fallback={<div className="wrap page" role="status">{t('기록을 불러오는 중')}</div>}>
      <OfficialBlog route={route}/>
    </Suspense>:<Overview/>}
  </>
}
function Sections({os=false,blog=false}){return <nav className="wrap home-sections" aria-label={t('메인 메뉴')}>
      <a href={href('home')} aria-current={!blog&&!os?'page':undefined}>{t('메인')}</a>
      <a href={href('home','blog')} aria-current={blog?'page':undefined}><BookOpen aria-hidden size={16}/>{t('공식 블로그')}</a>
      <a href={href('home','os')} aria-current={os?'page':undefined}>WAV OS</a>
    </nav>}
const Edition=lazy(()=>import('../issues/Edition'))
const Collection=lazy(()=>import('../issues/Collection'))
const Life=lazy(()=>import('./Life'))
const DailyCards=lazy(()=>import('./DailyCards'))
const Universe=lazy(()=>import('./Universe'))
const Hub=lazy(()=>import('./Hub'))
function Overview() {
  const latest = useFeed('latest')
  const {value:data}=latest
  const stamp=useKstMinute()
  const today=stamp.slice(0,10)
  const [preview,setPreview]=useState<Photo|Video|null>(null)
  const [backToPair]=useState(()=>history.state?.pair14?.hash===location.hash)
  const [expanded,expand]=useState(backToPair)
  const upcoming=upcoming186(data.events,stamp)
  const planned=upcoming.filter(item=>item.countdown && item.type==='release')
  const appearances=upcoming.filter(x=>['tour','broadcast'].includes(x.type)).slice(0,4)
  const anniversary=anniversariesAt(today.slice(0,4),members).concat(anniversariesAt(String(Number(today.slice(0,4))+1),members)).find(item=>item.date>=today)
  return <div className="home homeFolio"><Portal/>
    <section className="wrap hero" aria-labelledby="platform-title">
      <div className="hero-copy">
        <Eyebrow>From a WAV</Eyebrow>
        <h1 id="platform-title" tabIndex={-1}><span>THE 24TH</span><em>PLATFORM</em></h1>
        <p>{t('트리플에스를 좋아하는 한 명의 WAV가 하나씩 모아온 기록입니다')}</p>

      </div>
      <figure className="hero-visual"><LazyImage src="media/hero-1024.webp" backup="media/entrance-group-640.jpg" alt={t('콘크리트 전시 공간에 모인 tripleS 완전체 콘셉트 사진')} label="tripleS LOVE&POP" srcSet={groupSet} sizes="(max-width: 820px) 100vw, (max-width: 1460px) 64vw, 905px"/>
        <figcaption><span>tripleS</span><span className="contact-strip" aria-hidden="true">{members.map(m=><i key={m.id} style={{background:m.color}}/>)}</span><span>LOVE&amp;POP</span></figcaption>
      </figure>
      <nav className="doors24" aria-label={t('빠른 이동')}>
        <button onClick={()=>{const node=document.getElementById('today24');node?.focus({preventScroll:true});node?.scrollIntoView({block:'start'})}}><i aria-hidden="true" className="doorPhoto doorPhoto-today"/><CalendarDays aria-hidden/><span>{t('오늘의 WAV')}</span><small>{today.replaceAll('-','.')}</small></button>
        <a href={href('exhibition')}><i aria-hidden="true" className="doorPhoto doorPhoto-rooms"/><Aperture aria-hidden/><span>{t('전시')}</span><small>{t('24개의 방')}</small></a>
        <a href={href('archive','search')}><i aria-hidden="true" className="doorPhoto doorPhoto-archive"/><Archive aria-hidden/><span>{t('아카이브')}</span><small>WAV ARCHIVE</small></a>
        <a href={href('objekt','catalog')}><i aria-hidden="true" className="doorPhoto doorPhoto-objekt"/><Boxes aria-hidden/><span>Objekt</span><small>{t('도감')}</small></a>
        <a href={href('home','os')}><i aria-hidden="true" className="doorPhoto doorPhoto-os"/><ScanLine aria-hidden/><span>WAV OS</span><small>WORKSPACE</small></a>
      </nav>
    </section>
    <nav className="access17 wrap home-links" aria-label={L('WAV 바로가기','WAV shortcuts','WAV ショートカット')}>
      <a href={href('home','desk')}><Monitor aria-hidden/>MY WAV DESKTOP</a>
      <a href={href('home','replay')}><Clapperboard aria-hidden/>STAGE REPLAY</a>
      <a href={href('home','day')}><History aria-hidden/>TIMELINE</a>
    </nav>
    <Cover/>
    <details className="inside24" open={expanded} onToggle={e=>expand(e.currentTarget.open)}>
      <summary className="wrap">{t('전체 메뉴')}</summary>
      <Sections/>
    <nav className="wrap quick" aria-label={t('빠른 이동')}>{navigation.map(item=><a key={item.id} href={href(item.id)} className="quick-item">
      <i aria-hidden="true" className="folio">{String(navigation.indexOf(item)+1).padStart(2,"0")}</i><strong>{homeLabel(item.label)}</strong><span>{homeLabel(t(item.korean))}</span>
    </a>)}</nav>
    <nav className="wrap archive-shortcuts" aria-label={t('기획 아카이브 바로가기')}>
      <a href={href('archive','gravity')}><CircleDot size={18} aria-hidden/><span>GRAVITY</span><span>{t('투표 아카이브')}</span></a>
      <a href={href('media','badge-war')}><Swords size={18} aria-hidden/><span>BADGE WAR</span><span>{t('시즌별 회차와 게임 기록')}</span></a>
      <a href={href('archive','era')}><BookOpen size={18} aria-hidden/><span>ERA REPLAY</span><span>{t('활동기 다시 보기')}</span></a>
      <a href={href('archive','era',{view:'guide'})}><BookOpen size={18} aria-hidden/><span>{t('입덕 가이드')}</span><span>{t('FIRST VISIT')}</span></a>
      <a href={href("media","vault")}><BookOpen size={18} aria-hidden/><span>WAV+</span><span>THE 24TH ARCHIVE</span></a>
    </nav>
    {expanded&&<>
    {backToPair?<div className="wrap"><Suspense fallback={<progress/>}><Universe/></Suspense></div>:<DeferredRegion className="wrap"><Universe/></DeferredRegion>}
    <Suspense fallback={<div style={{minHeight:280}}/>}><Hub/></Suspense>
    </>}
    </details>
    <div className="wrap home-content" id="today24" tabIndex={-1}>
      <div className="todayHead181">
        <h2 className="today24-title">{t('오늘의 WAV')}</h2>
        <a href="#/home/haus/mine?panel=year18" className="text-link">MY 2026 WITH tripleS</a>
      </div>
      <DeferredRegion className="today-slot"><DailyCards/></DeferredRegion>
      <DeferredRegion className="life-slot"><Life/></DeferredRegion>
      <DeferredRegion className="home-pulse-slot"><LivePulseBar/></DeferredRegion>
      <section className="home-overview" aria-label={t('최근 활동 및 다음 일정')}>
        <Recent186 events={data.events} videos={data.videos} stamp={stamp}/>
        <aside className="home-aside"><Countdown event={planned[0]} today={today}/>
          {planned[1] && <a className="minor-date" href={planned[1].source} target="_blank" rel="noopener noreferrer"><div><span className="mini-meta">{dateText(planned[1].date)}</span><strong>{homeLabel(activityTitle(planned[1]))}</strong></div><span>{ddi(today,planned[1].date)}</span></a>}
          {anniversary && <a className="minor-date" href={href('archive','schedule',{date:anniversary.date})}><div><span className="mini-meta">{t('다음 멤버 기념일')}</span><strong>{homeLabel(activityTitle(anniversary))}</strong></div><span>{ddi(today,anniversary.date)}</span></a>}
          {appearances.map(x=><a key={x.id} className="minor-date next121" href={href('archive','schedule',{date:x.date})}><div><time dateTime={x.date}>
            <span>{dateText(x.date)} ({new Intl.DateTimeFormat(getLocale(),{weekday:'short',timeZone:'UTC'}).format(Date.parse(x.date))})</span>
            {x.time&&!x.localDate&&<span>{x.time} KST</span>}
          </time><strong>{homeLabel(activityTitle(x))}</strong></div></a>)}
          {appearances.length>0 && <TextLink href={href('archive','schedule',{date:appearances[0].date})}>{L('공연 및 방송 일정','Shows and broadcasts','公演と放送の予定')}</TextLink>}
        </aside>
      </section>
      <section className="home-day"><SectionTitle tag="ON THIS DAY" title={t('그해 오늘, 트리플에스는')}><span className="edition-date">{dateText(today).slice(5)}</span></SectionTitle>
        <DeferredRegion className="annals186"><OnThisDay186 events={data.events} stamp={stamp}/></DeferredRegion>
      </section>
      <section className="home-additions" aria-label={t('최근 추가된 사진과 영상')}>
        <SectionTitle tag="LATEST ADDITIONS" title={t('새로 담은 사진과 영상')}><TextLink href={href('media','latest')}><Play size={13} aria-hidden/>{t('공식 영상 피드')}</TextLink></SectionTitle>
        <div className="figures-strip" aria-label={t('현재 카탈로그 규모')}>
          {([
            [t('사진 기록'),data.totals.photos,href('archive','photos',{mode:'photo'})],
            ['Objekt',data.totals.objekts,href('objekt','catalog')],
            [t('전체 영상'),data.totals.videos,href('media','all')],
            ['SIGNAL',data.totals.signal,href('media','signal')]
          ] as const).map(([label,num,to])=><div key={to}><a href={to}><span>{label}</span><strong>{formatted(Number(num))}</strong></a></div>)}
        </div>
        <div className="home-feed-grid">{data.photos.filter(p=>p.date && p.date<=today && !p.unavailable).slice(0,2).map(photo=><PhotoCard formatLabel={homeLabel} key={photo.id} photo={photo} open={()=>setPreview(photo)}/>)}
          {data.videos.filter(v=>visibleVideo(v,stamp)).slice(0,2).map(video=><VideoCard formatLabel={homeLabel} key={video.id} video={video} interactive={false} open={()=>setPreview(video)}/>)}</div>
        <div className="homeCastLink"><TextLink href={href('media','all',{cast:'description'})}>{t('설명란에 멤버가 태그된 영상')}</TextLink></div>
      </section>
      <DeferredRegion className="home-social-slot"><InstagramPosts compact/></DeferredRegion>
    </div>
    {preview && (preview.kind==='photo'?<PhotoModal photo={preview} onClose={()=>setPreview(null)}/>:<VideoModal video={preview} onClose={()=>setPreview(null)}/>)}
  </div>
}

addCaptions({
  "공식 공지":["Official notice","公式案内"],
  "OOTD 찍으려는데 내가 너무 내향인일 때":["When you’re too shy to film your OOTD","内向的すぎてOOTDが撮れないとき"],
  "새해에도 바라는 건 WAV 말고 없어요":["All we wish for in the new year is WAV","新年の願いもWAVだけ"],
  "설명란에 멤버가 태그된 영상":["Videos with members tagged in the description","概要欄にメンバータグのある動画"],
  "오늘의 WAV":["WAV Today","今日のWAV"],
  "전시":["Exhibition","展示"],
  "아카이브":["Archive","アーカイブ"],
  "전체 메뉴":["All services","全メニュー"],
  "24개의 방": [
    "24 rooms",
    "24の部屋"
  ],
  "기록관": [
    "Archive",
    "記録室"
  ],
  "그해 오늘, 트리플에스는": [
    "On this day with tripleS",
    "あの日のtripleS"
  ],
  "이날의 기록은 아직 찾고 있어요": [
    "Still looking for memories from this day",
    "この日の記録はまだ探しています"
  ],
  "새로 담은 사진과 영상": [
    "New photos and videos",
    "新着の写真と動画"
  ],
  "한 명의 WAV가 만든 비공식 팬사이트": [
    "An unofficial site made by one WAV",
    "ひとりのWAVが作った非公式ファンサイト"
  ]
})
