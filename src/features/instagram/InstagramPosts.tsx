import { StepLabel205 } from '../StepLabel205'
import {mergeInstagram192} from '../../data/socialTags192'
import { homeLabel } from '../home/homeLabel'
import {L} from '../os/common'
import {Clip,clips} from './Clip'
import '../../i18n/v7-copy'
import {displayText,OriginalCaption} from './caption'
import '../live/liveCopy'
import { Camera, Clapperboard, Layers, Play } from 'lucide-react'
import { lazy, Suspense, useDeferredValue, useMemo, useState } from 'react'
import { dateText,kstTimestamp } from '../../app/dates'
import { href } from '../../app/routes'
import { Empty, Eyebrow, Modal, SectionTitle, Select, Tabs, TextLink, TextSearch, Pagination, usePagination } from '../../components/ui'
import { availableInstagramAsset, instagramProfile } from '../../data/instagramSchema.mjs'
import type { InstagramPost } from '../../data/instagramSchema.mjs'
import { searchText } from '../../data/search'
import { t, uiCopy, useLocale } from '../../i18n/locale'
import { alternateFrames, useInstagramFeed } from './useInstagramFeed'
import {InstagramEmbed} from './InstagramEmbed'
import { useAllInstagram, useInstagramHistory } from './useInstagramHistory'
import { mirroredUrl, useLiveArchive } from '../live/useLiveArchive'
import type { LiveData } from '../live/readLiveArchive'
import './instagram.css'

const modes=[['all','전체'],['image','사진'],['carousel','캐러셀'],['video','릴스 영상']] as const
const types={image:'사진',carousel:'캐러셀',video:'릴스 영상'} as const
const noPosts:InstagramPost[]=[]
const NativeReelsViewer=lazy(()=>import('../live/NativeReelsViewer'))

const title=(post:InstagramPost,caption:string)=>uiCopy(post.label || (caption.split('\n').find(Boolean) ?? '').slice(0,72)) || t(types[post.kind])
type PhotoProps={urls:(string|undefined)[];name:string;record?:InstagramPost;full?:boolean;onEmpty?:()=>void}
function Picture({urls,name,record,full,onEmpty}:PhotoProps) {
  const [failed,reject]=useState<string[]>([])
  const src=urls.find((value):value is string=>!!value && !failed.includes(value))
  return <span className={'image-frame'+(full?' instagram-full':'')}>
    {src?<img key={src} src={src} alt={name} loading={full?'eager':'lazy'} decoding="async" referrerPolicy="no-referrer"
      onError={()=>{
        reject(previous=>[...previous.slice(-4),src])
        if (!urls.some(url=>url && url!==src && !failed.includes(url))) onEmpty?.()
      }}/>:record?<span className="igContact">
        <span>{record.kind==='video'?'REEL':record.kind==='carousel'?'CAROUSEL':'PHOTO'}</span>
        <time dateTime={record.day}>{record.day.slice(0,4)}<b>{record.day.slice(5).replace('-',' / ')}</b></time>
        <span>{t('게시물 보기')}</span>
      </span>:<span className="instagram-recover">{t('인스타그램 원본 게시물')}</span>}
  </span>
}
const bySearch=(post:InstagramPost,translated:boolean)=>searchText([post.caption,translated?displayText(post):'',post.label,post.day,post.id,'triplescosmos'].filter(Boolean).join(' '))

export function PostDialog({post,close}:{post:InstagramPost;close:()=>void}) {
  const [position,setPosition]=useState(0)
  const [viewer,setViewer]=useState<'cover'|'video'|'embed'|'back'>('cover')
  const local=alternateFrames(post)
  const frames=local?.assets??post.assets
  const count=frames.length
  const slot=Math.min(position,Math.max(0,count-1))
  const asset=frames[slot]
  const hasVideo=asset?.kind==='video' || post.kind==='video'
  const {value:mirrors}=useLiveArchive('mirrors',post.day.slice(0,7))
  const mirror=local?undefined:mirroredUrl(mirrors,post.id,slot,hasVideo?'video':'photo')
  const source=availableInstagramAsset(asset?.original)
  const original=mirror ?? source
  const preview=(local?undefined:mirroredUrl(mirrors,post.id,slot,'poster')) ?? availableInstagramAsset(asset?.preview)
  const urls=hasVideo?[preview,availableInstagramAsset(asset?.preview)]:[mirror,source,preview,availableInstagramAsset(asset?.preview)]
  const embedded=viewer==='embed'||(!hasVideo&&viewer==='cover'&&!urls.some(Boolean))
  const caption=displayText(post)
  const name=title(post,caption)
  const move=(delta:number)=>{
    setPosition(Math.max(0,Math.min(count-1,slot+delta)))
    setViewer('cover')
  }
  const canonical=post.permalink
  const stamp=post.timestamp? kstTimestamp(post.timestamp) : dateText(post.day)
  return <Modal label={name} onClose={close} className="instagram-dialog">
    <div className="instagram-viewer" onKeyDown={event=>{
      if (count<2 || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLVideoElement) return
      if (event.key==='ArrowLeft' || event.key==='ArrowRight') { event.preventDefault();move(event.key==='ArrowLeft'?-1:1) }
    }}>
      {embedded && hasVideo ? <InstagramEmbed permalink={canonical}/> : embedded ? <iframe className="instagram-embed" src={canonical+'embed/captioned/'}
        title={t(hasVideo?'인스타그램 영상 플레이어':'인스타그램 원본 게시물')}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        allow="autoplay; encrypted-media; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
        : viewer==='video' && hasVideo ? <Clip postId={post.id} onEmbed={()=>setViewer('embed')} slot={slot} key={post.id+':'+slot} urls={clips(post.id,slot,mirror,asset?.original)} poster={preview} permalink={canonical}/>
        : <div className="instagram-stage"><Picture key={slot} full urls={urls} name={name}
          onEmpty={!hasVideo && viewer==='cover'?()=>setViewer('embed'):undefined}/>
          {hasVideo && <button className="button instagram-play" onClick={()=>setViewer('video')} type="button">
            <Play size={17} aria-hidden/>{t('동영상 재생')}
          </button>}
        </div>}
      {count>1 && !embedded && <nav className="instagram-slides" aria-label={t('캐러셀')}>
        <button type="button" className="icon-button" onClick={()=>move(-1)} disabled={slot===0} aria-label={t('이전 사진')}><StepLabel205 action="prev"/></button>
        <span role="status">{t('슬라이드 {0} / {1}',slot+1,count)}</span>
        <button type="button" className="icon-button" onClick={()=>move(1)} disabled={slot===count-1} aria-label={t('다음 사진')}><StepLabel205 action="next"/></button>
      </nav>}
    </div>
    <div className="instagram-caption"><div className="mini-meta">@triplescosmos <time dateTime={post.timestamp ?? post.day}>{stamp}</time></div>
      {local && <small>{L('보관한 사진으로 보기','From the saved set','保存済み写真')}</small>}
      {post.kind==='carousel' && count<2 && !embedded &&
        <button className="button outline" type="button" onClick={()=>setViewer('embed')}>
          {L('여러 장은 원본 게시물에서 보기','View slides on the original post','元の投稿で全て見る')}
        </button>}
      <p>{caption || t('원문에서 문구 보기')}</p><OriginalCaption post={post}/>
    </div>
    <div className="inline-actions">
      {asset?.kind==='image' && original && <TextLink href={original} external>{t('고해상도 보기')}</TextLink>}
      <TextLink href={canonical} external>{t('원문 게시물 열기')}</TextLink>
      {hasVideo && !embedded && viewer!=='video' && <button type="button" className="button outline" onClick={()=>setViewer('embed')}>{t('인스타그램 영상 플레이어')}</button>}
      {!hasVideo && !embedded && !(post.kind==='carousel'&&count<2) && <button type="button" className="button outline" onClick={()=>setViewer('embed')}>{t('원본 게시물 불러오기')}</button>}
      {(embedded || (hasVideo && viewer==='video')) && <button type="button" className="button outline" onClick={()=>setViewer('back')}>{t('미리보기로 돌아가기')}</button>}
    </div>
  </Modal>
}

export function PostCard({post,open,compact,mirrors,watch}:{watch?:()=>void;post:InstagramPost;open:()=>void;compact:boolean;mirrors:LiveData|null}) {
  const locale=useLocale()
  const first=post.assets[0]
  const urls=[mirroredUrl(mirrors,post.id,0,'poster'),availableInstagramAsset(first?.preview),
    first?.kind==='image'?mirroredUrl(mirrors,post.id,0,'photo'):undefined,
    first?.kind==='image'?availableInstagramAsset(first.original):undefined]
  const caption=displayText(post)
  const name=title(post,caption)
  const Icon=post.kind==='carousel'?Layers:post.kind==='video'?Clapperboard:Camera
  return <article data-kind={post.kind} className={'instagram-card'+(compact?' instagram-small':'')}>
    <button className="media-hit instagram-hit" type="button" onClick={open} aria-label={t('게시물 보기')+' '+name}>
      <Picture urls={urls} name={name} record={compact?undefined:post}/>
    </button>
    <div className="instagram-card-copy">
      <div className="mini-meta">@triplescosmos <time dateTime={post.day}>{dateText(post.day)}</time></div>
      <h3><Icon aria-hidden size={14}/><button type="button" onClick={open}>{compact?homeLabel(name):name}</button></h3>
      {!compact && caption && <p>{caption}</p>}
      {watch&&<button className="igWatch" type="button" onClick={watch}>
        <Play size={14} aria-hidden/>{locale==='ko'?'릴스 바로 보기':locale==='ja'?'リールを見る':'Watch Reel'}</button>}
    </div>
  </article>
}

export default function InstagramPosts({compact=false}:{compact?:boolean}) {
  const locale=useLocale()
  const L=(ko:string,en:string,ja:string)=>locale==='ja'?ja:locale==='en'?en:ko
  const [order,sort]=useState('new')
  const [query,setQuery]=useState('')
  const [mode,setMode]=useState<typeof modes[number][0]>('all')
  const [month,setMonth]=useState('recent')
  const [opened,setOpened]=useState<InstagramPost|null>(null)
  const [reader,read]=useState<{posts:InstagramPost[];at:number}|null>(null)
  const current=reader?.posts[reader.at]
  const [reels,setReels]=useState<{posts:readonly InstagramPost[];startAt?:number;mirror?:string}|null>(null)
  const recent=month==='recent'
  const {feed,status}=useInstagramFeed()
  const freshMonths=useMemo(()=>new Set(feed.items.filter(p=>p.source==='meta').map(p=>p.day.slice(0,7))),[feed])
  const archive=useInstagramHistory(!compact,month,false,freshMonths)
  const all=!compact && month==='all'
  const history=useAllInstagram(archive.index,all)
  const combined=useMemo(()=>{
    if (!history.periods || !archive.index) return noPosts
    const unique=new Map<string,InstagramPost>()
    for (const {month} of archive.index.months) {
      for (const item of history.periods.get(month)?.items??[]) {
        if (!unique.has(item.id)) unique.set(item.id,item)
      }
    }
    return Array.from(unique.values())
  },[history.periods,archive.index])
  const posts=useMemo(()=>{
    if(recent)return feed.items
    const stored=all?combined:archive.period?.items??noPosts
    const updates=feed.items.filter(p=>p.source==='meta'&&(all||p.day.slice(0,7)===month))
    return updates.length?mergeInstagram192(stored,updates):stored
  },[recent,feed,all,combined,archive.period,month])
  const text=searchText(useDeferredValue(query))
  const searching=!!text && !compact
  const index=useMemo(()=>searching?posts.map(p=>bySearch(p,locale!=='ko'&&!all)):[],[posts,searching,locale,all])
  const rows=useMemo(()=>{
    if (compact) return posts.slice(0,2)
    const terms=text.split(' ').filter(Boolean)
    const matches=posts.filter((post,i)=>(mode==='all'||post.kind===mode) && (!searching || terms.every(term=>index[i].includes(term))))
    return order==='old'?matches.reverse():matches
  },[compact,index,mode,posts,searching,text,order])
  const {rows:visible,section,move,page,size}=usePagination(rows,month+'|'+order+'|'+mode+'|'+text,compact?2:9)
  const partitions=[...new Set(visible.map(p=>p.day.slice(0,7)))].slice(0,3).join(',')
  const {value:mirrors}=useLiveArchive('mirrors',partitions)
  const availableReels=useMemo(()=>compact?noPosts:rows.filter(post=>post.kind==='video'&&post.permalink.startsWith('https://www.instagram.com/reel/')),[compact,rows])
  const choices=useMemo(()=>{
    const formatter=new Intl.DateTimeFormat(locale,{year:'numeric',month:'long',timeZone:'Asia/Seoul'})
    const range=archive.index?.months.length?[['all',locale==='ko'?'전체 기간':locale==='ja'?'全期間':'All dates'] as const]:[]
    const periods=[...new Set([...(archive.index?.months??[]).map(m=>m.month),...freshMonths])].sort().reverse()
    return [['recent','최신 게시물'] as const,...range,...periods.map(month=>
      [month,formatter.format(new Date(`${month}-01T00:00:00Z`))] as const)]
  },[archive.index,locale,freshMonths])
  const updatedAt=recent?feed.syncedAt:all?archive.index?.completedAt:archive.period?.syncedAt??(freshMonths.has(month)?feed.syncedAt:null)
  const archivedCount=archive.index?.months.reduce((sum,entry)=>sum+entry.count,0) ?? 0
  const loading=all?history.loading:recent?status==='idle':archive.loading
  const emptyMessage=archive.unavailable?t('이 달의 게시물을 불러오지 못했어요'):t(loading?'업데이트된 게시물을 불러오는 중':'일치하는 게시물이 없어요')
  return <section className="instagram-feed" aria-label={t('공식 인스타그램')}>
    <SectionTitle tag="@triplescosmos" title={t('공식 인스타그램')}>
      {!compact&&<a className="button outline" href={href("media","vault")}>WAV+ {t("전체 게시물 보기")}</a>}
      {!!availableReels.length&&<button className="button outline" type="button" onClick={()=>setReels({posts:availableReels})}>
        <Play size={16} aria-hidden/>{t('릴스 모아보기')}</button>}
      <TextLink href={compact?href('media','instagram'):instagramProfile} external={!compact}>{t(compact?'전체 게시물 보기':'공식 계정 보기')}</TextLink>
    </SectionTitle>
    {!compact && <><p className="feed-note">{t('사진과 게시 문구, 원본 링크를 날짜순으로')}</p>
      <div className="instagram-controls"><TextSearch label={t('인스타그램 검색')} value={query} onChange={setQuery}/>
        {choices.length>1 && <Select label={t('게시 월')} value={month} choices={choices} onChange={setMonth}/>}
        <Select label={L('정렬','Sort','並び順')} value={order} onChange={sort} choices={[
          ['new',L('최신순','Newest','新しい順')],['old',L('오래된순','Oldest','古い順')]
        ]}/>
        <Tabs label={t('게시물 유형')} value={mode} choices={modes} onChange={setMode}/></div></>}
    <div className="instagram-status"><Eyebrow>{updatedAt
      ? compact ? homeLabel(t('최근 반영 · {0}',kstTimestamp(updatedAt) ?? '')) : t('최근 반영 · {0}',kstTimestamp(updatedAt) ?? '')
      : t('출처를 확인한 게시물')}</Eyebrow>
      {!compact && <span aria-live="polite">{t('게시물 {0}개',rows.length)}</span>}</div>
    {!compact && archive.index && <p className="feed-note">{archive.index.completedAt
      ?t('과거 게시물 {0}개 보관',archivedCount):t('과거 게시물 수집 중 · {0}개 보관',archivedCount)}</p>}
    {all && history.loading && <p role="status" className="feed-note">{L('기록 불러오는 중','Loading archive','読み込み中')} {history.periods?.size??0} / {archive.index?.months.length??0}</p>}
    {all && !history.loading && history.failed.length>0&&<div className="igRetry" role="status">
      <span>{L('불러오지 못한 달','Unavailable months','未取得の月')} {history.failed.join(', ')}</span>
      <button type="button" className="button outline" onClick={history.retry}>{L('다시 시도','Retry','再試行')}</button>
    </div>}
    {!compact && !loading && visible.length>0 && <div className="igBrowse">
      {all?<span className="igRange">{dateText(posts[posts.length-1].day)} – {dateText(posts[0].day)} KST</span>:
        !!archive.index?.months.length&&<button type="button" onClick={()=>setMonth('all')}>{L('전체 기간 검색','Search all dates','全期間で検索')}</button>}
      <button type="button" onClick={()=>read({posts:rows,at:(page-1)*size})}>
        {L('원본 피드 보기','Browse original feed','元の投稿を見る')}</button>
    </div>}
    {recent && status==='retained' && <p className="feed-note" role="status">{t('이전 피드 표시 중')}</p>}
    {visible.length?<div className={'instagram-grid'+(compact?' instagram-summary':'')} ref={section}>
      {visible.map(item=><PostCard key={item.id} post={item} mirrors={mirrors} open={()=>setOpened(item)} compact={compact}
        watch={availableReels.includes(item)?()=>setReels({posts:availableReels,startAt:availableReels.indexOf(item),mirror:mirroredUrl(mirrors,item.id,0,'video')}):undefined}/>)}
    </div>:all&&(loading||history.failed.length)?null:<Empty action={<TextLink href={instagramProfile} external>{t('공식 계정 보기')}</TextLink>}>{emptyMessage}</Empty>}
    {!compact && <Pagination page={page} size={size} total={rows.length} change={move}/>}
    {reader && current && <Modal label={L('원본 피드','Original feed','元の投稿')} onClose={()=>read(null)} className="igReader">
      <nav className="igSteps" aria-label={L('게시물 이동','Browse posts','投稿を移動')}>
        <button type="button" disabled={!reader.at} onClick={()=>read({...reader,at:reader.at-1})}>{L('이전 게시물','Previous','前の投稿')}</button>
        <span aria-live="polite">{reader.at+1} / {reader.posts.length}</span>
        <button type="button" disabled={reader.at+1===reader.posts.length} onClick={()=>read({...reader,at:reader.at+1})}>{L('다음 게시물','Next','次の投稿')}</button>
      </nav>
      <InstagramEmbed key={current.id} permalink={current.permalink}/>
      <div className="instagram-caption"><time className="mini-meta" dateTime={current.day}>{dateText(current.day)}</time>
        <p>{displayText(current)}</p><OriginalCaption post={current}/></div>
    </Modal>}
    {opened && <PostDialog key={opened.id} post={posts.find(row=>row.id===opened.id)??opened} close={()=>setOpened(null)}/>}
    {reels && <Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><NativeReelsViewer {...reels} close={()=>setReels(null)}/></Suspense>}
  </section>
}
