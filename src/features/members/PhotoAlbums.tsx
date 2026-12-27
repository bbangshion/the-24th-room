import {useEffect,useMemo,useState} from 'react'
import {readBlogIndex,albumPath,briefTitle,postLink,validPhotos,type BlogCard} from '../../data/officialBlog'
import {asset,useFeed} from '../../data/DataSyncService'
import {dimensions} from '../../data/catalog'
import type {Member,Photo} from '../../data/model'
import {PhotoCard,PhotoModal} from '../../components/Cards'
import {usePagination,Pagination} from '../../components/ui'
import {L} from '../os/common'
import {useToday} from '../../app/dates'
import {href} from '../../app/routes'
import './portraits.css'
import credits from '../../../content/explorer-albums.json'
import {Faces,foreground} from '../../components/Cast'
import type {MemberId} from '../../data/model'

const references=new Map(credits.rows.map(x=>[x.id,x]))
const remote=(id:string,frame:string)=>'https://media.chemiexplorer.com/triples/post/'+id+'/'+frame
const source=(p:BlogCard)=>references.get(p.id)?.frames?'https://chemiexplorer.com/triples/news/p/'+p.id:postLink(p)
function albums(input:BlogCard[],today:string){
 const extra=credits.rows.filter(r=>r.frames&&!input.some(p=>p.id===r.id||p.published===r.date&&briefTitle(p.title)===r.title)).map(r=>({
   title:r.title,published:r.date,id:r.id,count:r.frames!.length,cover:remote(r.id,r.cover)+'-960.webp',modified:r.date,revision:r.cover,slug:r.id
 }))
 return [...extra,...input].filter(p=>p.published&&p.published<=today).sort((a,b)=>b.published!.localeCompare(a.published!)||b.id.localeCompare(a.id))
}
const note=()=>L('앨범 단위의 멤버 태그예요. 사진마다 등장하는 멤버는 달라요.','Members are credited per album. Individual photos vary.','アルバム単位のタグです。各写真のメンバーは異なります。')

function mentions(p:BlogCard,m:Member){
 const card=references.get(p.id)
 if(card)return card.members.includes(m.id)
 const title=briefTitle(p.title).normalize('NFKC').toLowerCase()
 const name=m.ko.length===3&&!['S09','S11'].includes(m.id)?m.ko.slice(1):m.ko
 if(new RegExp('(^|[^가-힣])('+name+'|'+m.ko+')(이|와|과|의|[^가-힣]|$)').test(title)||new RegExp('\\b'+m.en.toLowerCase()+'\\b').test(title))return true
 const range=title.match(/s(\d+)\s*~\s*s(\d+)/)
 if(range&&+m.id.slice(1)>=+range[1]&&+m.id.slice(1)<=+range[2])return true
 const units:Record<string,string>={sun:'sun',moon:'moon',neptune:'neptune',zenith:'zenith',lovelution:'lovelution',evolution:'evolution',aria:'aria',vv:'visionary-vision',glow:'glow',nxt:'nxt','∞':'hatchi','kr)ystal':'kre'}
 return Object.entries(units).some(([key,id])=>(key==='∞'||key==='kr)ystal'?title.includes(key):new RegExp('\\b'+key+'\\b').test(title))&&dimensions.some(d=>d.id===id&&d.members.includes(m.id)))
}
function Album({post}:{post:BlogCard}){
 const feed=useFeed('archive')
 const [rows,set]=useState<Photo[]>([]),[failed,error]=useState(false),[active,open]=useState<Photo>()
 useEffect(()=>{
  const extra=references.get(post.id)
  if(extra?.frames){
   set(extra.frames.map((frame,i)=>({kind:'photo',id:'gallery7-ce-'+post.id+'-'+frame,members:[],date:post.published,
    source:source(post),title:post.title+' · '+String(i+1).padStart(3,'0'),credit:'tripleS · Chemi Explorer',
    image:remote(post.id,frame)+'-960.webp',high:remote(post.id,frame)+'-1920.webp',original:remote(post.id,frame)+'-full.jpg'})))
   return
  }
  const c=new AbortController()
  fetch(asset(albumPath(post)),{signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
   if(data.id!==post.id||!validPhotos(data.photos)||data.photos.length!==post.count)throw Error()
   if(!c.signal.aborted)set(data.photos.map((url:string,i:number)=>({kind:'photo',id:post.id+'-'+i,members:[],title:briefTitle(post.title)+' · '+String(i+1).padStart(3,'0'),source:postLink(post),image:url,original:url,credit:'tripleS · Official Blog',date:post.published})))
  }).catch(()=>{if(!c.signal.aborted)error(true)})
  return ()=>c.abort()
 },[post])
 const indexed=useMemo(()=>{
   const known=new Map(feed.value.photos.filter(x=>x.original).map(x=>[x.original!.split('?')[0],x]))
   return rows.map(p=>known.get(p.original?.split('?')[0]||'')??p)
 },[rows,feed.value])
 const pages=usePagination(indexed,post.id,6)
 return <><div className="folioHeading"><a href={source(post)} target="_blank" rel="noreferrer">{briefTitle(post.title)} ↗</a><span>{post.published} · {post.count}</span></div>
 {!rows.length&&<p role="status">{failed?L('원문 링크에서 확인해 주세요','Open the original above','上の原文をご確認ください'):L('사진을 불러오는 중','Loading images','読み込み中')}</p>}
 <div ref={pages.section} className="media-grid portrait-grid">{pages.rows.map(x=><PhotoCard key={x.id} photo={x} open={()=>open(x)}/>)}</div>
 <Pagination page={pages.page} size={pages.size} total={rows.length} change={pages.move}/>
 {active&&<PhotoModal photo={active} photos={indexed} select={open} onClose={()=>open(undefined)}/>}</>
}
export default function PhotoAlbums({member}:{member:Member}){
 const [posts,set]=useState<BlogCard[]>([]),[failed,error]=useState(false),[related,limit]=useState(true),[q,search]=useState(''),[chosen,select]=useState('')
 const today=useToday()
 useEffect(()=>{
  const c=new AbortController()
  fetch(asset('data/blog.json'),{signal:c.signal}).then(r=>r.json()).then(data=>{
   if(!c.signal.aborted)set(albums(readBlogIndex(data),today).filter(p=>p.published&&p.published<=today&&p.published>=member.reveal&&!/^<The univerS>/i.test(p.title)).sort((a,b)=>b.published!.localeCompare(a.published!)||Number(b.id)-Number(a.id)))
  }).catch(()=>{if(!c.signal.aborted)error(true)})
  return ()=>c.abort()
 },[today,member])
 const rows=useMemo(()=>posts.filter(p=>(!related||mentions(p,member))&&(p.title+' '+p.published).toLowerCase().includes(q.toLowerCase().trim())),[posts,member,related,q])
 const album=rows.find(p=>p.id===chosen)
 const pages=usePagination(rows,q+String(related),10)
 return <section className="member-portraits"><p className="feed-note">{note()} {L('태그가 없으면 제목으로 분류합니다.','Untagged albums use title matches.','タグがない場合はタイトルで分類します。')} · <a href="https://chemiexplorer.com/" target="_blank" rel="noreferrer">Chemi Explorer ↗</a></p>
 <div className="portrait-sources">{[true,false].map(r=><button key={String(r)} aria-pressed={related===r} onClick={()=>{limit(r);select('')}}>{r?L('멤버·유닛 관련','Member / unit','メンバー・ユニット'):L('공개 이후 전체','All since reveal','公開以降の全件')}</button>)}</div>
 {failed?<a href={href('home','blog')}>Official Blog ↗</a>:album?<><button className="text-link" onClick={()=>select('')}>← {L('앨범 목록','Albums','一覧')}</button><Album key={album.id} post={album}/></>:<>
 <div className="folioHeading"><input type="search" aria-label="Album" value={q} placeholder={L('앨범명 · 날짜','Album · date','アルバム・日付')} onChange={e=>search(e.target.value)}/><small>{rows.length} {L('앨범','albums','冊')} · {rows.reduce((n,p)=>n+p.count,0).toLocaleString()} {L('장','photos','枚')}</small></div>
 <div ref={pages.section}>{pages.rows.map(p=><button className="folioLink" key={p.id} onClick={()=>select(p.id)}><small>{p.published}</small><span>{briefTitle(p.title)}</span>{references.has(p.id)&&<Faces members={foreground(references.get(p.id)!.members as MemberId[],[member.id])} limit={2}/>}<b>{p.count} ↗</b></button>)}</div>
 <Pagination page={pages.page} size={pages.size} total={rows.length} change={pages.move}/></>}</section>
}

export function PairAlbums({left,right}:{left:MemberId;right:MemberId}){
 const [posts,set]=useState<BlogCard[]>([])
 const today=useToday()
 useEffect(()=>{
   const c=new AbortController()
   fetch(asset('data/blog.json'),{signal:c.signal,cache:'force-cache'}).then(r=>r.json()).then(data=>{
     if(!c.signal.aborted)set(albums(readBlogIndex(data),today))
   }).catch(()=>{if(!c.signal.aborted)set(albums([],today))})
   return ()=>c.abort()
 },[today])
 // Retain the fetched index across picks. Only the shelf view resets.
 return <PairShelf key={left+right} left={left} right={right} posts={posts}/>
}
function PairShelf({left,right,posts}:{left:MemberId;right:MemberId;posts:BlogCard[]}){
 const [chosen,pick]=useState<BlogCard>()
 const [limit,more]=useState(3)
 const list=useMemo(()=>posts.filter(p=>{
   const tags=references.get(p.id)?.members
   return tags&&tags.length<24&&tags.includes(left)&&tags.includes(right)
 }),[posts,left,right])
 if(!list.length)return null
 return <section className="album13">
 <div><h4>{L('함께한 앨범','Shared albums','共通アルバム')} <b>{list.length}</b></h4>
 {chosen?<button onClick={()=>pick(undefined)}>← {L('목록','Back','戻る')}</button>:limit<list.length&&<button onClick={()=>more(n=>n+6)}>{L('더 보기','More','もっと見る')} ＋</button>}</div>
 <p>{note()} · <a href="https://chemiexplorer.com/" target="_blank" rel="noreferrer">Chemi Explorer ↗</a></p>
 {chosen?<div className="member-portraits"><Album key={chosen.id} post={chosen}/></div>:<div className="albumShelf">{list.slice(0,limit).map(p=>
 <button key={p.id} onClick={()=>pick(p)}>
 <img loading="lazy" decoding="async" src={p.preview?asset(p.preview):p.cover} alt="" onError={e=>{const img=e.currentTarget;if(img.src!==p.cover)img.src=p.cover;else img.hidden=true}}/>
 <span><small>{p.published}　/　{p.count}</small>{briefTitle(p.title)}</span></button>)}</div>}
 </section>
}
