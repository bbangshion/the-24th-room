import { StepLabel205 } from '../StepLabel205'
import {Source183} from '../../components/Sources183'
import {useZoom} from '../desktop/Zoom'
import {useEffect,useRef} from 'react'
import {Bookmark} from 'lucide-react'
import {dateText} from '../../app/dates'
import {href} from '../../app/routes'
import {memberIndex} from '../../data/catalog'
import type {Photo} from '../../data/model'
import {nameFor,recordText} from '../../i18n/records'
import {t} from '../../i18n/locale'
import {LazyImage,TextLink} from '../../components/ui'
import {L,storageWarning} from '../os/common'
import {keepPhoto,useRoll} from './roll'
import Correction from './Correction'
import './roll.css'

export type PhotoProps={photo:Photo; photos?:Photo[]; select?:(p:Photo)=>void}
export default function PhotoView({photo:p,photos,select}:PhotoProps){
 const {frame,zoom,reset}=useZoom(p.id)
 const {ids,volatile}=useRoll()
 const saved=ids.includes(p.sameAs||p.id)
 const start=useRef<[number,number]|null>(null)
 const index=photos?.findIndex(x=>x.id===p.id)??-1
 const canPage=!!photos&&!!select&&photos.length>1&&index>=0
 const move=(by:number)=>{
  if(canPage&&photos[index+by])select(photos[index+by])
 }
 useEffect(()=>{
  if(!canPage)return
  function step(e:KeyboardEvent){
   if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||(e.target instanceof Element&&e.target.closest('input,select,textarea,[contenteditable]')))return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
  }
  document.addEventListener('keydown',step)
  return ()=>document.removeEventListener('keydown',step)
 })
 const stamp=p.date?dateText(p.date):p.year?t('{0}년',p.year):t('날짜 미상')
 return <>
 <div ref={frame} className="rollFrame" onTouchStart={e=>{start.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}}
  onTouchCancel={()=>{start.current=null}}
  onTouchEnd={e=>{
    const point=start.current;start.current=null
    if(!point||e.touches.length||!e.changedTouches[0]||(window.visualViewport?.scale??1)>1.05)return
    const dx=e.changedTouches[0].clientX-point[0],dy=e.changedTouches[0].clientY-point[1]
    if(Math.abs(dx)>54&&Math.abs(dx)>1.8*Math.abs(dy))move(dx>0?-1:1)
  }}>
  <LazyImage key={p.id} src={p.albumOriginal||p.high||p.original||p.image} backup={p.image} alt={recordText(p.title)} label={t('원문 보기')} accent={memberIndex.get(p.members[0])?.room.accent}/>
 </div>
 <div className="rollBar">{zoom>1&&<button onClick={reset}>↺ {Math.round(zoom*100)}%</button>}
 {canPage&&<div role="group" aria-label={L('사진 넘기기','Browse photos','写真をめくる')}>
  <button type="button" disabled={!index} aria-label={L('이전 사진','Previous photo','前の写真')} onClick={()=>move(-1)}><StepLabel205 action="prev"/></button>
  <span aria-live="polite">{index+1} / {photos.length}</span>
  <button type="button" disabled={index===photos.length-1} aria-label={L('다음 사진','Next photo','次の写真')} onClick={()=>move(1)}><StepLabel205 action="next"/></button>
 </div>}
 <button type="button" onClick={()=>keepPhoto(p)} aria-pressed={saved}><Bookmark size={16} fill={saved?'currentColor':'none'}/>{saved?L('사진첩에 보관됨','Saved to album','保存済み'):L('사진첩에 보관','Save to album','アルバムに保存')}</button>
 </div>
 {volatile&&<p role="alert">{storageWarning()}</p>}
 <div className="photo-caption">
  <div>{p.credit&&<p>{recordText(p.credit)}</p>}
   <small>{p.origin==='official-blog'||p.origin==='chemi-album'||p.dateBasis==='blog'?t('게시일')+' ':''}<time>{stamp}</time></small>
  </div>
  {p.origin==='cosmo-room'&&p.roomPost&&Array.isArray(p.roomPost.tagged)&&typeof p.roomPost.posted==='string'&&<div className="room190-credit">
   <small>{L('팬 계정의 공개 게시물','Public fan post','ファンの公開投稿')}</small>
   {p.roomPost.posted!==p.date&&<small>{L('X 게시일','Posted on X','X投稿日')} {dateText(p.roomPost.posted)}</small>}
   {!!p.roomPost.tagged.length&&<small>{L('함께 태그된 멤버','Also tagged','一緒にタグ付けされたメンバー')}　{p.roomPost.tagged.map(id=>nameFor(id)).join(', ')}</small>}
  </div>}
  <div className="photo-references">
   {p.albumOriginal&&<TextLink href={p.albumOriginal} external>{L('공식 블로그 사진','Official blog image','公式ブログの写真')}</TextLink>}
   {p.original&&p.original!==p.source&&<TextLink href={p.original} external>{t('큰 사진 보기')}</TextLink>}
   <TextLink href={p.source} external>{p.origin==='cosmo-room'?L('X 게시물 보기','View X post','Xの投稿を見る'):p.origin==='official-x'?'@triplescosmos '+t('원문 보기'):t('원문 보기')}</TextLink>
   {p.gallery&&p.gallery!==p.source&&<TextLink href={p.gallery} external>{t('보관처')}</TextLink>}
   {p.publishedSource&&<Source183 url={p.publishedSource} label={L('게시일','Date','公開日')} group={recordText(p.title)}/>}
   {p.evidence&&<Source183 url={p.evidence} label={L('멤버 정보','Credits','メンバー')} group={recordText(p.title)}/>}
  </div>
 </div>
 <div className="rollContext">
 {p.id.startsWith('gallery7-w16-')&&p.members.length>0&&<small>{p.gallery?L('갤러리 파일 표기','Gallery or file label','ギャラリー・ファイル表記'):L('파일명 기준','File label','ファイル名基準')}</small>}
 {p.members.length?p.members.map(id=><a key={id} href={href('members',id)}>{id} {nameFor(id)}</a>):<span>{L('이 사진의 멤버는 아직 확인하지 못했어요','Members in this photo are unconfirmed','この写真のメンバーは未確認です')}</span>}
 {p.date&&<a href={'#/home/replay?q='+encodeURIComponent(p.date+(p.members.length===1?' '+p.members[0]:''))}>{p.dateBasis==='blog'?L('게시일 기준 무대 후보','Stages near publication','掲載日のステージ候補'):L('같은 날짜의 무대 후보','Stages on this date','同日のステージ候補')}</a>}
 {p.date&&<a href={href('archive','photos',{date:p.date})}>{L('같은 날의 사진과 영상','More from this date','同じ日の写真と動画')}</a>}
 </div>
 <Correction key={p.id} row={p}/>
 </>
}
