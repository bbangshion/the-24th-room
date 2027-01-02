import { StepLabel205 } from '../StepLabel205'
import {Clip,clips} from '../instagram/Clip'
import {InstagramEmbed} from '../instagram/InstagramEmbed'
import './liveCopy'
import {displayText,OriginalCaption} from '../instagram/caption'
import './live.css'
import { Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { dateText } from '../../app/dates'
import { LazyImage, Modal, TextLink } from '../../components/ui'
import { availableInstagramAsset } from '../../data/instagramSchema.mjs'
import type { InstagramPost } from '../../data/instagramSchema.mjs'
import { t } from '../../i18n/locale'
import { mirroredUrl, useLiveArchive } from './useLiveArchive'

type Playback='poster'|'native'|'inline'|'embed'
function mediaSlot(post:InstagramPost){
  return Math.max(0,post.assets.findIndex(a=>a.kind==='video'))
}
// Pick exactly once per gesture. A delayed mirror response must not
// interrupt an Instagram player which the user is already watching.
function openInline(post:InstagramPost,mirror?:string):{id:string;mode:Playback}{
  const slot=mediaSlot(post)
  const direct=clips(post.id,slot,mirror,post.assets.find(a=>a.kind==='video')?.original)
  return {id:post.id,mode:direct.length?'inline':'embed'}
}
export default function NativeReelsViewer({posts,close,startAt,mirror}:{startAt?:number;mirror?:string;posts:readonly InstagramPost[];close:()=>void}) {
  const [index,setIndex]=useState(startAt??0)
  const post=posts[Math.min(index,posts.length-1)]
  const [selected,setSelected]=useState<{id:string;mode:Playback}|undefined>(()=>startAt!=null&&post?openInline(post,mirror):undefined)
  const pointer=useRef<{id:number;x:number;y:number}|null>(null)
  const {value}=useLiveArchive('mirrors',post?.day.slice(0,7)??'')
  useEffect(()=>{
    const pause=()=>{
      if (document.hidden) { setSelected(undefined);pointer.current=null }
    }
    document.addEventListener('visibilitychange',pause)
    return ()=>document.removeEventListener('visibilitychange',pause)
  },[])
  if (!post) return null
  const playback=selected?.id===post.id?selected.mode:'poster'
  const slot=mediaSlot(post)
  const sources=clips(post.id,slot,mirroredUrl(value,post.id,slot,'video')??(index===startAt?mirror:undefined),post.assets.find(a=>a.kind==='video')?.original)
  const src=sources[0]
  const embedded=playback==='embed'
  const embed=()=>setSelected({id:post.id,mode:'embed'})
  const posterior=mirroredUrl(value,post.id,slot,'poster') ?? availableInstagramAsset(post.assets.find(asset=>asset.kind==='video')?.preview)
  const go=(by:number)=>{
    const next=index+by
    if (next<0||next>=posts.length) return
    setSelected(playback==='inline'||playback==='embed'?openInline(posts[next],mirroredUrl(value,posts[next].id,mediaSlot(posts[next]),'video')):undefined)
    setIndex(next)
  }
  return <Modal label={t('릴스 모아보기')} onClose={close} className="native-reels">
    <div className="reels-content" onKeyDown={event=>{
      if (event.target instanceof HTMLVideoElement || event.altKey || event.metaKey || event.ctrlKey) return
      if (event.key==='ArrowDown'||event.key==='ArrowUp'||event.key==='ArrowLeft'||event.key==='ArrowRight') {
        event.preventDefault()
        go(event.key==='ArrowDown'||event.key==='ArrowRight'?1:-1)
      }
    }}>
      <div className={embedded?"reels-stage igActive":"reels-stage"} onPointerDown={event=>{
        if (event.pointerType==='mouse' || event.target instanceof Element && event.target.closest('button, video, iframe, a')) return
        pointer.current={id:event.pointerId,x:event.clientX,y:event.clientY}
        event.currentTarget.setPointerCapture(event.pointerId)
      }} onPointerCancel={()=>{pointer.current=null}} onLostPointerCapture={()=>{pointer.current=null}}
        onPointerUp={event=>{
          const start=pointer.current
          pointer.current=null
          if (start?.id!==event.pointerId) return
          const delta=event.clientY-start.y
          if (Math.abs(delta)>44 && Math.abs(delta)>Math.abs(event.clientX-start.x)*1.2) go(delta<0?1:-1)
        }}>
        {embedded?<InstagramEmbed key={post.id} permalink={post.permalink}/>:
         playback==='native'||playback==='inline'?<Clip postId={post.id} onEmbed={embed} slot={slot} key={post.id} urls={sources} poster={posterior} permalink={post.permalink}/>:
            <>
              <LazyImage key={post.id} src={posterior} alt="" label="@triplescosmos" className="reels-poster"/>
              <button className="button primary reels-play" type="button" onClick={()=>setSelected({id:post.id,mode:'native'})}>
                <Play size={17} aria-hidden/>{t(src?'보관 원본 재생':'릴스 재생')}
              </button>
            </>}
      </div>
      <nav className="reels-navigation" aria-label={t('릴스 모아보기')}>
        <button type="button" className="icon-button" aria-label={t('이전 릴스')} disabled={index===0}
          onClick={()=>go(-1)}><StepLabel205 action="prev"/></button>
        <span className="live-number" aria-live="polite">{index+1} / {posts.length}</span>
        <button type="button" className="icon-button" aria-label={t('다음 릴스')} disabled={index>=posts.length-1}
          onClick={()=>go(1)}><StepLabel205 action="next"/></button>
      </nav>
      <div className="reels-copy">
        <div className="mini-meta"><span>@triplescosmos</span><time dateTime={post.timestamp??post.day}>{dateText(post.day)}</time></div>
        {post.caption&&<><p>{displayText(post)}</p><OriginalCaption post={post}/></>}
        <div className="inline-actions">
          {playback!=='poster'&&<button type="button" className="button outline" onClick={()=>setSelected(undefined)}>{t('미리보기로 돌아가기')}</button>}
          {playback==='poster'&&<button type="button" className="button outline" onClick={embed}>{t('인스타그램 영상 플레이어')}</button>}
          {playback==='poster'&&<TextLink href={post.permalink} external>{t('원본 릴스 열기')}</TextLink>}
        </div>
      </div>
    </div>
  </Modal>
}
