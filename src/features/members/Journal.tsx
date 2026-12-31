import {Faces,foreground} from '../../components/Cast'
import {VideoThumbnail} from '../../components/VideoThumbnail'
import {showId} from '../records/shows'
import '../records/records.css'
import {useState,useMemo} from 'react'
import {useToday,dayCount,dayDistance,validDay} from '../../app/dates'
import {useFeed} from '../../data/DataSyncService'
import {members} from '../../data/catalog'
import type {Member,Video,Photo} from '../../data/model'
import {recordText,memberName} from '../../i18n/records'
import {LazyImage} from '../../components/ui'
import {inHistory,VideoModal,PhotoModal} from '../../components/Cards'
import {useWav} from '../../app/wavState'
import {href} from '../../app/routes'
import {L,link} from '../os/common'
import './journal40.css'

export default function Journal({member:m}:{member:Member}){
 const today=useToday(),{watched,owned}=useWav()
 const archive=useFeed('archive'),video=useFeed('videos')
 const [which,choose]=useState(0),[open,show]=useState<Video|Photo>()
 const [limit,setLimit]=useState(3)
 const id=m.id
 const {photos,cards,clips,pairs,first,stage}=useMemo(()=>{
  const photos=archive.value.photos.filter(x=>x.members.includes(id)&&x.image)
  const cards=archive.value.objekts.filter(x=>x.members.includes(id))
  const clips=video.value.items.filter(x=>x.members.includes(id))
  const dated=clips.filter(v=>!v.unavailable&&v.date&&v.date>=m.reveal&&v.date<=today)
  const first=dated.filter(v=>v.kind==='signal'&&v.official&&v.memberBasis!=='title'&&v.members.length<24).sort((a,b)=>a.date!.localeCompare(b.date!)||a.id.localeCompare(b.id))[0]
  const stage=dated.filter(v=>v.broadcast?.cut==='focus'&&v.members.length===1).sort((a,b)=>b.date!.localeCompare(a.date!))[0]
  const pairs=members.filter(x=>x.id!==id).map(x=>({x,n:clips.filter(v=>!v.unavailable&&(!v.date||v.date<=today)&&v.members.length<24&&v.members.includes(x.id)).length})).filter(p=>p.n).sort((a,b)=>b.n-a.n).slice(0,3)
  return {photos,cards,clips,pairs,first,stage}
 },[archive.value,video.value,id,today,m.reveal])
 let year=Number(today.slice(0,4)),birthday=year+m.birth.slice(4)
 while(!validDay(birthday)||birthday<today)birthday=String(++year)+m.birth.slice(4)
 const days=dayDistance(today,birthday)
 const options=[L('새 영상','Latest','新着'),L('안 본 영상','Unwatched','未視聴'),'SIGNAL',L('직캠','Fancams','チッケム'),L('생일 영상','Birthdays','誕生日')]
 const rows=clips.filter(v=>[true,!inHistory(v,watched),v.kind==='signal',v.kind==='fancam',/생일|誕生日|birthday|hbd/i.test(v.title)][which])
 const seen=new Set<string>()
 const gallery=photos.filter(v=>{
   if(v.members.length!==1||v.unavailable||v.sameAs||v.date&&v.date>today)return false
   if(v.origin!=='official-x'&&v.origin!=='cosmo-room')return true
   if(seen.has(v.source))return false
   seen.add(v.source)
   return true
 }).slice(0,4)
 const picks=gallery.length?gallery:photos.slice(0,4)
 return <section className="journal40" data-member={id}>
 <header><div><small>{id}　/　MEMBER JOURNAL</small><h2>{memberName(m)}{L('의 기록',' journal','の記録')}</h2></div>
 <span>{L('공개','Revealed','公開')} D+{dayCount(m.reveal,today)}　{L('생일','Birthday','誕生日')} {days?'D−'+days:'TODAY'}</span></header>
 <div className="stats40">
 <a href={href('members',id,undefined,'gallery')}>{L('사진','Photos','写真')}<b>{photos.length.toLocaleString()}</b></a>
 <a href={link('channel',{member:id})}>{L('출연 영상','Videos','動画')}<b>{clips.length.toLocaleString()}</b></a>
 <a href={href('objekt','catalog',{member:id})}>{L('소장','Owned','所持')} / Objekt<b>{cards.filter(v=>owned[v.id]).length} / {cards.length}</b></a>
 </div>
 {(archive.status==='fallback'||video.status==='fallback')&&<small>{L('기본 자료로 표시 중','Showing local sample','基本データを表示中')}</small>}
 <a className="recLine" href={href('archive','photos',{member:id})}>{L('사진과 영상 날짜별로 보기','Photos and videos by date','写真と動画を日付順に見る')}</a>
 <div className="photos40">{picks.map(v=><button key={v.id} onClick={()=>show(v)}><LazyImage as="span" src={v.image} backup={v.original} alt={recordText(v.title)} label={id}/></button>)}</div>
 {video.status!=='fallback'&&first&&<div className="first14">
 <button className="recClip" onClick={()=>show(first)}><VideoThumbnail id={first.id}/><span>
 <small>{L('출연 기록이 가장 이른 SIGNAL','Earliest SIGNAL tag since reveal','公開後の最初のSIGNALタグ')} <time>{first.date}</time></small>
 <strong>{recordText(first.title)}</strong><Faces members={foreground(first.members,[id])}/>
 </span></button>
 <small>{L('공식 채널에서 출연이 확인된 가장 이른 기록이에요 24인 단체 영상과 제목만으로 붙인 태그는 제외했어요','Official channel, excluding full-group and title-only tags','公式チャンネルの全員タグとタイトルのみのタグを除きます')}</small>
 {stage?.broadcast&&stage.date&&<a className="recLine" href={href('media','record',{event:showId(stage.date,stage.broadcast.show)})}>
 <span>{L('최근 개인 직캠이 있는 무대','Latest show with a solo cam','個人映像のある最新の舞台')}</span><strong><time>{stage.date}</time> {recordText(stage.broadcast.song)}</strong>
 </a>}</div>}
 <div className="filters40">{options.map((x,i)=><button key={i} aria-pressed={i===which} onClick={()=>{choose(i);setLimit(3)}}>{x}</button>)}</div>
 {rows.slice(0,limit).map(v=><button className="clip40" key={v.id} onClick={()=>show(v)}><small>{v.date}</small><Faces members={v.members}/>{recordText(v.title)}</button>)}
 {!rows.length&&<p>{L('이 분류에 등록된 영상이 없어요','No matching clips','該当する動画はありません')}</p>}
 {rows.length>limit&&<button className="text-link" onClick={()=>setLimit(limit+6)}>{L('영상 더 보기','More videos','もっと見る')}</button>}
 {!!pairs.length&&<div className="pairs40"><small>{L('함께 태그된 영상','Tagged together','共演タグ')}</small>{pairs.map(({x,n})=><a key={x.id} href={href('lab','chemistry',{left:id,right:x.id,scenes:'1'})}>{memberName(x)}　{n}</a>)}</div>}
 {open&&(open.kind==='photo'?<PhotoModal photo={open} photos={picks} select={show} onClose={()=>show(undefined)}/>:<VideoModal video={open} onClose={()=>show(undefined)}/>)}
 </section>
}
