import '../../i18n/v7-copy'
import '../live/liveCopy'
import { ArrowLeft, ArrowRight, Camera, Clapperboard, Layers, Play } from 'lucide-react'
import { lazy, Suspense, useDeferredValue, useMemo, useState } from 'react'
import { dateText,kstTimestamp } from '../../app/dates'
import { href } from '../../app/routes'
import { Empty, Eyebrow, Modal, LazyImage, SectionTitle, Select, Tabs, TextLink, TextSearch, Pagination, usePagination } from '../../components/ui'
import { availableInstagramAsset, instagramProfile } from '../../data/instagramSchema.mjs'
import type { InstagramPost } from '../../data/instagramSchema.mjs'
import { searchText } from '../../data/search'
import { t, uiCopy, useLocale } from '../../i18n/locale'
import { useInstagramFeed } from './useInstagramFeed'
import { useInstagramHistory } from './useInstagramHistory'
import { mirroredUrl, useLiveArchive } from '../live/useLiveArchive'
import './instagram.css'

const modes=[['all','전체'],['image','사진'],['carousel','캐러셀'],['video','릴스·영상']] as const
const types={image:'사진',carousel:'캐러셀',video:'릴스·영상'} as const
const noPosts:InstagramPost[]=[]
const NativeReelsViewer=lazy(()=>import('../live/NativeReelsViewer'))
const displayText=(post:InstagramPost)=>post.caption.split('\n').map(uiCopy).join('\n').trim()
const title=(post:InstagramPost,caption:string)=>uiCopy(post.label || (caption.split('\n').find(Boolean) ?? '').slice(0,72)) || t(types[post.kind])
function poster(post:InstagramPost) {
  for (const asset of post.assets) {
    const image=availableInstagramAsset(asset.preview) ?? (asset.kind==='image'?availableInstagramAsset(asset.original):undefined)
    if (image) return image
  }
}
const bySearch=(post:InstagramPost)=>searchText([post.caption,post.label,post.day,post.id,'triplescosmos'].filter(Boolean).join(' '))

function PostDialog({post,close}:{post:InstagramPost;close:()=>void}) {
  const [position,setPosition]=useState(0)
  const [viewer,setViewer]=useState<'cover'|'video'|'embed'>('cover')
  const asset=post.assets[position]
  const count=post.assets.length
  const hasVideo=asset?.kind==='video' || post.kind==='video'
  const {value:mirrors}=useLiveArchive('mirrors',post.day.slice(0,7))
  const original=mirroredUrl(mirrors,post.id,position,hasVideo?'video':'photo') ?? availableInstagramAsset(asset?.original)
  const preview=mirroredUrl(mirrors,post.id,position,'poster') ?? availableInstagramAsset(asset?.preview)
  const caption=displayText(post)
  const name=title(post,caption)
  const move=(delta:number)=>{
    setPosition(Math.max(0,Math.min(count-1,position+delta)))
    setViewer('cover')
  }
  const canonical=post.permalink
  const stamp=post.timestamp? kstTimestamp(post.timestamp) : dateText(post.day)
  return <Modal label={name} onClose={close} className="instagram-dialog">
    <div className="instagram-viewer" onKeyDown={event=>{
      if (count<2 || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLVideoElement) return
      if (event.key==='ArrowLeft' || event.key==='ArrowRight') { event.preventDefault();move(event.key==='ArrowLeft'?-1:1) }
    }}>
      {viewer==='embed' ? <iframe className="instagram-embed" src={canonical+'embed/captioned/'}
        title={t(hasVideo?'인스타그램 영상 플레이어':'인스타그램 원본 게시물')}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        allow="autoplay; encrypted-media; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
        : viewer==='video' && original ? <video key={position} className="instagram-clip" src={original} poster={preview}
          controls playsInline autoPlay preload="none" onError={()=>setViewer('embed')}/>
        : <div className="instagram-stage"><LazyImage key={position} className="instagram-full" src={hasVideo?preview:original || preview}
          backup={hasVideo?undefined:preview} alt={name} label="@triplescosmos"/>
          {hasVideo && <button className="button instagram-play" onClick={()=>setViewer(original?'video':'embed')} type="button">
            <Play size={17} aria-hidden/>{t('동영상 재생')}
          </button>}
        </div>}
      {count>1 && viewer!=='embed' && <nav className="instagram-slides" aria-label={t('캐러셀')}>
        <button type="button" className="icon-button" onClick={()=>move(-1)} disabled={position===0} aria-label={t('이전 사진')}><ArrowLeft size={18} aria-hidden/></button>
        <span role="status">{t('슬라이드 {0} / {1}',position+1,count)}</span>
        <button type="button" className="icon-button" onClick={()=>move(1)} disabled={position===count-1} aria-label={t('다음 사진')}><ArrowRight size={18} aria-hidden/></button>
      </nav>}
    </div>
    <div className="instagram-caption"><div className="mini-meta">@triplescosmos · <time dateTime={post.timestamp ?? post.day}>{stamp}</time></div>
      <p>{caption || t('원문에서 문구 보기')}</p>
    </div>
    <div className="inline-actions">
      {asset?.kind==='image' && original && <TextLink href={original} external>{t('고해상도 보기')}</TextLink>}
      <TextLink href={canonical} external>{t('원문 게시물 열기')}</TextLink>
      {viewer!=='embed' && <button type="button" className="button outline" onClick={()=>setViewer('embed')}>{t('원본 게시물 불러오기')}</button>}
      {viewer==='embed' && <button type="button" className="button outline" onClick={()=>setViewer('cover')}>{t('미리보기로 돌아가기')}</button>}
    </div>
  </Modal>
}

function PostCard({post,open,compact}:{post:InstagramPost;open:()=>void;compact:boolean}) {
  const cover=poster(post)
  const caption=displayText(post)
  const name=title(post,caption)
  const Icon=post.kind==='carousel'?Layers:post.kind==='video'?Clapperboard:Camera
  return <article className={'instagram-card'+(compact?' instagram-small':'')}>
    <button className="media-hit instagram-hit" type="button" onClick={open} aria-label={t('게시물 보기')+' · '+name}>
      <LazyImage src={cover} alt={name} label="@triplescosmos"/>
      <Icon aria-hidden size={19} className="instagram-mark"/>
    </button>
    <div className="instagram-card-copy">
      <div className="mini-meta">@triplescosmos <time dateTime={post.day}>{dateText(post.day)}</time></div>
      <h3><button type="button" onClick={open}>{name}</button></h3>
      {!compact && caption && <p>{caption}</p>}
    </div>
  </article>
}

export default function InstagramPosts({compact=false}:{compact?:boolean}) {
  const locale=useLocale()
  const [query,setQuery]=useState('')
  const [mode,setMode]=useState<typeof modes[number][0]>('all')
  const [month,setMonth]=useState('recent')
  const [opened,setOpened]=useState<InstagramPost|null>(null)
  const [reels,setReels]=useState<readonly InstagramPost[]|null>(null)
  const recent=month==='recent'
  const {feed,status}=useInstagramFeed(recent)
  const archive=useInstagramHistory(!compact,month)
  const posts=recent?feed.items:archive.period?.items ?? noPosts
  const text=searchText(useDeferredValue(query))
  const searching=!!text && !compact
  const index=useMemo(()=>searching?posts.map(bySearch):[],[posts,searching])
  const rows=useMemo(()=>{
    if (compact) return posts.slice(0,2)
    const terms=text.split(' ').filter(Boolean)
    return posts.filter((post,i)=>(mode==='all'||post.kind===mode) && (!searching || terms.every(term=>index[i].includes(term))))
  },[compact,index,mode,posts,searching,text])
  const {rows:visible,section,move,page,size}=usePagination(rows,month+'|'+mode+'|'+text,compact?2:9)
  const availableReels=useMemo(()=>compact?noPosts:rows.filter(post=>post.kind==='video'&&post.permalink.startsWith('https://www.instagram.com/reel/')),[compact,rows])
  const choices=useMemo(()=>{
    const formatter=new Intl.DateTimeFormat(locale,{year:'numeric',month:'long',timeZone:'Asia/Seoul'})
    return [['recent','최신 게시물'] as const,...(archive.index?.months ?? []).map(({month})=>
      [month,formatter.format(new Date(`${month}-01T00:00:00Z`))] as const)]
  },[archive.index,locale])
  const updatedAt=recent?feed.syncedAt:archive.period?.syncedAt
  const archivedCount=archive.index?.months.reduce((sum,entry)=>sum+entry.count,0) ?? 0
  const loading=recent?status==='idle':archive.loading
  const emptyMessage=archive.unavailable?t('이 달의 게시물을 불러오지 못했어요'):t(loading?'업데이트된 게시물을 불러오는 중':'일치하는 게시물이 없어요')
  return <section className="instagram-feed" aria-label={t('공식 인스타그램')}>
    <SectionTitle tag="@triplescosmos" title={t('공식 인스타그램')}>
      {!!availableReels.length&&<button className="button outline" type="button" onClick={()=>setReels(availableReels)}>
        <Play size={16} aria-hidden/>{t('릴스 모아보기')}</button>}
      <TextLink href={compact?href('media','instagram'):instagramProfile} external={!compact}>{t(compact?'전체 게시물 보기':'공식 계정 보기')}</TextLink>
    </SectionTitle>
    {!compact && <><p className="feed-note">{t('사진과 게시 문구, 원본 링크를 날짜순으로')}</p>
      <div className="instagram-controls"><TextSearch label={t('인스타그램 검색')} value={query} onChange={setQuery}/>
        {choices.length>1 && <Select label={t('게시 월')} value={month} choices={choices} onChange={setMonth}/>}
        <Tabs label={t('게시물 유형')} value={mode} choices={modes} onChange={setMode}/></div></>}
    <div className="instagram-status"><Eyebrow>{updatedAt?t('최근 반영 · {0}',kstTimestamp(updatedAt) ?? ''):t('출처를 확인한 게시물')}</Eyebrow>
      {!compact && <span aria-live="polite">{t('게시물 {0}개',rows.length)}</span>}</div>
    {!compact && archive.index && <p className="feed-note">{archive.index.completedAt
      ?t('과거 게시물 {0}개 보관',archivedCount):t('과거 게시물 수집 중 · {0}개 보관',archivedCount)}</p>}
    {recent && status==='retained' && <p className="feed-note" role="status">{t('이전 피드 표시 중')}</p>}
    {visible.length?<div className={'instagram-grid'+(compact?' instagram-summary':'')} ref={section}>
      {visible.map(item=><PostCard key={item.id} post={item} open={()=>setOpened(item)} compact={compact}/>)}
    </div>:<Empty action={<TextLink href={instagramProfile} external>{t('공식 계정 보기')}</TextLink>}>{emptyMessage}</Empty>}
    {!compact && <Pagination page={page} size={size} total={rows.length} change={move}/>}
    {opened && <PostDialog key={opened.id} post={opened} close={()=>setOpened(null)}/>}
    {reels && <Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><NativeReelsViewer posts={reels} close={()=>setReels(null)}/></Suspense>}
  </section>
}
