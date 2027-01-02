import { homeLabel } from './homeLabel'
import {useContinue206} from './useContinue206'
import type {Cue} from '../os/cues'
import '../records/records.css'
import {Faces} from '../../components/Cast'
import {useEffect,useMemo,useState} from 'react'
import {dayDistance,useToday} from '../../app/dates'
import {useKstMinute,upcoming186} from '../archive/activity186'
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
 function row(v:Video,title:string){return <button key={v.id} onClick={()=>show(v)}><small>{title}　{v.date}</small><strong>{homeLabel(recordText(v.title))}</strong><Faces members={v.members}/></button>}
 return <div className="lifeList">
 {picks.map(([title,v])=>row(v,title))}
 {!picks.length&&<p>{L('다음 추천을 준비하고 있어요','No picks yet','おすすめはまだありません')}</p>}
 {status==='live'&&<button aria-expanded={more} onClick={()=>setMore(!more)} disabled={!fresh.length}>{seen.size?L('지난 확인 이후 새 영상','New since last check','前回以降の新着')+'  '+fresh.length:L('다음에 들르면 새로 올라온 영상을 알려드릴게요','Check back for new videos','次回から新着を表示します')}</button>}
 {more&&fresh.slice(0,12).map(v=>row(v,L('새 영상','New','新着')))}
 {open&&<VideoModal video={open} onClose={()=>show(undefined)}/>}
 </div>
}
function ReturnShelf(){
 const {favorites,watched}=useWav()
 const {value,status}=useFeed('videos')
 const [previous]=useState(()=>read<string[]>('life.visit14',[]))
 const [playing,play]=useState<Video>()
 const resume=useContinue206()
 const [saved]=useState(()=>read<Cue[]>('scene.marks.1',[]))
 // Explicitly bookmarked moments remain available even before the player starts.
 // Only a position reported by the player may take over the main cover.
 const mark=Array.isArray(saved)?saved.find(c=>c&&typeof c.video==='string'&&Number.isSafeInteger(c.sec)&&c.sec>=0&&c.sec<86400):undefined
 const [all,expand]=useState(false)
 const [take,more]=useState(12)
 const today=useToday()
 useEffect(()=>{if(status==='live'&&value.items.length)write('life.visit14',value.items.map(v=>v.id))},[status,value])
 const known=useMemo(()=>new Set(Array.isArray(previous)?previous:[]),[previous])
 const fresh=useMemo(()=>known.size&&status==='live'?value.items.filter(v=>!known.has(v.id)&&!v.unavailable&&(!v.date||v.date<=today)&&v.members.some(m=>favorites.includes(m))&&!inHistory(v,watched)):[],[known,status,value,favorites,watched,today])
 const replay=resume?.video??(mark&&status==='live'?value.items.find(v=>v.id===mark.video&&!v.unavailable&&(!v.date||v.date<=today)):undefined)
 const offset=resume?.seconds??mark?.sec??0
 const airing=value.items.find(v=>v.broadcast&&v.date&&v.date<=today&&!v.unavailable)
 return <div className="return14">
 {replay&&<button className="recLine" onClick={()=>play(replay)}><Faces members={replay.members}/><span>{resume?L('이어서 보기','Resume','続きから'):L('내가 저장한 장면','Saved moment','保存したシーン')} {new Date(offset*1000).toISOString().slice(11,19)}</span><strong>{homeLabel(recordText(replay.title))}</strong></button>}
 {!!fresh.length&&<><button className="recLine" aria-expanded={all} onClick={()=>expand(!all)}><span>{L('지난 방문 이후 올라온 최애 영상','New for your favorites','前回からの推しの新着')} {fresh.length}</span>{all?'−':'＋'}</button>
 {all&&fresh.slice(0,take).map(v=><button className="recLine" key={v.id} onClick={()=>play(v)}><Faces members={v.members}/><strong>{homeLabel(recordText(v.title))}</strong></button>)}{all&&fresh.length>take&&<button className="recButton" onClick={()=>more(take+12)}>{L('영상 더 보기','Show more','もっと見る')} {take}/{fresh.length}</button>}</>}
 {!known.size&&!replay&&<a className="recLine" href={href('media','tv',{intro:'1'})}>{L('처음이라면 이 영상부터','Start watching here','初めての方はこちら')} <span>WAV TV</span></a>}
 {airing?.broadcast&&<a className="recLine" href={href('media','record',{event:'air-'+airing.date+'-'+airing.broadcast.show})}><span>{L('한 회차 모아보기','Explore a show','放送記録を見る')}</span><strong>{airing.date}　{homeLabel(recordText(airing.broadcast.song))}</strong></a>}
 {playing&&<VideoModal video={playing} autoPlay startAt={playing.id===replay?.id?offset:0} onClose={()=>play(undefined)}/>}
 </div>
}
export default function Life(){
 const stamp=useKstMinute(),today=stamp.slice(0,10),{favorites,owned}=useWav(),{value}=useFeed('latest')
 const [expanded,set]=useState(false)
 const member=turn(today).member
 const events=upcoming186(value.events,stamp)
 const event=events.find(e=>e.members?.length&&e.members.length<24&&e.members.some(m=>favorites.includes(m)))??events[0]
 const days=event?dayDistance(today,event.date):0
 return <section className="life30">
 <header><a href={link('desk',{member})}><img width="50" height="50" alt="" src={portrait(member)}/><span><small>{L('오늘의 멤버','Today’s member','今日のメンバー')}</small>{member} {homeLabel(nameFor(member))}</span></a>
 <a href={href('objekt','binder')}><span><small>MY OBJEKT　{Object.keys(owned).length}</small>{L('나의 바인더','My binder','マイバインダー')}</span></a></header>
 {event&&<a className="lifeNext" href={href('archive','schedule',{date:event.date,event:event.id})}><small>{days?'D−'+days:'TODAY'}　{event.date}</small>{homeLabel(activityTitle(event))}</a>}
 <ReturnShelf/>
 <button className="lifeOpen" aria-expanded={expanded} onClick={()=>set(!expanded)}>{expanded?L('추천 접기','Collapse','閉じる'):L('오늘 뭐 볼까?','What to watch today','今日は何を見る？')}</button>
 {expanded&&<><div className="lifeNames">{favorites.length?favorites.map(id=><a key={id} href={link('desk',{member:id})}>{homeLabel(nameFor(id))}</a>):<a href={href('my')}>{L('최애를 고르면 그 멤버가 나온 영상부터 보여드려요','Choose a bias for tailored picks','推しを登録して動画を探す')}</a>}</div><Picks today={today}/></>}
 </section>
}
