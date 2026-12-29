import { wording } from '../../i18n/wording.js'
import {Cast} from '../../components/Cast'
import {useMemo,useState} from 'react'
import {useFeed} from '../../data/DataSyncService'
import {members,releases} from '../../data/catalog'
import {kstDay,validDay} from '../../app/dates'
import {href} from '../../app/routes'
import type {MemberId,Video,Photo} from '../../data/model'
import {ActivityLine,inHistory,VideoCard,VideoModal,PhotoCard,PhotoModal} from '../../components/Cards'
import {recordText,nameFor} from '../../i18n/records'
import {useWav,toggleItem} from '../../app/wavState'
import {L,MemberSelect,link,empty,num,normalize,CopyLink} from './common'

import {Air} from './Live'
type Props={view:string;member:MemberId;query:URLSearchParams}
export default function LibraryView({view,member,query}:Props){
 return view==='channel'?<Channel member={member} query={query}/>:view==='time'?<Time query={query}/>:<Concerts query={query}/>
}
function PlayerGrid({rows}:{rows:Video[]}){
 const [max,set]=useState(8),[open,show]=useState<Video>()
 return <><div className="osTiles">{rows.slice(0,max).map(x=><VideoCard video={x} key={x.id} open={()=>show(x)}/>)}</div>
 {rows.length>max&&<button className="osBtn" onClick={()=>set(max+16)}>{L('더 보기','More','もっと見る')}</button>}
 {open&&<VideoModal video={open} onClose={()=>show(undefined)}/>}</>
}
function Channel({member,query}:Omit<Props,'view'>){
 const feed=useFeed('videos')
 const wav=useWav()
 const [id,set]=useState<MemberId|''>(member)
 const [pair,choose]=useState<MemberId|''>((query.get('pair')??'') as MemberId)
 const [kind,mode]=useState('all'),[q,search]=useState(''),[year,period]=useState(query.get('year')||''),[only,hide]=useState(query.get('unseen')==='1')
 const [untagged,review]=useState(false)
 const [active,select]=useState(query.get('video')||'')
 const [open,show]=useState(false)
 const list=feed.value.items.filter(x=>(!year||x.date?.startsWith(year))&&(untagged?!x.members.length:((!id||x.members.includes(id))&&(!pair||x.members.includes(pair))))&&
 (kind==='all'||(kind==='fan'?x.fanFocus:kind===x.kind))&&(!only||!inHistory(x,wav.watched))&&
 (!q||normalize(x.title+' '+recordText(x.title)+' '+x.date+' '+x.channel).includes(normalize(q))))
 const index=Math.max(0,list.findIndex(x=>x.id===active))
 const current=list[index],next=list[(index+1)%list.length]
 return <>
 <Air videos={feed.value.items}/>{year&&<button className="osBtn" onClick={()=>period("")}>{year} ×</button>}
 <div className="osActions">{!untagged&&<><MemberSelect id={id} all onChange={s=>{set(s);if(pair===s)choose('')}}/> × <MemberSelect id={pair} all exclude={id} onChange={choose}/></>}

 <select aria-label={L('영상 분류','Filter','種類')} value={kind} onChange={e=>mode(e.target.value)}>
 {Object.entries({all:L('전체','All','すべて'),signal:'SIGNAL',fan:L('팬 직캠','Fancams','ファンカム'),stage:L('무대','Stages','ステージ'),official:L('공식','Official','公式')}).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <input type="search" value={q} onChange={e=>search(e.target.value)} placeholder={L('제목 날짜 채널','Title, date, channel','タイトル・日付・チャンネル')}/>
 <label><input type="checkbox" checked={only} onChange={()=>hide(!only)}/> {L('안 본 것만','Unwatched','未視聴のみ')}</label> <label><input type="checkbox" checked={untagged} onChange={e=>{review(e.target.checked);select('')}}/> {L('전체에서 멤버 미태그만','All untagged videos','全体のメンバー未設定のみ')}</label></div>
 {current?<><div className="osDuo"><button className="osScreen" onClick={()=>show(true)}><img src={'https://i.ytimg.com/vi/'+current.id+'/hqdefault.jpg'} alt=""/><strong>▶ {L('시청하기','Watch','再生')}</strong></button>
 <article className="osPanel"><div className="osTiny">NOW {index+1} / {num(list.length)} &nbsp; {current.date}</div><h2>{recordText(current.title)}</h2><Cast key={current.id} video={current}/><p>{current.channel} {('memberBasis' in current && current.memberBasis==='title')&&L(' 제목 기준 태그',' Title tags',' タイトル基準')}</p>
 <div className="osActions"><button className="osBtn" onClick={()=>select(list[(index+list.length-1)%list.length].id)}>{L('이전','Prev','前へ')}</button>
 <button className="osBtn" onClick={()=>select(next.id)}>{L('다음','Next','次へ')} – </button>
 <button className="osBtn" aria-pressed={inHistory(current,wav.watched)} onClick={()=>toggleItem('watched',current.id,current.alternateIds)}>{L('시청 완료','Watched','視聴済み')}</button></div>
 {list.length>1&&<p>NEXT {recordText(next.title)}</p>}</article></div>
 {open&&<VideoModal key={current.id} autoPlay video={current} onClose={()=>show(false)}>{list.length>1&&<button className="osBtn" onClick={()=>select(next.id)}>NEXT – </button>}</VideoModal>}
 <PlayerGrid rows={list}/></>:<p>{empty()}</p>}
 </>
}
function Time({query}:{query:URLSearchParams}){
 const today=kstDay()
 const initial=query.get('date')??''
 const [date,set]=useState(validDay(initial)&&initial<=today?initial:today)
 const [exact,mode]=useState(query.get("through")!=="1")
 const [preview,show]=useState<Photo>()
 const archive=useFeed('archive').value,media=useFeed('videos').value,events=useFeed('latest').value.events
 const matches=(d?:string)=>!!d&&d.length===10&&(exact?d===date:d<=date)
 const dated=<T extends {date?:string}>(list:T[])=>list.filter(x=>matches(x.date)).sort((x,y)=>y.date!.localeCompare(x.date!))
 const photos=dated(archive.photos),videos=dated(media.items),objekts=dated(archive.objekts)
 const roster=members.filter(m=>m.reveal<=date)
 const days=useMemo(()=>[...new Set([...events,...media.items,...archive.photos,...archive.objekts,...releases].flatMap(r=>r.date&&validDay(r.date)&&r.date<=today?[r.date]:[]))].sort(),[events,media,archive,today])
 const prior=days.filter(d=>d<date).at(-1),next=days.find(d=>d>date)
 const update=(d:string)=>{set(d);if(validDay(d))history.replaceState(null,'',link("time",{date:d,through:exact?"0":"1"}))}
 return <>
 <div className="osActions">
 <button className="osBtn" disabled={!prior} onClick={()=>prior&&update(prior)}>{L('이전 기록','Previous date','前の記録')}</button>
 <input aria-label={L('날짜','Date','日付')} type="date" max={today} value={date} onChange={e=>{if(e.target.value<=today)update(e.target.value)}}/>
 <button className="osBtn" disabled={!next} onClick={()=>next&&update(next)}>{L('다음 기록','Next date','次の記録')} – </button>
 <label><input type="checkbox" checked={!exact} onChange={()=>{mode(!exact);history.replaceState(null,"",link("time",{date,through:exact?"1":"0"}))}}/> {L('이날까지 누적','Through this date','この日までの累計')}</label>
 <CopyLink url={new URL(link("time",{date,through:exact?"0":"1"}),location.href).href}/></div>
 {validDay(date)&&<>
 <p>{L('공개된 멤버','Members revealed','公開済みのメンバー')} {roster.length}/24</p>
 <div className="osActions">{roster.map(m=><a key={m.id} href={link('desk',{member:m.id})}>{m.id} {nameFor(m.id)}</a>)}</div>
 <div className="osPanel osStats">{[L('사진','Photos','写真'),L('영상','Videos','動画'),'Objekt',L('음반','Releases','リリース')].map((n,i)=><div key={n}>{n}<strong>{num([photos,videos,objekts,dated(releases)][i].length)}</strong></div>)}</div>
 <p className="osHint">{L('날짜가 있는 기록을 종류별로 최근 8개씩 보여 드려요','Indexed dates only Showing up to eight recent records per type','日付不明を除き、各種類の新しい8件を表示')}</p>
 {dated(events).slice(0,8).map(x=><ActivityLine key={x.id} item={x}/>)}
 {dated(releases).slice(0,8).map(x=><a className="osLine" key={x.id} href={href('archive','discography',{release:x.id})}>{x.date} {recordText(x.title)}</a>)}
 <div className="osTiles">{photos.slice(0,8).map(x=><PhotoCard key={x.id} photo={x} open={()=>show(x)}/>)}</div>
 {preview&&<PhotoModal photo={preview} photos={photos.slice(0,8)} select={show} onClose={()=>show(undefined)}/>}
 <div className="osThumbs">{objekts.slice(0,8).map(x=><a key={x.id} href={link('ar',{card:x.id})}><img loading="lazy" src={x.image} alt={wording(x.title)}/>{wording(x.title)}</a>)}</div>
 <PlayerGrid rows={videos.slice(0,8)}/></>}
 </>
}
function Concerts({query}:{query:URLSearchParams}){
 const tours=useFeed('latest').value.events.filter(x=>x.type==='tour').sort((a,b)=>b.date.localeCompare(a.date))
 const [q,set]=useState(''),[id,choose]=useState(query.get('show')||'')
 const [person,filter]=useState<MemberId|''>('')
 const records=tours.filter(x=>normalize(x.title+recordText(x.title)+x.detail+recordText(x.detail)+x.date).includes(normalize(q)))
 const event=records.find(x=>x.id===id)??records.find(x=>x.date<=kstDay())??records[0]
 const videos=useFeed('videos').value.items.filter(v=>v.date===event?.date&&(!person||v.members.includes(person))&&['fancam','stage','fan'].includes(v.kind))
 return <>
 <div className="osActions"><input type="search" value={q} onChange={e=>set(e.target.value)} placeholder={L('공연명 도시 날짜','Concert, city, date','公演・都市・日付')}/><MemberSelect id={person} onChange={filter} all/></div>
 {event?<><div className="osDuo"><div className="osList">{records.map(e=><button className="osLine" key={e.id} aria-pressed={event.id===e.id} onClick={()=>choose(e.id)}>{e.date} {recordText(e.title)}</button>)}</div>
 <article className="osPanel"><div className="osTiny">{event.date} {L('공연 기록','Concert','公演記録')}</div><ActivityLine item={event}/>
 <div className="osActions"><a className="osBtn" href={href('archive','schedule',{date:event.date})}>{L('일정 보기','Calendar','カレンダー')}</a>
 <CopyLink url={new URL('live/'+encodeURIComponent(event.id)+'/',document.baseURI).href}/></div>
 <p>{L('같은 날짜의 무대 직캠 후보예요 실제 공연과 다를 수 있어요','Same-day stage and fan video candidates Event match unverified','同日のステージ・ファン動画候補。公演との一致は未確認です')}</p></article></div>
 <PlayerGrid key={event.id} rows={videos}/>{!videos.length&&<p>{empty()}</p>}</>:<p>{empty()}</p>}</>
}

