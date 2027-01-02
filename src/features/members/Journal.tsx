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
import rewind from './rewind205.json'

export default function Journal({member:m}:{member:Member}){
 const today=useToday(),{watched,owned}=useWav()
 const archive=useFeed('archive'),video=useFeed('videos')
 const [which,choose]=useState(0),[open,show]=useState<Video|Photo>()
 const [limit,setLimit]=useState(3)
 const id=m.id
 const {photos,cards,clips,pairs,first,stage,pick}=useMemo(()=>{
  const photos=archive.value.photos.filter(x=>x.members.includes(id)&&x.image&&!x.unavailable&&!x.sameAs&&(!x.date||x.date<=today)).sort((a,b)=>(b.date||'').localeCompare(a.date||''))
  const cards=archive.value.objekts.filter(x=>x.members.includes(id))
  const clips=video.value.items.filter(x=>x.members.includes(id)&&!x.unavailable&&(!x.date||x.date<=today)).sort((a,b)=>(b.date||'').localeCompare(a.date||''))
  const pick=clips.find(v=>v.id===rewind[id as keyof typeof rewind]&&v.official&&v.members.length===1)
  const dated=clips.filter(v=>!v.unavailable&&v.date&&v.date>=m.reveal&&v.date<=today)
  const first=dated.filter(v=>v.kind==='signal'&&v.official&&v.memberBasis!=='title'&&v.members.length<24).sort((a,b)=>a.date!.localeCompare(b.date!)||a.id.localeCompare(b.id))[0]
  const stage=dated.filter(v=>v.broadcast?.cut==='focus'&&v.members.length===1).sort((a,b)=>b.date!.localeCompare(a.date!))[0]
  const counts=new Map<string,number>()
  for(const v of clips)if(v.members.length<24)for(const key of v.members)if(key!==id)counts.set(key,(counts.get(key)??0)+1)
  const pairs=members.map(x=>({x,n:counts.get(x.id)??0})).filter(p=>p.n).sort((a,b)=>b.n-a.n).slice(0,3)
  return {photos,cards,clips,pairs,first,stage,pick}
 },[archive.value,video.value,id,today,m.reveal])
 let year=Number(today.slice(0,4)),birthday=year+m.birth.slice(4)
 while(!validDay(birthday)||birthday<today)birthday=String(++year)+m.birth.slice(4)
 const days=dayDistance(today,birthday)
 const options=[L('최근 영상','Latest','新着'),L('안 본 영상','Unwatched','未視聴'),'SIGNAL',L('직캠','Fancams','チッケム'),L('생일 영상','Birthdays','誕生日')]
 const rows=clips.filter(v=>[true,!inHistory(v,watched),v.kind==='signal',v.kind==='fancam',/생일|誕生日|birthday|hbd/i.test(v.title)][which])
 const seen=new Set<string>()
 const gallery=photos.filter(v=>{
   if(v.members.length!==1||v.unavailable||v.sameAs||v.date&&v.date>today)return false
   if(v.origin!=='official-x'&&v.origin!=='cosmo-room')return true
   if(seen.has(v.source))return false
   seen.add(v.source)
   return true
 }).slice(0,4)
 const picks=archive.status==='fallback'?[]:gallery.length?gallery:photos.slice(0,4)
 return <section className="journal40" data-member={id}>
 <header><div><small>{id}　MEMBER JOURNAL</small><h2>{memberName(m)}{L('의 기록',' journal','の記録')}</h2></div>
 <span>{L('공개일','Revealed','公開')} D+{dayCount(m.reveal,today)}　{L('생일','Birthday','誕生日')} {days?'D−'+days:'TODAY'}</span></header>
 <div className="stats40">
 <a href={href('members',id,undefined,'gallery')}>{L('사진','Photos','写真')}<b>{photos.length.toLocaleString()}</b></a>
 <a href={link('channel',{member:id})}>{L('멤버 태그 영상','Tagged videos','メンバータグ動画')}<b>{clips.length.toLocaleString()}</b></a>
 <a href={href('objekt','catalog',{member:id})}>{L('소장한 Objekt','Owned Objekt','所持したObjekt')}<b>{cards.filter(v=>owned[v.id]).length} / {cards.length}</b></a>
 </div>
 {(archive.status==='fallback'||video.status==='fallback')&&<small>{L('기본 자료로 표시 중','Showing local sample','基本データを表示中')}</small>}
 <a className="recLine" href={href('archive','photos',{member:id})}>{L('사진과 영상으로 그날 다시 보기','Revisit a day in photos and videos','写真と動画であの日を振り返る')}</a>
 <div className="photos40">{picks.map(v=><button key={v.id} onClick={()=>show(v)}><LazyImage as="span" src={v.image} backup={v.original} alt={recordText(v.title)} label={id}/></button>)}</div>
 <div className="rewind205">
 {video.status!=='fallback'&&first&&<div className="first14 firstTag205">
 <button type="button" className="recClip" onClick={()=>show(first)}><VideoThumbnail id={first.id}/><span>
 <small>{L('첫 SIGNAL 태그','First SIGNAL tag','最初のSIGNALタグ')} <time>{first.date}</time></small>
 <strong>{recordText(first.title.split('|')[0].trim()||first.title)}</strong><Faces members={foreground(first.members,[id])}/>
 </span></button></div>}
 {pick&&pick.id!==first?.id&&<button type="button" className="recClip" onClick={()=>show(pick)}><VideoThumbnail id={pick.id}/><span>
 <small>{L('WAV가 다시 꺼낸 한 편','A WAV pick','WAVの選んだ一本')} <time>{pick.date}</time></small>
 <strong>{recordText(pick.title.split('|')[0].trim()||pick.title)}</strong><Faces members={pick.members}/>
 </span></button>}
 </div>
 <div className="first14">
 {first&&video.status!=='fallback'&&<small className="credit205">{L('공개일 이후 공식 채널에 남은 태그를 따라 찾았어요　24인 단체와 제목에서만 찾은 이름은 뺐어요','First official SIGNAL tag since reveal, excluding all-member and title-only tags','公開後の公式チャンネルのタグを基準に、全員とタイトルだけの記録を除きました')}</small>}
 {stage?.broadcast&&stage.date&&<a className="recLine" href={href('media','record',{event:showId(stage.date,stage.broadcast.show)})}>
 <span>{L('가장 최근에 담긴 개인 직캠 무대','Latest show with a solo cam','個人映像のある最新の舞台')}</span><strong><time>{stage.date}</time> {recordText(stage.broadcast.song)}</strong>
 </a>}
 </div>
 <div className="filters40">{options.map((x,i)=><button key={i} aria-pressed={i===which} onClick={()=>{choose(i);setLimit(3)}}>{x}</button>)}</div>
 {rows.slice(0,limit).map(v=><button className="clip40" key={v.id} onClick={()=>show(v)}><time>{v.date}</time><strong>{recordText(v.title)}</strong><Faces members={foreground(v.members,[id])}/></button>)}
 {!rows.length&&<p>{L('이 분류에 등록된 영상이 없어요','No matching clips','該当する動画はありません')}</p>}
 {rows.length>limit&&<button className="text-link" onClick={()=>setLimit(limit+6)}>{L('영상 더 보기','More videos','もっと見る')}</button>}
 {!!pairs.length&&<div className="pairs40"><small>{L('함께 나온 영상　24인 단체 제외','Tagged together, except full group','共演タグ　全員を除く')}</small>{pairs.map(({x,n})=><a key={x.id} href={href('lab','chemistry',{left:id,right:x.id,scenes:'1'})}>{memberName(x)}　{n}</a>)}</div>}
 {open&&(open.kind==='photo'?<PhotoModal photo={open} photos={picks} select={show} onClose={()=>show(undefined)}/>:<VideoModal video={open} onClose={()=>show(undefined)}/>)}
 </section>
}
