import {Faces} from '../../components/Cast'
import {useEffect,useState} from 'react'
import {useToday,dayDistance,upcomingOn} from '../../app/dates'
import {useWav} from '../../app/wavState'
import {href} from '../../app/routes'
import {useFeed} from '../../data/DataSyncService'
import type {Video} from '../../data/model'
import {VideoModal,inHistory} from '../../components/Cards'
import {L,link,portrait,read,write} from '../os/common'
import {nameFor,recordText,activityTitle} from '../../i18n/records'
import {turn} from './dailyPick'
import './life.css'

function Picks({today}:{today:string}){
 const {favorites,watched}=useWav()
 const {value,status}=useFeed('videos')
 const [open,show]=useState<Video>()
 const [previous]=useState(()=>read<string[]>('life.seen',[]))
 const [more,setMore]=useState(false)
 const list=value.items
 useEffect(()=>{
  if(status==='live'&&list.length)write('life.seen',list.map(v=>v.id))
 },[list,status])
 const unseen=list.filter(v=>!inHistory(v,watched))
 const liked=unseen.filter(v=>v.members.some(m=>favorites.includes(m)))
 const last=read<string>('life.last','')
 const signal=unseen.filter(v=>v.kind==='signal')
 const past=list.filter(v=>v.date&&v.date<today&&v.date.slice(5)===today.slice(5))
 const seen=new Set(Array.isArray(previous)?previous:[])
 const fresh=seen.size?unseen.filter(v=>!seen.has(v.id)):[]
 const picks:[string,Video][]=[]
 function add(label:string,items:Video[],daily=false){
   const choices=items.filter(v=>!picks.some(([,a])=>a.id===v.id))
   if(choices.length)picks.push([label,choices[daily?Math.floor(Date.parse(today)/86400000)%choices.length:0]])
 }
 add(L('오늘의 SIGNAL','Daily SIGNAL','今日のSIGNAL'),signal,true)
 add(L('최애의 새 영상','Bias picks','推しの動画'),liked)
 add(L('그해 오늘','On this day','過去の今日'),past,true)
 const replay=list.find(v=>v.id===last)
 if(replay&&!picks.some(([,v])=>v.id===last))picks.push([L('마지막으로 연 영상','Last opened','前回の動画'),replay])
 add(L('아직 안 본 영상','Unwatched','未視聴'),unseen)
 function row(v:Video,title:string){return <button key={v.id} onClick={()=>show(v)}><small>{title}　{v.date}</small><strong>{recordText(v.title)}</strong><Faces members={v.members}/></button>}
 return <div className="lifeList">
 {picks.map(([title,v])=>row(v,title))}
 {!picks.length&&<p>{L('새 추천을 기다려 주세요.','No picks yet.','おすすめはまだありません。')}</p>}
 {status==='live'&&<button aria-expanded={more} onClick={()=>setMore(!more)} disabled={!fresh.length}>{seen.size?L('지난 확인 이후 새 영상','New since last check','前回以降の新着')+'  '+fresh.length:L('다음에 다시 열면 새 영상을 알려드릴게요.','Check back for new videos.','次回から新着を表示します。')}</button>}
 {more&&fresh.slice(0,12).map(v=>row(v,L('새 영상','New','新着')))}
 {open&&<VideoModal video={open} onClose={()=>show(undefined)}/>}
 </div>
}
export default function Life(){
 const today=useToday(),{favorites,owned}=useWav(),{value}=useFeed('latest')
 const [expanded,set]=useState(false)
 const member=turn(today).member
 const events=upcomingOn(value.events,today)
 const event=events.find(e=>e.members?.length&&e.members.length<24&&e.members.some(m=>favorites.includes(m)))??events[0]
 const days=event?dayDistance(today,event.date):0
 return <section className="life30">
 <header><a href={link('desk',{member})}><img width="50" height="50" alt="" src={portrait(member)}/><span><small>{L('오늘의 멤버','Today’s member','今日のメンバー')}</small>{member} {nameFor(member)}</span></a>
 <a href={href('objekt','binder')}><span><small>MY OBJEKT　{Object.keys(owned).length}</small>{L('나의 바인더','My binder','マイバインダー')}</span></a></header>
 {event&&<a className="lifeNext" href={href('archive','schedule',{date:event.date,event:event.id})}><small>{days?'D−'+days:'TODAY'}　{event.date}</small>{activityTitle(event)}</a>}
 <button className="lifeOpen" aria-expanded={expanded} onClick={()=>set(!expanded)}>{expanded?L('추천 접기','Collapse','閉じる'):L('오늘 뭐 볼까?','What to watch today','今日は何を見る？')}</button>
 {expanded&&<><div className="lifeNames">{favorites.length?favorites.map(id=><a key={id} href={link('desk',{member:id})}>{nameFor(id)}</a>):<a href={href('my')}>{L('최애를 등록하면 관련 영상을 먼저 찾아드려요.','Choose a bias for tailored picks.','推しを登録して動画を探す')}</a>}</div><Picks today={today}/></>}
 </section>
}
