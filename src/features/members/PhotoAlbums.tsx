import {useEffect,useMemo,useState} from 'react'
import {readBlogIndex,albumPath,briefTitle,postLink,validPhotos,type BlogCard} from '../../data/officialBlog'
import {asset} from '../../data/DataSyncService'
import {dimensions} from '../../data/catalog'
import type {Member,Photo} from '../../data/model'
import {PhotoCard,PhotoModal} from '../../components/Cards'
import {usePagination,Pagination} from '../../components/ui'
import {L} from '../os/common'
import {useToday} from '../../app/dates'
import {href} from '../../app/routes'
import './portraits.css'

function mentions(p:BlogCard,m:Member){
 const title=briefTitle(p.title).normalize('NFKC').toLowerCase()
 const name=m.ko.length===3&&!['S09','S11'].includes(m.id)?m.ko.slice(1):m.ko
 if(new RegExp('(^|[^가-힣])('+name+'|'+m.ko+')(이|와|과|의|[^가-힣]|$)').test(title)||new RegExp('\\b'+m.en.toLowerCase()+'\\b').test(title))return true
 const range=title.match(/s(\d+)\s*~\s*s(\d+)/)
 if(range&&+m.id.slice(1)>=+range[1]&&+m.id.slice(1)<=+range[2])return true
 const units:Record<string,string>={sun:'sun',moon:'moon',neptune:'neptune',zenith:'zenith',lovelution:'lovelution',evolution:'evolution',aria:'aria',vv:'visionary-vision',glow:'glow',nxt:'nxt','∞':'hatchi','kr)ystal':'kre'}
 return Object.entries(units).some(([key,id])=>(key==='∞'||key==='kr)ystal'?title.includes(key):new RegExp('\\b'+key+'\\b').test(title))&&dimensions.some(d=>d.id===id&&d.members.includes(m.id)))
}
function Album({post}:{post:BlogCard}){
 const [rows,set]=useState<Photo[]>([]),[failed,error]=useState(false),[active,open]=useState<Photo>()
 useEffect(()=>{
  const c=new AbortController()
  fetch(asset(albumPath(post)),{signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
   if(data.id!==post.id||!validPhotos(data.photos)||data.photos.length!==post.count)throw Error()
   if(!c.signal.aborted)set(data.photos.map((url:string,i:number)=>({kind:'photo',id:post.id+'-'+i,members:[],title:briefTitle(post.title)+' · '+String(i+1).padStart(3,'0'),source:postLink(post),image:url,original:url,credit:'tripleS · Official Blog',date:post.published})))
  }).catch(()=>{if(!c.signal.aborted)error(true)})
  return ()=>c.abort()
 },[post])
 const pages=usePagination(rows,post.id,6)
 return <><div className="folioHeading"><a href={postLink(post)} target="_blank" rel="noreferrer">{briefTitle(post.title)} ↗</a><span>{post.published} · {post.count}</span></div>
 {!rows.length&&<p role="status">{failed?L('원문 링크에서 확인해 주세요','Open the original above','上の原文をご確認ください'):L('사진을 불러오는 중','Loading images','読み込み中')}</p>}
 <div ref={pages.section} className="media-grid portrait-grid">{pages.rows.map(x=><PhotoCard key={x.id} photo={x} open={()=>open(x)}/>)}</div>
 <Pagination page={pages.page} size={pages.size} total={rows.length} change={pages.move}/>
 {active&&<PhotoModal photo={active} onClose={()=>open(undefined)}/>}</>
}
export default function PhotoAlbums({member}:{member:Member}){
 const [posts,set]=useState<BlogCard[]>([]),[failed,error]=useState(false),[related,limit]=useState(true),[q,search]=useState(''),[chosen,select]=useState('')
 const today=useToday()
 useEffect(()=>{
  const c=new AbortController()
  fetch(asset('data/blog.json'),{signal:c.signal}).then(r=>r.json()).then(data=>{
   if(!c.signal.aborted)set(readBlogIndex(data).filter(p=>p.published&&p.published<=today&&p.published>=member.reveal&&!/^<The univerS>/i.test(p.title)).sort((a,b)=>b.published!.localeCompare(a.published!)||Number(b.id)-Number(a.id)))
  }).catch(()=>{if(!c.signal.aborted)error(true)})
  return ()=>c.abort()
 },[today,member])
 const rows=useMemo(()=>posts.filter(p=>(!related||mentions(p,member))&&(p.title+' '+p.published).toLowerCase().includes(q.toLowerCase().trim())),[posts,member,related,q])
 const album=rows.find(p=>p.id===chosen)
 const pages=usePagination(rows,q+String(related),10)
 return <section className="member-portraits"><p className="feed-note">{L('공식 게시일 기준 · 제목에 멤버나 유닛이 등장하는 앨범이에요. 모든 사진에 해당 멤버가 나오지는 않아요.','Official post dates. Member and unit matches use album titles, not individual photo tags.','公式投稿日順・タイトルのメンバー名やユニットで分類。個々の写真の出演を保証するものではありません。')}</p>
 <div className="portrait-sources">{[true,false].map(r=><button key={String(r)} aria-pressed={related===r} onClick={()=>{limit(r);select('')}}>{r?L('멤버·유닛 관련','Member / unit','メンバー・ユニット'):L('공개 이후 전체','All since reveal','公開以降の全件')}</button>)}</div>
 {failed?<a href={href('home','blog')}>Official Blog ↗</a>:album?<><button className="text-link" onClick={()=>select('')}>← {L('앨범 목록','Albums','一覧')}</button><Album key={album.id} post={album}/></>:<>
 <div className="folioHeading"><input type="search" aria-label="Album" value={q} placeholder={L('앨범명 · 날짜','Album · date','アルバム・日付')} onChange={e=>search(e.target.value)}/><small>{rows.length} {L('앨범','albums','冊')} · {rows.reduce((n,p)=>n+p.count,0).toLocaleString()} {L('장','photos','枚')}</small></div>
 <div ref={pages.section}>{pages.rows.map(p=><button className="folioLink" key={p.id} onClick={()=>select(p.id)}><small>{p.published}</small><span>{briefTitle(p.title)}</span><b>{p.count} ↗</b></button>)}</div>
 <Pagination page={pages.page} size={pages.size} total={rows.length} change={pages.move}/></>}</section>
}
