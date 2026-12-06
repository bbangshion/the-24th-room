import { activityTitle, memberName, memberNames, recordText } from '../i18n/records'
import { t } from '../i18n/locale'
import type { ReactNode } from 'react'
import { Bookmark, Check, Heart, Play } from 'lucide-react'
import { useState } from 'react'
import { dateText } from '../app/dates'
import { href } from '../app/routes'
import { toggleItem, useWav } from '../app/wavState'
import { eventLabels, memberIndex, thumbOf, videoLabels, watchAt } from '../data/catalog'
import { media, useFeed } from '../data/DataSyncService'
import type { Activity, Member, Objekt, Photo, Video } from '../data/model'
import { External, LazyImage, Modal, TextLink, styleVar } from './ui'

export function MemberPortrait({ member, className = '', high=false }: { member: Member; className?:string; high?:boolean }) {
  const { value }=useFeed('latest')
  const official=value.officialPortraits[member.id]
  const image=high?official?.high || official?.image:official?.image
  return <LazyImage src={image || (high?member.portrait.high:member.portrait.image)} backup={member.portrait.image} alt={t('{0} 프로필 사진',memberName(member))} label={member.id} accent={member.room.accent} className={className}/>
}
export function PortraitCredit({ member }: {member:Member}) {
  const {value}=useFeed('latest')
  const source=value.officialPortraits[member.id] || member.portrait
  return <External href={source.source} className="credit">{source.credit || t('사진 출처')}</External>
}
export function MemberCard({ member, room = false }: {member:Member; room?:boolean}) {
  return <a className="member-card" href={href(room?'exhibition':'members',member.id)} style={styleVar('--member-accent',member.room.accent)}>
    <MemberPortrait member={member} />
    <div className="member-card-info"><span className="eyebrow">{member.id}</span><strong>{room?member.room.title:memberName(member)}</strong><span>{room?memberName(member):memberName(member)===member.en?member.fullNameEn:member.en}</span></div>
  </a>
}
export function ActivityLine({ item }: {item:Activity}) {
  const status=item.status==='postponed'?t('연기'):item.status==='cancelled'?t('취소'):undefined
  return <article className="activity-line">
    <time dateTime={item.date}>{dateText(item.date)}{item.time && <small>{item.time} KST</small>}</time>
    <div className="activity-body"><span className="meta-label">{t(eventLabels[item.type])}{status && ` · ${status}`}{item.localDate && t(' · 현지 날짜')}</span>
      <h3><External href={item.source}>{activityTitle(item)}</External></h3>{item.detail && item.detail!==item.title && <p>{recordText(item.detail)}</p>}</div>
  </article>
}
export function PhotoCard({ photo, open }: {photo:Photo;open:()=>void}) {
  const first=memberIndex.get(photo.members[0])
  return <article className="media-card photo-card">
    <button type="button" className="media-hit" onClick={open} aria-label={t('{0} 열기',recordText(photo.title))}><LazyImage src={photo.image} backup={photo.original} alt={recordText(photo.title)} accent={first?.room.accent} label={first?.id || 'PHOTO'}/></button>
    <div className="media-info"><div className="mini-meta">{photo.era || (photo.reference?t('원문 아카이브'):'PHOTO')}<span>{photo.date?dateText(photo.date):photo.year?t('{0}년',photo.year):''}</span></div>
      <h3><button type="button" onClick={open}>{recordText(photo.title)}</button></h3></div>
  </article>
}
export function PhotoModal({ photo, onClose }: {photo:Photo;onClose:()=>void}) {
  return <Modal label={recordText(photo.title)} onClose={onClose} className="photo-modal">
    <LazyImage src={photo.high || photo.original || photo.image} backup={photo.image} alt={recordText(photo.title)} label={photo.members[0]} accent={memberIndex.get(photo.members[0])?.room.accent}/>
    <div className="photo-caption"><div>{photo.credit && <p>{photo.credit}</p>}<small>{photo.date?dateText(photo.date):photo.year?t('{0}년',photo.year):t('날짜 미상')}{photo.reference && t(' · 원문 아카이브 표기')}</small></div>
      <TextLink href={photo.source} external>{t('원문 보기')}</TextLink></div>
  </Modal>
}
export function VideoCard({ video, open, interactive = true }: {video:Video;open:()=>void;interactive?:boolean}) {
  const state=useWav()
  const saved=!!state.saved[video.id]
  const watched=!!state.watched[video.id]
  return <article className="media-card video-card">
    <button type="button" className="media-hit" onClick={open} aria-label={t('{0} 재생',recordText(video.title))}>
      <LazyImage src={video.unavailable?undefined:thumbOf(video.id)} alt="" label="VIDEO" />
      <span className="video-play"><Play aria-hidden size={17} fill="currentColor"/></span>
    </button>
    <div className="media-info"><div className="mini-meta">{t(videoLabels[video.kind])}<span>{video.date?dateText(video.date):''}</span></div><h3><button type="button" onClick={open}>{recordText(video.title)}</button></h3>
      {interactive && <div className="card-actions">
        <button type="button" aria-label={t('{0} 시청 {1}',video.title,t(watched?'취소':'완료'))} aria-pressed={watched} onClick={()=>toggleItem('watched',video.id)}><Check size={15} aria-hidden/>{watched?t('시청 완료'):t('시청 체크')}</button>
        <button type="button" aria-label={t('{0} 보관 {1}',video.title,t(saved?'해제':'등록'))} aria-pressed={saved} onClick={()=>toggleItem('saved',video.id)}><Bookmark size={15} aria-hidden/>{saved?t('보관됨'):t('보관')}</button>
      </div>}
    </div>
  </article>
}
export function VideoModal({ video,onClose,children }: {video:Video;onClose:()=>void;children?:ReactNode}) {
  const [loaded,setLoaded]=useState(false)
  const wav=useWav()
  return <Modal label={recordText(video.title)} onClose={onClose} className="video-modal">
    {loaded?<iframe className="video-embed" title={recordText(video.title)} src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>:
      <button type="button" className="video-preview" onClick={()=>setLoaded(true)}><LazyImage src={video.unavailable?undefined:thumbOf(video.id)} alt="" label="VIDEO"/><span className="button primary"><Play size={16} aria-hidden/>{t('YouTube 영상 불러오기')}</span></button>}
    <div className="photo-caption"><div><p>{video.channel || videoLabels[video.kind]}{video.date?` · ${dateText(video.date)}`:''}</p>
      {video.members.length>0 && <small>{memberNames(video.members)}</small>}{!video.members.length && !!video.tagged?.length && <small>{t('출연 확인 전 ·')+ ' '}{memberNames(video.tagged)}</small>}</div>
      <TextLink href={watchAt(video.id)} external>{t('YouTube 원문')}</TextLink></div>
    <div className="card-actions"><button type="button" aria-pressed={!!wav.watched[video.id]} onClick={()=>toggleItem('watched',video.id)}><Check size={16} aria-hidden/>{t('시청 완료 체크')}</button>
      <button type="button" aria-pressed={!!wav.saved[video.id]} onClick={()=>toggleItem('saved',video.id)}><Bookmark size={16} aria-hidden/>{t('즐겨찾기')}</button></div>
    {children}
  </Modal>
}
export function ObjektActions({ item }: {item:Objekt}) {
  const state=useWav(), owned=!!state.owned[item.id], wish=!!state.wish[item.id]
  return <div className="card-actions">
    <button type="button" aria-label={t('{0} 소장 {1}',item.title,t(owned?'해제':'등록'))} aria-pressed={owned} onClick={()=>toggleItem('owned',item.id)}><Check size={15} aria-hidden/>{owned?t('소장 중'):t('소장')}</button>
    <button type="button" aria-label={t('{0} 위시 {1}',item.title,t(wish?'해제':'등록'))} aria-pressed={wish} onClick={()=>toggleItem('wish',item.id)}><Heart size={15} aria-hidden/>{wish?t('위시 등록됨'):t('위시')}</button>
  </div>
}
export function ObjektCard({ item, open }: {item:Objekt;open:()=>void}) {
  return <article className="media-card objekt-card">
    <button type="button" className="media-hit" aria-label={t('{0} 열기',recordText(item.title))} onClick={open}><LazyImage src={item.image} backup={item.original} alt={recordText(item.title)} label={item.serial} accent={item.colour || memberIndex.get(item.members[0])?.room.accent}/></button>
    <div className="media-info"><div className="mini-meta">{item.season}<span>{item.klass}</span></div><h3><button type="button" onClick={open}>{recordText(item.title)}</button></h3><ObjektActions item={item}/></div>
  </article>
}
export function ObjektModal({ item,onClose }: {item:Objekt;onClose:()=>void}) {
  const [back,setBack]=useState(false)
  const origin=media(item.original || item.image)
  return <Modal label={recordText(item.title)} onClose={onClose} className="objekt-modal"><LazyImage src={back?item.back:item.original || item.image} backup={back?undefined:item.image} alt={`${recordText(item.title)} ${back?t('뒷면'):t('앞면')}`} label={item.serial} accent={item.colour}/>
    <div className="photo-caption"><div><p>{item.season} · {item.klass} · {item.serial}</p><small>{memberNames(item.members) || t('단체 Objekt')}{item.date?t(' · 등록 {0}',dateText(item.date)):''}</small></div>
    {item.back && <button className="button outline" type="button" onClick={()=>setBack(!back)}>{back?t('앞면 보기'):t('뒷면 보기')}</button>}</div>
    <ObjektActions item={item}/><div className="inline-actions"><TextLink href={item.source} external>{t('카탈로그 출처')}</TextLink>{origin && <TextLink href={origin} external>{t('고화질 원본')}</TextLink>}</div>
  </Modal>
}
