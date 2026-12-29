import { wording } from '../../i18n/wording.js'
import './copy'
import ArticleCopy from './ArticleCopy'
import './blog.css'
import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,Images} from 'lucide-react'
import {href} from '../../app/routes'
import type {IntranetRoute} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
import {albumPath,blogRoot,briefTitle,filterPosts,postDay,postLink,readBlogIndex,validPhotos} from '../../data/officialBlog'
import type {BlogCard} from '../../data/officialBlog'
import {Empty,Eyebrow,formatted,LazyImage,Modal,Pagination,Select,TextLink,TextSearch} from '../../components/ui'
import {t,getLocale,sourceCopy} from '../../i18n/locale'
import {recordText} from '../../i18n/records'

// Keep newly synced titles intact unless the full title or a known template matches.
function displayTitle(post:BlogCard){
  const locale=getLocale()
  if(locale==='ko')return post.title
  const existing=sourceCopy(post.title)
  if(existing)return existing
  const match=briefTitle(post.title).match(/^(.+?)\s+(포토|자켓|재킷|뮤직비디오|M\/V) 비하인드(?:\s+(\d+)탄)?$/u)
  if(!match)return post.title
  const [,subject,category,part]=match
  const ja=locale==='ja'
  const event=recordText(subject.replace('<운명의 미소녀>',ja?'「運命の美少女」':' My Destiny SonYo'))
  if(/[가-힣]/.test(event))return post.title
  const kind=/자켓|재킷/.test(category)?(ja?'ジャケット撮影':'cover shoot'):category==='포토'?'':(ja?'MV撮影':'music video')
  if(ja)return event+kind+'の舞台裏'+(part?' 第'+part+'弾':'')
  return [event,kind,'Behind the scenes',part?'Part '+part:''].filter(Boolean).join(' ')
}

const listSize=12
const number=(s:string|null,max:number)=>Math.min(max,Math.max(1,Math.trunc(Number(s))||1))
function replace(path:string){
  history.replaceState(history.state,'',path)
  window.dispatchEvent(new Event('popstate'))
}
function useBlog(){
  const [posts,setPosts]=useState<BlogCard[]>()
  const [error,setError]=useState(false)
  const [nonce,setNonce]=useState(0)
  useEffect(()=>{
    let active=true,pending=false,last=0
    let controller:AbortController|undefined
    async function load(){
      if(pending||Date.now()-last<60_000||document.visibilityState==='hidden')return
      pending=true
      controller=new AbortController()
      const timeout=setTimeout(()=>controller?.abort(),16000)
      try{
        const response=await fetch(asset('data/blog.json'),{cache:'no-cache',signal:controller.signal})
        if(!response.ok)throw Error()
        const data=readBlogIndex(await response.json())
        if(active){setPosts(data);setError(false);last=Date.now()}
      }catch{if(active)setError(true)}
      finally{clearTimeout(timeout);pending=false}
    }
    load()
    const timer=window.setInterval(load,5*60_000)
    document.addEventListener('visibilitychange',load)
    return ()=>{active=false;controller?.abort();clearInterval(timer);document.removeEventListener('visibilitychange',load)}
  },[nonce])
  return {posts,error,retry:()=>{setError(false);setNonce(n=>n+1)}}
}
function Photo({url,alt}:{url:string;alt:string}){
  const [state,setState]=useState<'pending'|'ready'|'error'>('pending')
  return <>
    {state==='pending'&&<span role="status">{t('사진을 불러오는 중')}</span>}
    {state==='error'?<span role="status">{t('공식 글에서 사진을 확인해 주세요')}</span>:
      <img alt={alt} src={url} decoding="async" referrerPolicy="no-referrer" onError={()=>setState('error')}
        onLoad={()=>setState('ready')} data-loaded={state==='ready'}/>}
  </>
}
function PostDate({post}:{post:BlogCard}){
  return <time dateTime={postDay(post)}>{t(post.published?'블로그 게시일':'공식 수정일')} <b>{postDay(post).replaceAll('-','.')}</b></time>
}
function Reader({post,index,move,close}:{post:BlogCard;index:number;move:(n:number)=>void;close:()=>void}){
  const [copy,setCopy]=useState('')
  const [photos,setPhotos]=useState<string[]>()
  const [failed,setFailed]=useState(false)
  const [attempt,retry]=useState(0)
  const touch=useRef<[number,number]|null>(null)
  const url=asset(albumPath(post))
  useEffect(()=>{
    const controller=new AbortController()
    let active=true
    const timeout=setTimeout(()=>controller.abort(),16000)
    setFailed(false);setCopy("")
    fetch(url,{signal:controller.signal}).then(async r=>{
      if(!r.ok)throw Error()
      const data=await r.json()
      if(data?.id!==post.id||!validPhotos(data.photos)||data.photos.length!==post.count)throw Error()
      if(active){setPhotos(data.photos);if(typeof data.copy==='string'&&data.copy.length<=30000)setCopy(data.copy)}
    }).catch(()=>{if(active)setFailed(true)}).finally(()=>clearTimeout(timeout))
    return ()=>{active=false;controller.abort();clearTimeout(timeout)}
  },[url,post.id,post.count,attempt])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.target instanceof HTMLSelectElement||e.altKey||e.metaKey||e.ctrlKey)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        move(index+(e.key==='ArrowLeft'?-1:1))
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[index,move])
  const image=photos?.[index-1]
  return <Modal label={displayTitle(post)} className="blog-reader" onClose={close}>
    {failed?<Empty action={<button className="button outline" onClick={()=>retry(n=>n+1)}>{t('다시 불러오기')}</button>}>{t('사진 목록을 불러오지 못했어요')}</Empty>:
      <div className="blog-image" onTouchStart={e=>{touch.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}}
        onTouchEnd={e=>{
          if(!touch.current||e.touches.length)return
          const dx=e.changedTouches[0].clientX-touch.current[0],dy=e.changedTouches[0].clientY-touch.current[1]
          touch.current=null
          if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)move(index+(dx<0?1:-1))
        }} onTouchCancel={()=>{touch.current=null}}>
        {image?<Photo key={image} url={image} alt={displayTitle(post)+' '+t('사진 {0} / {1}',index,post.count)}/>:<span role="status">{t('사진을 불러오는 중')}</span>}
      </div>}
    {photos&&<div className="blog-controls">
      <button type="button" className="icon-button" aria-label={t('앞 사진')} disabled={index<=1} onClick={()=>move(index-1)}><ArrowLeft aria-hidden size={18}/></button>
      <select value={index} aria-label={t('사진 번호')} onChange={e=>move(Number(e.target.value))}>
        {photos.map((_,i)=><option key={i} value={i+1}>{String(i+1).padStart(2,'0')} / {post.count}</option>)}
      </select>
      <button type="button" className="icon-button" aria-label={t('다음 사진 보기')} disabled={index>=post.count} onClick={()=>move(index+1)}><ArrowRight aria-hidden size={18}/></button>
    </div>}
    <div className="blog-links"><PostDate post={post}/>{image&&<TextLink external href={image}>{t('사진 원본')}</TextLink>}
      <TextLink external href={postLink(post)}>{t('공식 글 보기')}</TextLink></div>
    {getLocale()!=='ko'&&displayTitle(post)!==post.title&&<details className="source-text"><summary>{t('원제')}</summary><p lang="ko">{wording(post.title)}</p></details>}
    <ArticleCopy key={post.id+getLocale()} source={copy} original={postLink(post)}/>
    <small>{t('선택한 사진만 원본 화질로 불러와요')}</small>
  </Modal>
}
export default function OfficialBlog({route}:{route:IntranetRoute}){
  const {posts,error,retry}=useBlog()
  const anchor=useRef<HTMLDivElement>(null)
  const {query,detail}=route
  const q=(query.get('q')||'').slice(0,120)
  const order=query.get('order')||'new'
  const date=query.get('day')||''
  const month=date.slice(0,7)
  const all=posts||[],list=filterPosts(all,q,date,order,displayTitle,getLocale())
  const total=list.reduce((n,p)=>n+p.count,0)
  const page=number(query.get('p'),Math.max(1,Math.ceil(list.length/listSize)))
  const visible=list.slice((page-1)*listSize,page*listSize)
  const months=[...new Set(all.map(p=>postDay(p).slice(0,7)))].sort().reverse()
  const dates=[...new Set(all.map(postDay))].sort().reverse()
  const current=all.find(p=>p.id===detail)
  const params=Object.fromEntries(query)
  delete params.i
  const to=(updates:Record<string,string>,id?:string)=>href('home','blog',
    Object.fromEntries(Object.entries({...params,...updates}).filter(([,v])=>v)),id)
  const change=(data:Record<string,string>)=>replace(to({p:'',...data}))
  const reset=()=>replace(href('home','blog'))
  const clear=<button className="text-link" onClick={reset}>{t('조건 지우기')}</button>
  return <section className="wrap blog" aria-labelledby="blog-title">
    <header className="blog-heading">
      <div><Eyebrow>tripleS PHOTO JOURNAL</Eyebrow><h1 id="blog-title">{t('공식 블로그')}</h1></div>
      <TextLink external href={blogRoot+'?page=1&limit=9'}>{t('공식 블로그 열기')}</TextLink>
    </header>
    {error&&<Empty action={<button className="button outline" onClick={retry}>{t('다시 불러오기')}</button>}>{t(posts?'기존 목록을 표시하고 있어요':'블로그에 연결하지 못했어요')}</Empty>}
    {!posts&&!error&&<Empty>{t('기록을 불러오는 중')}</Empty>}
    {posts&&<>
      <div className="blog-filters" ref={anchor}>
        <TextSearch label={t('제목 또는 날짜')} placeholder={t('서아, Andless, 2026.11')} value={q} onChange={v=>change({q:v})}/>
        <Select label={t('월 선택')} choices={[['','모든 달'],...months.map(m=>[m,m.replace('-','.')] as const)]} value={month} onChange={v=>change({day:v})}/>
        <Select label={t('날짜 선택')} choices={[[month,'모든 날짜'],...dates.filter(d=>d.startsWith(month)).map(d=>[d,d.replaceAll('-','.')] as const)]}
          value={date} onChange={v=>change({day:v})}/>
        <Select label={t('글 정렬')} value={order} choices={[['new','최근 글부터'],['old','이전 글부터'],['title','제목순']]} onChange={v=>change({order:v})}/>
      </div>
      <div className="blog-summary">
        <strong aria-live="polite">{t('글 {0}개',formatted(list.length))} <span> </span> {t('사진 {0}장',formatted(total))}</strong>
        {(q||date||order!=='new')&&list.length>0&&clear}
      </div>
      {all.some(row=>!row.published)&&<p className="blog-note">{t('게시일을 알 수 없는 글은 공식 사이트의 수정일로 분류해요')}</p>}
      {all.some(row=>row.published?.startsWith('2026-09'))&&<p className="blog-note">{t('블로그 게시일 기준이에요. 이전한 글은 촬영일이나 최초 공개일과 다를 수 있어요')}</p>}
      {detail&&!current&&<Empty action={clear}>{t('공개 목록에 없는 글이에요')}</Empty>}
      {visible.length?<div className="blog-grid" aria-label={t('공식 블로그 목록')}>
        {visible.map(post=><article key={post.id} className="blog-card">
          <a href={to({},post.id)} title={displayTitle(post)}>
            <LazyImage src={post.preview||post.cover} backup={post.preview?post.cover:undefined} alt="" label="tripleS" aspect="3 / 2"/>
            <div className="blog-byline"><PostDate post={post}/><span><Images size={14} aria-hidden/>{t('사진 {0}장',formatted(post.count))}</span></div>
            <h2>{briefTitle(displayTitle(post))}</h2>
          </a>
        </article>)}
      </div>:<Empty action={clear}>{t('해당하는 공식 글이 없어요')}</Empty>}
      <Pagination page={page} total={list.length} size={listSize} change={v=>{replace(to({p:String(v)}));anchor.current?.scrollIntoView({block:'start'})}}/>
      {current&&<Reader key={current.id+current.revision} post={current} index={number(query.get('i'),current.count)}
        move={i=>{if(i>=1&&i<=current.count)replace(to({i:String(i)},current.id))}} close={()=>replace(to({}))}/>}
    </>}
  </section>
}

