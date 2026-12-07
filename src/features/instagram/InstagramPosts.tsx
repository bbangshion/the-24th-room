import '../../i18n/v7-copy'
import { ArrowLeft, ArrowRight, Camera, Clapperboard, Layers } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { dateText,kstTimestamp } from '../../app/dates'
import { href } from '../../app/routes'
import { Empty, Eyebrow, Modal, LazyImage, SectionTitle, Tabs, TextLink, TextSearch, Pagination, usePagination } from '../../components/ui'
import { instagramProfile } from '../../data/instagramSchema.mjs'
import type { InstagramPost } from '../../data/instagramSchema.mjs'
import { matchWords, searchText } from '../../data/search'
import { t, uiCopy } from '../../i18n/locale'
import { useInstagramFeed } from './useInstagramFeed'
import './instagram.css'

const modes=[['all','전체'],['image','사진'],['carousel','캐러셀'],['video','릴스·영상']] as const
const types={image:'사진',carousel:'캐러셀',video:'릴스·영상'} as const
const displayText=(post:InstagramPost)=>uiCopy(post.caption)
const title=(post:InstagramPost)=>post.label || (displayText(post).split('\n').find(Boolean) ?? '').slice(0,72) || t(types[post.kind])
const poster=(post:InstagramPost)=>post.assets.find(asset=>asset.preview || asset.kind==='image' && asset.original)
const bySearch=(post:InstagramPost)=>searchText([post.caption,post.label,post.day,post.id,'triplescosmos'].filter(Boolean).join(' '))

function PostDialog({post,close}:{post:InstagramPost;close:()=>void}) {
  const [position,setPosition]=useState(0)
  const [embed,setEmbed]=useState(false)
  const [playing,setPlaying]=useState(false)
  const [videoUnavailable,setVideoUnavailable]=useState(false)
  const asset=post.assets[position]
  const count=post.assets.length
  const move=(delta:number)=>{
    setPosition(Math.max(0,Math.min(count-1,position+delta)))
    setPlaying(false)
    setVideoUnavailable(false)
  }
  const canonical=post.permalink
  const stamp=post.timestamp? kstTimestamp(post.timestamp) : dateText(post.day)
  return <Modal label={title(post)} onClose={close} className="instagram-dialog">
    <div className="instagram-viewer" onKeyDown={event=>{
      if (count<2 || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLVideoElement) return
      if (event.key==='ArrowLeft' || event.key==='ArrowRight') { event.preventDefault();move(event.key==='ArrowLeft'?-1:1) }
    }}>
      {asset?.kind==='video' && asset.original && playing && !videoUnavailable
        ? <video key={position} className="instagram-clip" src={asset.original} poster={asset.preview} controls playsInline autoPlay preload="none" onError={()=>setVideoUnavailable(true)}/>
        : <LazyImage key={position} className="instagram-full" src={asset?.kind==='image'?asset.original || asset.preview:asset?.preview}
          backup={asset?.kind==='image'?asset.preview:undefined} alt={title(post)} label="@triplescosmos"/>}
      {asset?.kind==='video' && asset.original && !playing && <button className="button outline" onClick={()=>setPlaying(true)} type="button"><Clapperboard size={16} aria-hidden/>{t('동영상 재생')}</button>}
      {count>1 && <nav className="instagram-slides" aria-label={t('캐러셀')}>
        <button type="button" className="icon-button" onClick={()=>move(-1)} disabled={position===0} aria-label={t('이전 사진')}><ArrowLeft size={18} aria-hidden/></button>
        <span role="status">{t('슬라이드 {0} / {1}',position+1,count)}</span>
        <button type="button" className="icon-button" onClick={()=>move(1)} disabled={position===count-1} aria-label={t('다음 사진')}><ArrowRight size={18} aria-hidden/></button>
      </nav>}
    </div>
    <div className="instagram-caption"><div className="mini-meta">@triplescosmos · <time dateTime={post.timestamp ?? post.day}>{stamp}</time></div>
      {displayText(post)?<p>{displayText(post)}</p>:<p>{t('원문에서 문구 보기')}</p>}
    </div>
    <div className="inline-actions">
      {asset?.kind==='image' && asset.original && <TextLink href={asset.original} external>{t('고해상도 보기')}</TextLink>}
      <TextLink href={canonical} external>{t('원문 게시물 열기')}</TextLink>
      {!embed && <button type="button" className="button outline" onClick={()=>setEmbed(true)}>{t('원본 게시물 불러오기')}</button>}
    </div>
    {embed && <iframe className="instagram-embed" src={canonical+'embed/captioned/'} title={t('원문 게시물 열기')}
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      allow="encrypted-media; fullscreen" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>}
  </Modal>
}

function PostCard({post,open,compact}:{post:InstagramPost;open:()=>void;compact:boolean}) {
  const cover=poster(post)
  const Icon=post.kind==='carousel'?Layers:post.kind==='video'?Clapperboard:Camera
  return <article className={'instagram-card'+(compact?' instagram-small':'')}>
    <button className="media-hit instagram-hit" type="button" onClick={open} aria-label={t('게시물 보기')+' · '+title(post)}>
      <LazyImage src={cover?.preview ?? cover?.original} alt={title(post)} label="@triplescosmos"/>
      <Icon aria-hidden size={19} className="instagram-mark"/>
    </button>
    <div className="instagram-card-copy">
      <div className="mini-meta">@triplescosmos <time dateTime={post.day}>{dateText(post.day)}</time></div>
      <h3><button type="button" onClick={open}>{title(post)}</button></h3>
      {!compact && displayText(post) && <p>{displayText(post)}</p>}
    </div>
  </article>
}

export default function InstagramPosts({compact=false}:{compact?:boolean}) {
  const {feed,status}=useInstagramFeed()
  const [query,setQuery]=useState('')
  const [mode,setMode]=useState<typeof modes[number][0]>('all')
  const [opened,setOpened]=useState<string|null>(null)
  const text=useDeferredValue(query)
  const rows=compact?feed.items.slice(0,2):feed.items.filter(post=>(mode==='all'||post.kind===mode) && matchWords(bySearch(post),text))
  const {rows:visible,section,move,page,size}=usePagination(rows,mode+'|'+text,compact?2:9)
  const post=feed.items.find(item=>item.id===opened)
  return <section className="instagram-feed" aria-label={t('공식 인스타그램')}>
    <SectionTitle tag="@triplescosmos" title={t('공식 인스타그램')}>
      <TextLink href={compact?href('media','instagram'):instagramProfile} external={!compact}>{t(compact?'전체 게시물 보기':'공식 계정 보기')}</TextLink>
    </SectionTitle>
    {!compact && <><p className="feed-note">{t('사진과 게시 문구, 원본 링크를 날짜순으로')}</p>
      <div className="instagram-controls"><TextSearch label={t('인스타그램 검색')} value={query} onChange={setQuery}/>
        <Tabs label={t('게시물 유형')} value={mode} choices={modes} onChange={setMode}/></div></>}
    <div className="instagram-status"><Eyebrow>{feed.syncedAt?t('최근 반영 · {0}',kstTimestamp(feed.syncedAt) ?? ''):t('출처를 확인한 게시물')}</Eyebrow>
      {!compact && <span aria-live="polite">{t('게시물 {0}개',rows.length)}</span>}</div>
    {status==='retained' && <p className="feed-note" role="status">{t('이전 피드 표시 중')}</p>}
    {visible.length?<div className={'instagram-grid'+(compact?' instagram-summary':'')} ref={section}>
      {visible.map(item=><PostCard key={item.id} post={item} open={()=>setOpened(item.id)} compact={compact}/>)}
    </div>:<Empty action={<TextLink href={instagramProfile} external>{t('공식 계정 보기')}</TextLink>}>{t(status==='idle'?'업데이트된 게시물을 불러오는 중':'일치하는 게시물이 없어요')}</Empty>}
    {!compact && <Pagination page={page} size={size} total={rows.length} change={move}/>}
    {post && <PostDialog key={post.id} post={post} close={()=>setOpened(null)}/>}
  </section>
}
