import { StepLabel205 } from '../StepLabel205'
import {useEffect,useRef,useState} from 'react'
import {Check,Frame,Heart,Images,LayoutGrid,Image as Picture} from 'lucide-react'
import {wording} from '../../i18n/wording.js'
import {getLocale,t} from '../../i18n/locale'
import {memberName} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {Empty,Modal,TextLink,LazyImage} from '../../components/ui'
import {href} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
import {albumPath,postDay,postLink,validPhotos} from '../../data/officialBlog'
import type {BlogCard} from '../../data/officialBlog'
import {members} from '../../data/catalog'
import type {Member,Photo} from '../../data/model'
import {keepPhoto,useRoll} from '../records/roll'
import {isMark,sameImage,saveMark,useMarks,type Mark} from './frame187'
import {Zoom187} from './Zoom187'
import ArticleCopy from './ArticleCopy'

type Entry={id:string;sameAs?:string}
type Album={id:string;photos:string[];frames?:Entry[];copy?:string}
type Props={
  post:BlogCard;title:string;selected?:Member;explicit?:number;resume?:Mark
  move:(n:number)=>void;close:()=>void
}
export function PostDate({post}:{post:BlogCard}){
  return <time dateTime={postDay(post)}>{t(post.published?'블로그 게시일':'공식 수정일')} <b>{postDay(post).replaceAll('-','.')}</b></time>
}
function Related({post}:{post:BlogCard}){
  const labels={
    episode:L('본편','Episode','本編'),shoot:L('촬영 비하인드','Behind the shoot','撮影の舞台裏'),
    cover:L('커버 영상','Cover video','カバー動画'),signal:'SIGNAL',mv:L('뮤비','Music video','MV'),reaction:L('뮤비 리액션','MV reaction','MVリアクション'),
    behind:L('공연 비하인드','Backstage','公演の舞台裏'),concert:L('공연 기록','Concert','公演記録'),
    sameDay:L('같은 날 올라온 SIGNAL','SIGNAL from that day','同じ日のSIGNAL')
  }
  return <nav className="related187" aria-label={L('같이 보기','Related','あわせて見る')}>
    {post.related?.map(row=><a key={row.id} href={row.kind==='concert'?href('archive','schedule',{date:row.id}):href('media','all',{video:row.id})}>{labels[row.kind]}</a>)}
    <a href={href('home','day',{date:postDay(post),view:'official'})}>{L('이날의 기록','On this day','この日の記録')}</a>
  </nav>
}
function LibraryActions({post,title,at,url,entry,people}:{post:BlogCard;title:string;at:number;url:string;entry?:Entry;people:Member[]}){
  const [framed]=useMarks('frame'),picks=useMarks('picks'),{ids,volatile}=useRoll()
  const [error,setError]=useState(false)
  const mark={post:post.id,title:post.title,at,url,key:entry?.id}
  const heart=picks.some(p=>isMark(p,mark)),pinned=isMark(framed,mark)
  const saved=!!entry&&ids.includes(entry.sameAs||entry.id)
  const save=()=>{
    if(!entry)return
    const photo:Photo={...entry,title:title+' #'+at,kind:'photo',image:url,original:url,origin:'official-blog',
      date:postDay(post),source:postLink(post),members:people.map(x=>x.id)}
    keepPhoto(photo)
  }
  return <>
    <div className="actions187">
      <button aria-pressed={heart} onClick={()=>setError(!saveMark('picks',mark))}><Heart fill={heart?'currentColor':'none'}/>{L('즐겨찾기','Favorite','お気に入り')}</button>
      {entry&&<button aria-pressed={saved} onClick={save}>{saved?<Check/>:<Images/>}
        {saved?L('사진첩에 저장됨','In album','保存済み'):L('사진첩에 저장','Save to album','アルバムに保存')}</button>}
      <button aria-pressed={pinned} onClick={()=>setError(!saveMark('frame',mark))}><Frame/>
        {pinned?L('액자에서 빼기','Unframe','額から外す'):L('내 방에 걸기','Frame in HAUS','自分の部屋に飾る')}</button>
    </div>
    <div className="proof187" aria-live="polite">
      {people.map(m=><a key={m.id} href={href('home','blog',{q:m.id,proof:'1'})}>{m.id} {memberName(m)}</a>)}
      {saved&&<a href={href('archive','photos',{mode:'saved',order:'saved'})}>{L('내 사진첩 열기','My album','アルバムを開く')}</a>}
      {pinned&&<a href={href('home','haus',{panel:'rotation'},'mine')}>{L('내 방 액자 보기','View in HAUS','額を見る')}</a>}
    </div>
    {(error||volatile)&&<small role="status">{L('이 기기에 저장할 수 없어요','Device storage unavailable','この端末には保存できません')}</small>}
  </>
}
const validId=(s:unknown)=>typeof s==='string'&&/^[a-zA-Z0-9._-]{1,180}$/.test(s)
const size=6
export default function Reader187({post,title,selected,explicit,resume,move,close}:Props){
  const [data,setData]=useState<Album>(),[failed,setFailed]=useState(false),[attempt,retry]=useState(0)
  const [grid,showGrid]=useState(false),[page,setPage]=useState(0),[wide,setWide]=useState(false)
  const [filtered,refine]=useState(false),[lost,fail]=useState(false)
  const [previous]=useState(resume)
  const viewer=useRef<HTMLDivElement>(null),ownsFull=useRef(false)
  const url=asset(albumPath(post))
  useEffect(()=>{
    const ctl=new AbortController()
    let active=true
    const timeout=setTimeout(()=>ctl.abort(),16000)
    setFailed(false)
    fetch(url,{signal:ctl.signal}).then(async r=>{
      if(!r.ok)throw Error()
      const album:Album=await r.json()
      if(album?.id!==post.id||!validPhotos(album.photos)||album.photos.length!==post.count)throw Error()
      if(album.frames&&(!Array.isArray(album.frames)||album.frames.length!==post.count||
        !album.frames.every(e=>validId(e?.id)&&(!e.sameAs||validId(e.sameAs)))))throw Error()
      if(active)setData(album)
    }).catch(()=>{if(active)setFailed(true)}).finally(()=>clearTimeout(timeout))
    return ()=>{active=false;ctl.abort();clearTimeout(timeout)}
  },[url,post.id,post.count,attempt])
  const tagged=selected?post.tags?.[selected.id]||[]:[]
  const last=data&&previous?data.photos.findIndex(v=>sameImage(v,previous.url))+1:0
  const missing=!!data&&!!previous&&!explicit&&!last
  const index=explicit||last||1
  const image=data?.photos[index-1]
  const people=members.filter(m=>post.tags?.[m.id]?.includes(index))
  const positions=filtered&&tagged.length?tagged:(data?.photos||[]).map((_,i)=>i+1)
  const offset=positions.indexOf(index)
  const sheet=positions.slice(page*size,(page+1)*size)
  function go(n:number){
    if(!n||n<1||n>post.count)return
    if(!positions.includes(n))refine(false)
    move(n);showGrid(false)
  }
  function step(delta:number){if(offset>=0)go(positions[offset+delta])}
  function toggleGrid(){
    setPage(Math.floor(Math.max(0,offset)/size));showGrid(!grid)
    viewer.current?.closest('dialog')?.scrollTo(0,0)
  }
  useEffect(()=>{
    if(image&&!missing)fail(!saveMark('history',{post:post.id,title:post.title,url:image,at:index}))
  },[post.id,post.title,index,image,missing])
  useEffect(()=>{
    function onFull(){
      if(ownsFull.current&&!document.fullscreenElement){ownsFull.current=false;setWide(false)}
    }
    document.addEventListener('fullscreenchange',onFull)
    return ()=>{
      document.removeEventListener('fullscreenchange',onFull)
      if(ownsFull.current&&document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
    }
  },[])
  function expand(){
    if(wide){
      if(ownsFull.current&&document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
      ownsFull.current=false
    }else if(!document.fullscreenElement&&document.fullscreenEnabled&&document.documentElement.requestFullscreen){
      ownsFull.current=true
      void document.documentElement.requestFullscreen().catch(()=>{ownsFull.current=false})
    }
    viewer.current?.closest('dialog')?.scrollTo(0,0)
    setWide(!wide)
  }
  function dismiss(){if(wide)expand();else close()}
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.target instanceof HTMLSelectElement||e.altKey||e.metaKey||e.ctrlKey||!data||missing)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        const delta=e.key==='ArrowLeft'?-1:1
        if(grid)setPage(n=>Math.min(Math.ceil(positions.length/size)-1,Math.max(0,n+delta)))
        else step(delta)
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  return <Modal label={title} className={'blog-reader'+(wide?' full187':'')} onClose={dismiss}>
    {failed?<Empty action={<button className="button outline" onClick={()=>retry(n=>n+1)}>{t('다시 불러오기')}</button>}>{t('사진 목록을 불러오지 못했어요')}</Empty>:
    missing?<Empty action={<button className="button outline" onClick={()=>move(1)}>{L('첫 사진 보기','View first photo','最初の写真を見る')}</button>}>
      {L('저장했던 사진이 이 글에 더 이상 없어요','This saved photo is no longer in the post','保存した写真はこの記事から削除されています')}</Empty>:
    !data||!image?<div className="blog-image" role="status"><span>{t('사진을 불러오는 중')}</span></div>:
    <div className="viewer187" ref={viewer}>
      {grid?<div className="sheet187">
        {sheet.map(n=><button key={n} onClick={()=>go(n)} aria-label={L(n+'번 사진','Photo '+n,n+'枚目')} aria-current={n===index}>
          <LazyImage src={data.photos[n-1]} aspect="4 / 3" alt="" label={'#'+n}/><b>{String(n).padStart(2,'0')}</b></button>)}
      </div>:<Zoom187 key={image} url={image} title={title+' '+t('사진 {0} / {1}',index,post.count)} wide={wide} expand={expand} step={step}/>}
      <div className="blog-controls">
        <button type="button" className="icon-button" aria-label={grid?L('이전 묶음','Previous set','前へ'):t('앞 사진')}
          disabled={grid?page<=0:offset<=0} onClick={()=>grid?setPage(page-1):step(-1)}><StepLabel205 action="prev"/></button>
        {grid?<select value={page} aria-label={L('사진 묶음','Photo set','一覧ページ')} onChange={e=>setPage(+e.target.value)}>
          {Array.from({length:Math.ceil(positions.length/size)},(_,i)=><option key={i} value={i}>{i*size+1} – {Math.min(positions.length,(i+1)*size)} / {positions.length}</option>)}
        </select>:<select value={index} aria-label={t('사진 번호')} onChange={e=>go(+e.target.value)}>
          {positions.map(n=><option key={n} value={n}>{String(n).padStart(2,'0')} / {post.count}</option>)}
        </select>}
        <button type="button" className="icon-button" aria-label={grid?L('다음 묶음','Next set','次へ'):t('다음 사진 보기')}
          disabled={grid?(page+1)*size>=positions.length:offset>=positions.length-1} onClick={()=>grid?setPage(page+1):step(1)}><StepLabel205 action="next"/></button>
        {!wide&&<button className="switch187" aria-pressed={grid} onClick={toggleGrid}>
          {grid?<Picture/>:<LayoutGrid/>}{grid?L('한 장씩','Single','一枚ずつ'):L('모아보기','Grid','一覧')}</button>}
      </div>
      {!wide&&selected&&tagged.length>0&&<button className="subset187" aria-pressed={filtered} onClick={()=>{
        if(!filtered&&!tagged.includes(index))move(tagged[0])
        setPage(0);refine(!filtered)
      }}>{filtered?L('모든 사진 보기','All photos','すべての写真'):memberName(selected)+L(' 사진만 보기',' only','の写真のみ')+' ('+tagged.length+')'}</button>}
      {!grid&&!wide&&<LibraryActions post={post} title={title} at={index} url={image} entry={data.frames?.[index-1]} people={people}/>}
      {lost&&!wide&&<small>{L('이 기기에 이어보기 위치를 저장하지 못했어요','Could not save progress','この端末に位置を保存できません')}</small>}
    </div>}
    {!wide&&<>
      <div className="blog-links"><PostDate post={post}/>{image&&!missing&&!grid&&<TextLink external href={image}>{t('사진 원본')}</TextLink>}
        <TextLink external href={postLink(post)}>{t('공식 글 보기')}</TextLink></div>
      <Related post={post}/>
      {getLocale()!=='ko'&&title!==post.title&&<details className="source-text"><summary>{t('원제')}</summary><p lang="ko">{wording(post.title)}</p></details>}
      <ArticleCopy key={post.id+getLocale()} source={typeof data?.copy==='string'?data.copy.slice(0,30000):''} original={postLink(post)}/>
    </>}
  </Modal>
}
