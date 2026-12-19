import './liveCopy'
import {displayText,OriginalCaption} from '../instagram/caption'
import './live.css'
import { ChevronDown, ChevronUp, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { dateText } from '../../app/dates'
import { LazyImage, Modal, TextLink } from '../../components/ui'
import { availableInstagramAsset } from '../../data/instagramSchema.mjs'
import type { InstagramPost } from '../../data/instagramSchema.mjs'
import { t } from '../../i18n/locale'
import { mirroredUrl, useLiveArchive } from './useLiveArchive'

function NativeVideo({src,poster,onFailure}:{src:string;poster?:string;onFailure:()=>void}) {
  const ref=useRef<HTMLVideoElement>(null)
  useEffect(()=>{
    const player=ref.current
    if (!player) return
    player.src=src
    void player.play().catch(()=>{})
    return ()=>{
      player.pause()
      player.removeAttribute('src')
      player.load()
    }
  },[src])
  return <video ref={ref} poster={poster} preload="metadata" playsInline controls onError={onFailure} aria-label={t('릴스 재생')}/>
}

type Playback='poster'|'native'|'embed'
export default function NativeReelsViewer({posts,close}:{posts:readonly InstagramPost[];close:()=>void}) {
  const [index,setIndex]=useState(0)
  const post=posts[Math.min(index,posts.length-1)]
  const [selected,setSelected]=useState<{id:string;mode:Playback;failed?:boolean}>()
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
  const src=mirroredUrl(value,post.id,0,'video')
  const posterior=mirroredUrl(value,post.id,0,'poster') ?? availableInstagramAsset(post.assets.find(asset=>asset.kind==='video')?.preview)
  const go=(by:number)=>{
    const next=index+by
    if (next<0||next>=posts.length) return
    setSelected(undefined)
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
      <div className="reels-stage" onPointerDown={event=>{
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
        {playback==='native'&&src?<NativeVideo key={post.id+src} src={src} poster={posterior}
          onFailure={()=>setSelected({id:post.id,mode:'poster',failed:true})}/>:
          playback==='embed'?<iframe key={post.id} src={post.permalink+'embed/captioned/'} title={t('릴스 재생')}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            allow="autoplay; encrypted-media; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:
            <>
              <LazyImage key={post.id} src={posterior} alt="" label="@triplescosmos" className="reels-poster"/>
              <button className="button primary reels-play" type="button" onClick={()=>setSelected({id:post.id,mode:src?'native':'embed'})}>
                <Play size={17} aria-hidden/>{t(src?'보관 원본 재생':'릴스 재생')}
              </button>
            </>}
      </div>
      <nav className="reels-navigation" aria-label={t('릴스 모아보기')}>
        <button type="button" className="icon-button" aria-label={t('이전 릴스')} disabled={index===0}
          onClick={()=>go(-1)}><ChevronUp size={19} aria-hidden/></button>
        <span className="live-number" aria-live="polite">{index+1} / {posts.length}</span>
        <button type="button" className="icon-button" aria-label={t('다음 릴스')} disabled={index>=posts.length-1}
          onClick={()=>go(1)}><ChevronDown size={19} aria-hidden/></button>
      </nav>
      <div className="reels-copy">
        <div className="mini-meta"><span>@triplescosmos</span><time dateTime={post.timestamp??post.day}>{dateText(post.day)}</time></div>
        {post.caption&&<><p>{displayText(post)}</p><OriginalCaption post={post}/></>}
        {selected?.id===post.id&&selected.failed&&<p role="status">{t('재생에 실패했어요. 공식 임베드나 원문에서 열 수 있어요')}</p>}
        <div className="inline-actions">
          {playback!=='embed'&&<button type="button" className="button outline" onClick={()=>setSelected({id:post.id,mode:'embed'})}>{t('공식 임베드 열기')}</button>}
          {playback!=='poster'&&<button type="button" className="button outline" onClick={()=>setSelected(undefined)}>{t('미리보기로 돌아가기')}</button>}
          <TextLink href={post.permalink} external>{t('원본 릴스 열기')}</TextLink>
        </div>
      </div>
    </div>
  </Modal>
}
