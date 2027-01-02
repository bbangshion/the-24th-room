import {MVCompanion} from '../features/media/MVCompanion'
import {Source183} from './Sources183'
import {side,replayLink} from '../features/desktop/session'
import {L} from '../features/os/common'
import {asset} from '../data/DataSyncService'
import { wording } from '../i18n/wording.js'
import {useMoment} from '../features/records/resume'
import {lazy,Suspense,useEffect} from 'react'
import { activityTitle, memberName, memberNames, recordText } from '../i18n/records'
import { getLocale,sourceCopy,t,registerCopy } from '../i18n/locale'
import type { ReactNode } from 'react'
import { Bookmark, Check, Play } from 'lucide-react'
import { useState } from 'react'
import { dateText } from '../app/dates'
import { href } from '../app/routes'
import { toggleItem, useWav } from '../app/wavState'
import { eventLabels, memberIndex, videoLabels, watchAt } from '../data/catalog'
import { currentPortrait } from '../data/currentPortrait'
import type { Activity, Member, Photo, Video } from '../data/model'
import { External, LazyImage, Modal, TextLink, styleVar } from './ui'
import {Cast,genreNames} from './Cast'
import { VideoThumbnail } from './VideoThumbnail'

export function MemberPortrait({ member, className = '', high=false }: { member: Member; className?:string; high?:boolean }) {
  const view=currentPortrait(member.id)
  const save=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
  return <LazyImage sizes="(max-width:640px) 29vw, (max-width:960px) 23vw, 195px"
    srcSet={!high&&!save?asset(view.image)+' 192w, '+asset(view.high)+' 583w':undefined} src={high?view.high:view.image} backup={high?view.image:view.high} alt={t('{0} 프로필 사진',memberName(member))} label={member.id} accent={member.room.accent} className={className}/>
}
export function PortraitCredit({ member }: {member:Member}) {
  const view=currentPortrait(member.id)
  return <External href={view.source} className="credit">{view.credit} {view.released.replaceAll('-','.')}</External>
}
export function MemberCard({ member, room = false }: {member:Member; room?:boolean}) {
  return <a className="member-card" href={href(room?'exhibition':'members',member.id)} style={styleVar('--member-accent',member.room.accent)}>
    <MemberPortrait member={member} />
    <div className="member-card-info"><span className="eyebrow">{member.id}</span><strong>{room?member.room.title:memberName(member)}</strong><span>{room?memberName(member):memberName(member)===member.en?member.fullNameEn:member.en}</span></div>
  </a>
}
type LabelFormat = {formatLabel?: (text:string)=>string}
const originalLabel = (text:string) => text
export function ActivityLine({ item, formatLabel=originalLabel }: {item:Activity} & LabelFormat) {
  const status=item.status==='postponed'?t('연기'):item.status==='cancelled'?t('취소'):undefined
  return <article className="activity-line">
    <time dateTime={item.date}>{dateText(item.date)}{item.time && <small>{item.time} KST</small>}</time>
    <div className="activity-body"><span className="meta-label">{formatLabel(t(eventLabels[item.type]))}{status && ` ${status}`}{item.localDate && (formatLabel===originalLabel ? t(' · 현지 날짜') : ' '+formatLabel(t(' · 현지 날짜')))}</span>
      <h3><External href={item.source}>{formatLabel(activityTitle(item))}</External></h3>{item.detail && item.detail!==item.title && <p>{formatLabel(recordText(item.detail))}</p>}</div>
  </article>
}
export function PhotoCard({ photo, open:show, formatLabel=originalLabel }: {photo:Photo;open:()=>void} & LabelFormat) {
  const open=()=>{if(!side(photo))show()}
  const first=memberIndex.get(photo.members[0])
  const thumb=photo.image
  const [tag,position]=photo.title.split('　')
  const room=photo.origin==='cosmo-room'
  const official=photo.origin==='official-x'||/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/triplescosmos\/status\/\d+/i.test(photo.source)
  const srcSet=thumb?.startsWith('https://static.wikia.nocookie.net/')&&thumb.includes('/scale-to-width-down/420?')?
    [240,420,720].map(w=>thumb.replace('/420?','/'+w+'?')+' '+w+'w').join(', '):undefined
  return <article className="media-card photo-card">
    <button type="button" className="media-hit" onClick={open} aria-label={t('{0} 열기',formatLabel(recordText(photo.title)))}><LazyImage srcSet={srcSet} sizes="(max-width:640px) 44vw, (max-width:1000px) 32vw, 390px" src={photo.image} backup={photo.original} alt={formatLabel(recordText(photo.title))} accent={first?.room.accent} label={t('원문 보기')}/></button>
    {official||room?<div className="media-info x189-info" data-room={room||undefined}>
      <div className="mini-meta"><time>{photo.date}</time>{position&&<span>{position}</span>}</div>
      <h3><button type="button" onClick={open}>{formatLabel(recordText(tag))}</button></h3>
      <External href={photo.source}>{room?'X @'+photo.source.split('/')[3]:'X　@triplescosmos'}</External>
    </div>:<div className="media-info"><div className="mini-meta">{formatLabel(recordText(photo.era)) || (photo.reference?t('원문 아카이브'):t('PHOTO'))}<span>{photo.date&&(photo.dateBasis==='blog'||photo.origin==='official-blog'||photo.origin==='chemi-album')?t('게시일')+' ':''}{photo.date?<time>{dateText(photo.date)}</time>:photo.year?t('{0}년',photo.year):''}</span></div>
      <h3><button type="button" onClick={open}><span>{formatLabel(recordText(photo.title))}</span></button></h3></div>}
  </article>
}
const PhotoView=lazy(()=>import('../features/records/PhotoView'))
const Correction=lazy(()=>import('../features/records/Correction'))
export function PhotoModal({onClose,...props}:import('../features/records/PhotoView').PhotoProps&{onClose:()=>void}){
  const {photo}=props
  useEffect(()=>{void import('../app/activity').then(m=>m.openMedia('photo')).catch(()=>{})
    if(photo.image&&!photo.unavailable)void import('../features/issues/personalLog').then(m=>m.remember('photos',photo.id,photo.members)).catch(()=>{})
  },[photo.id])
  return <Modal label={recordText(photo.title)} onClose={onClose} className="photo-modal">
    <Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><PhotoView {...props}/></Suspense>
  </Modal>
}
registerCopy({
  '태그 출처':['Tag source','タグの出典'],
  '같은 날의 사진과 영상':['More from this date','同じ日の写真と動画'],
  '팬 직캠':['Fan-shot','ファン撮影'],
  '방송사 직캠':['Broadcaster','放送局'],
  '같은 채널과 제목의 다른 업로드':['Other uploads with the same title and channel','同じチャンネル・同じタイトルの別の投稿'],
  '제목 날짜':['Title date','タイトルの日付'],
  '게시일':['Published','公開日'],
  '사진 기록':['Photo records','写真記録'],
})
function videoDate(v:Video){
  if(!v.date)return ''
  const prefix=v.dateBasis==='title'?t('제목 날짜'):v.dateBasis==='published'?t('게시일'):''
  return (prefix?prefix+' ':'')+dateText(v.date)
}
export function inHistory(video:Video,history:Record<string,string>){
  return !!history[video.id]||!!video.alternateIds?.some(id=>history[id])
}
export function VideoCard({ video, open:show, interactive = true, pinned, formatLabel=originalLabel }: {pinned?:Video['members'];video:Video;open:()=>void;interactive?:boolean} & LabelFormat) {
  const open=()=>{if(!side(video))show()}
  const state=useWav()
  const saved=inHistory(video,state.saved)
  const watched=inHistory(video,state.watched)
  return <article className="media-card video-card" data-video-id={video.id}>
    <button type="button" className="media-hit" onClick={open} aria-label={t('{0} 재생',formatLabel(recordText(video.title)))}>
      <VideoThumbnail id={video.id} unavailable={video.unavailable}/>
      <span className="video-play"><Play aria-hidden size={17} fill="currentColor"/></span>
    </button>
    <div className="media-info"><div className="mini-meta">{video.signalGuide?video.signalGuide.series+" #"+video.signalGuide.no:video.series?({hayeon:'마법소녀 정하연',chaeyeon:'13년 차 신인 김채연',naseojiyu:'나서지유'})[video.series]:video.fanFocus?t('팬 직캠'):video.broadcast?.cut==='focus'?t('방송사 직캠'):video.catalogGenre&&genreNames[video.catalogGenre]||t(videoLabels[video.kind])}<span>{videoDate(video)}</span></div>
      {video.kind==='fancam'&&video.channel&&<p className="focus-channel">{video.channel}</p>}<h3><button type="button" onClick={open}><span>{formatLabel(recordText(video.title))}</span></button></h3>
      <Cast video={video} pinned={pinned}/>
      {interactive && <div className="card-actions">
        <button type="button" aria-label={t('{0} 시청 {1}',formatLabel(recordText(video.title)),t(watched?'취소':'완료'))} aria-pressed={watched} onClick={()=>toggleItem('watched',video.id,video.alternateIds)}><Check size={15} aria-hidden/>{watched?t('시청 완료'):t('시청 체크')}</button>
        <button type="button" aria-label={t('{0} 보관 {1}',formatLabel(recordText(video.title)),t(saved?'해제':'등록'))} aria-pressed={saved} onClick={()=>toggleItem('saved',video.id,video.alternateIds)}><Bookmark size={15} aria-hidden/>{saved?t('보관됨'):t('보관')}</button>
      </div>}
    </div>
  </article>
}
function InlineFilm({children}:{children:ReactNode}){return <>{children}</>}
export function VideoModal({ video,onClose,children,startAt,autoPlay=false,inline=false,preview=false }: {preview?:boolean;inline?:boolean;autoPlay?:boolean;video:Video;onClose:()=>void;children?:ReactNode;startAt?:number}) {
  useEffect(()=>{void import('../app/activity').then(m=>m.openMedia('video')).catch(()=>{})},[video.id])
  const [loaded,setLoaded]=useState(autoPlay)
  useEffect(()=>{
    if(loaded)void import('../features/issues/personalLog').then(m=>m.remember('videos',video.id,video.members)).catch(()=>{})
    if(loaded)try{localStorage.setItem('wav.os.9.life.last',JSON.stringify(video.id))}catch{/* optional history */}
  },[loaded,video.id])
  const wav=useWav()
  const start=Number.isSafeInteger(startAt) && startAt!>0 ? startAt! : 0
  const frame=useMoment(video.id,loaded,start,preview)
  const Frame=inline?InlineFilm:Modal
  return <Frame label={recordText(video.title)} onClose={onClose} className="video-modal">
    {loaded?<iframe {...frame} className="video-embed" title={recordText(video.title)} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${start?'&start='+start:''}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>:
      <button type="button" className="video-preview" onClick={()=>setLoaded(true)}><VideoThumbnail large id={video.id} unavailable={video.unavailable}/><span className="button primary"><Play size={16} aria-hidden/>{t('YouTube 영상 불러오기')}</span></button>}
    {!inline&&loaded&&<MVCompanion id={video.id} player={frame.ref}/>}
    {!inline&&<><div className="photo-caption"><div><p>{video.channel || t(videoLabels[video.kind])}{video.date?` ${videoDate(video)}`:''}</p>
      {!video.members.length && !!video.tagged?.length && <small>{t('출연 확인 전 ·')+ ' '}{memberNames(video.tagged)}</small>}</div>
      <a className="text-link" href={'#/home/haus/lounge?panel=tv&ch='+(video.kind==='fancam'?2:video.kind==='stage'||video.kind==='signal'?3:1)+'&video='+video.id}>Haus TV로 보기</a><TextLink href={watchAt(video.id)+(start?'&t='+start+'s':'')} external>{t('YouTube 원문')}</TextLink></div>
    <div className="rollContext">{video.broadcast&&<a href={replayLink(video.id)} onClick={onClose}>STAGE REPLAY</a>}
    <button className="text-link send17" onClick={()=>{if(side(video,start,true))onClose()}}>{L('분할 화면에서 보기','Open in split view','分割表示で見る')}</button></div>
    <Cast key={video.id} full video={video}/>
    <div className="rollContext">
      {video.evidence&&video.memberBasis!=='description'&&<Source183 url={video.evidence} label={t('태그 출처')} group={recordText(video.title)}/>}
      {video.date&&<a href={href('archive','photos',{date:video.date})}>{t('같은 날의 사진과 영상')}</a>}
    </div>
    <Suspense fallback={null}><Correction key={video.id} row={video}/></Suspense>
    {getLocale()!=='ko'&&recordText(video.title)!==video.title&&/[가-힣]/u.test(video.title)&&<details className="source-text">
      <summary>{!video.fanFocus&&!video.broadcast&&sourceCopy(video.title)&&t('자동 번역')+' '}{t('원제')}</summary>
      <p lang="ko">{wording(video.title)}</p>
    </details>}
    {!!video.alternateIds?.length&&<details className="alternate-uploads"><summary>{t('같은 채널과 제목의 다른 업로드')} {video.alternateIds.length}</summary>
      <div className="inline-actions">{video.alternateIds.map((id,i)=><TextLink key={id} href={watchAt(id)} external>YouTube {i+2}</TextLink>)}</div></details>}
    <div className="card-actions"><button type="button" aria-pressed={inHistory(video,wav.watched)} onClick={()=>toggleItem('watched',video.id,video.alternateIds)}><Check size={16} aria-hidden/>{t('시청 완료 체크')}</button>
      <button type="button" aria-pressed={inHistory(video,wav.saved)} onClick={()=>toggleItem('saved',video.id,video.alternateIds)}><Bookmark size={16} aria-hidden/>{t('즐겨찾기')}</button></div>
    </>}
    {children}
  </Frame>
}
