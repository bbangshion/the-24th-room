import type { ReactNode } from 'react'
import { Bookmark, Check, Heart, Play } from 'lucide-react'
import { useState } from 'react'
import { dateText } from '../app/dates'
import { href } from '../app/routes'
import { toggleItem, useWav } from '../app/wavState'
import { eventLabels, memberIndex, namesOf, thumbOf, videoLabels, watchAt } from '../data/catalog'
import { media, useFeed } from '../data/DataSyncService'
import type { Activity, Member, Objekt, Photo, Video } from '../data/model'
import { External, LazyImage, Modal, TextLink, styleVar } from './ui'

export function MemberPortrait({ member, className = '', high=false }: { member: Member; className?:string; high?:boolean }) {
  const { value }=useFeed('latest')
  const official=value.officialPortraits[member.id]
  const image=high?official?.high || official?.image:official?.image
  return <LazyImage src={image || (high?member.portrait.high:member.portrait.image)} backup={member.portrait.image} alt={`${member.ko} 프로필 사진`} label={member.id} accent={member.room.accent} className={className}/>
}
export function PortraitCredit({ member }: {member:Member}) {
  const {value}=useFeed('latest')
  const source=value.officialPortraits[member.id] || member.portrait
  return <External href={source.source} className="credit">{source.credit || '사진 출처'}</External>
}
export function MemberCard({ member, room = false }: {member:Member; room?:boolean}) {
  return <a className="member-card" href={href(room?'exhibition':'members',member.id)} style={styleVar('--member-accent',member.room.accent)}>
    <MemberPortrait member={member} />
    <div className="member-card-info"><span className="eyebrow">{member.id}</span><strong>{room?member.room.title:member.ko}</strong><span>{room?member.ko:member.en}</span></div>
  </a>
}
export function ActivityLine({ item }: {item:Activity}) {
  const status=item.status==='postponed'?'연기':item.status==='cancelled'?'취소':undefined
  return <article className="activity-line">
    <time dateTime={item.date}>{dateText(item.date)}{item.time && <small>{item.time} KST</small>}</time>
    <div className="activity-body"><span className="meta-label">{eventLabels[item.type]}{status && ` · ${status}`}{item.localDate && ' · 현지 날짜'}</span>
      <h3><External href={item.source}>{item.title}</External></h3>{item.detail && item.detail!==item.title && <p>{item.detail}</p>}</div>
  </article>
}
export function PhotoCard({ photo, open }: {photo:Photo;open:()=>void}) {
  const first=memberIndex.get(photo.members[0])
  return <article className="media-card photo-card">
    <button type="button" className="media-hit" onClick={open} aria-label={`${photo.title} 열기`}><LazyImage src={photo.image} backup={photo.original} alt={photo.title} accent={first?.room.accent} label={first?.id || 'PHOTO'}/></button>
    <div className="media-info"><div className="mini-meta">{photo.era || (photo.reference?'원문 아카이브':'PHOTO')}<span>{photo.date?dateText(photo.date):photo.year?`${photo.year}년`:''}</span></div>
      <h3><button type="button" onClick={open}>{photo.title}</button></h3></div>
  </article>
}
export function PhotoModal({ photo, onClose }: {photo:Photo;onClose:()=>void}) {
  return <Modal label={photo.title} onClose={onClose} className="photo-modal">
    <LazyImage src={photo.high || photo.original || photo.image} backup={photo.image} alt={photo.title} label={photo.members[0]} accent={memberIndex.get(photo.members[0])?.room.accent}/>
    <div className="photo-caption"><div>{photo.credit && <p>{photo.credit}</p>}<small>{photo.date?dateText(photo.date):photo.year?`${photo.year}년`:'날짜 미상'}{photo.reference && ' · 원문 아카이브 표기'}</small></div>
      <TextLink href={photo.source} external>원문 보기</TextLink></div>
  </Modal>
}
export function VideoCard({ video, open, interactive = true }: {video:Video;open:()=>void;interactive?:boolean}) {
  const state=useWav()
  const saved=!!state.saved[video.id]
  const watched=!!state.watched[video.id]
  return <article className="media-card video-card">
    <button type="button" className="media-hit" onClick={open} aria-label={`${video.title} 재생`}>
      <LazyImage src={video.unavailable?undefined:thumbOf(video.id)} alt="" label="VIDEO" />
      <span className="video-play"><Play aria-hidden size={17} fill="currentColor"/></span>
    </button>
    <div className="media-info"><div className="mini-meta">{videoLabels[video.kind]}<span>{video.date?dateText(video.date):''}</span></div><h3><button type="button" onClick={open}>{video.title}</button></h3>
      {interactive && <div className="card-actions">
        <button type="button" aria-label={`${video.title} 시청 ${watched?'취소':'완료'}`} aria-pressed={watched} onClick={()=>toggleItem('watched',video.id)}><Check size={15} aria-hidden/>{watched?'시청 완료':'시청 체크'}</button>
        <button type="button" aria-label={`${video.title} 보관 ${saved?'해제':'등록'}`} aria-pressed={saved} onClick={()=>toggleItem('saved',video.id)}><Bookmark size={15} aria-hidden/>{saved?'보관됨':'보관'}</button>
      </div>}
    </div>
  </article>
}
export function VideoModal({ video,onClose,children }: {video:Video;onClose:()=>void;children?:ReactNode}) {
  const [loaded,setLoaded]=useState(false)
  const wav=useWav()
  return <Modal label={video.title} onClose={onClose} className="video-modal">
    {loaded?<iframe className="video-embed" title={video.title} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>:
      <button type="button" className="video-preview" onClick={()=>setLoaded(true)}><LazyImage src={video.unavailable?undefined:thumbOf(video.id)} alt="" label="VIDEO"/><span className="button primary"><Play size={16} aria-hidden/>YouTube 영상 불러오기</span></button>}
    <div className="photo-caption"><div><p>{video.channel || videoLabels[video.kind]}{video.date?` · ${dateText(video.date)}`:''}</p>
      {video.members.length>0 && <small>{namesOf(video.members)}</small>}{!video.members.length && !!video.tagged?.length && <small>출연 확인 전 · {namesOf(video.tagged)}</small>}</div>
      <TextLink href={watchAt(video.id)} external>YouTube 원문</TextLink></div>
    <div className="card-actions"><button type="button" aria-pressed={!!wav.watched[video.id]} onClick={()=>toggleItem('watched',video.id)}><Check size={16} aria-hidden/>시청 완료 체크</button>
      <button type="button" aria-pressed={!!wav.saved[video.id]} onClick={()=>toggleItem('saved',video.id)}><Bookmark size={16} aria-hidden/>즐겨찾기</button></div>
    {children}
  </Modal>
}
export function ObjektActions({ item }: {item:Objekt}) {
  const state=useWav(), owned=!!state.owned[item.id], wish=!!state.wish[item.id]
  return <div className="card-actions">
    <button type="button" aria-label={`${item.title} 소장 ${owned?'해제':'등록'}`} aria-pressed={owned} onClick={()=>toggleItem('owned',item.id)}><Check size={15} aria-hidden/>{owned?'소장 중':'소장'}</button>
    <button type="button" aria-label={`${item.title} 위시 ${wish?'해제':'등록'}`} aria-pressed={wish} onClick={()=>toggleItem('wish',item.id)}><Heart size={15} aria-hidden/>{wish?'위시 등록됨':'위시'}</button>
  </div>
}
export function ObjektCard({ item, open }: {item:Objekt;open:()=>void}) {
  return <article className="media-card objekt-card">
    <button type="button" className="media-hit" aria-label={`${item.title} 열기`} onClick={open}><LazyImage src={item.image} backup={item.original} alt={item.title} label={item.serial} accent={item.colour || memberIndex.get(item.members[0])?.room.accent}/></button>
    <div className="media-info"><div className="mini-meta">{item.season}<span>{item.klass}</span></div><h3><button type="button" onClick={open}>{item.title}</button></h3><ObjektActions item={item}/></div>
  </article>
}
export function ObjektModal({ item,onClose }: {item:Objekt;onClose:()=>void}) {
  const [back,setBack]=useState(false)
  const origin=media(item.original || item.image)
  return <Modal label={item.title} onClose={onClose} className="objekt-modal"><LazyImage src={back?item.back:item.original || item.image} backup={back?undefined:item.image} alt={`${item.title} ${back?'뒷면':'앞면'}`} label={item.serial} accent={item.colour}/>
    <div className="photo-caption"><div><p>{item.season} · {item.klass} · {item.serial}</p><small>{namesOf(item.members) || '단체 Objekt'}{item.date?` · 등록 ${dateText(item.date)}`:''}</small></div>
    {item.back && <button className="button outline" type="button" onClick={()=>setBack(!back)}>{back?'앞면 보기':'뒷면 보기'}</button>}</div>
    <ObjektActions item={item}/><div className="inline-actions"><TextLink href={item.source} external>카탈로그 출처</TextLink>{origin && <TextLink href={origin} external>고화질 원본</TextLink>}</div>
  </Modal>
}
