import {useMemo,useState} from 'react'
import {validDay} from '../../app/dates'
import {fromChannel,visibleVideo,useKstMinute} from '../archive/activity186'
import {useFeed} from '../../data/DataSyncService'
import {useGravityFeed} from '../../data/CompetitionFeeds'
import {L,CopyLink,portrait} from '../os/common'
import {nameFor,recordText,activityTitle} from '../../i18n/records'
import {href} from '../../app/routes'
import {replayLink,side,type Pick17} from './session'
import {VideoThumbnail} from '../../components/VideoThumbnail'
import {LazyImage} from '../../components/ui'
import {members} from '../../data/catalog'
type Row={key:string;label:string;url:string;media?:Pick17}
export default function Day({params}:{params:URLSearchParams}){
 const stamp=useKstMinute(),today=stamp.slice(0,10),day=params.get('date')
 const date=validDay(day)?day:today
 const {value:a}=useFeed('archive'),{value:v}=useFeed('videos'),{value:h}=useFeed('latest'),g=useGravityFeed()
 const [tab,choose]=useState(params.get('view')==='official'?'official':'all'),[cap,more]=useState(18)
 const path=(d:string)=>href('home','day',{date:d})
 const dates=useMemo(()=>{
  const set=new Set<string>()
  for(const rows of [a.photos,a.objekts,h.events,v.items])for(const r of rows)if(r.date)set.add(r.date)
  for(const r of g.value?.items||[])set.add(r.start.slice(0,10))
  return [...set].filter(validDay).sort()
 },[a,v,h,g.value])
 const prev=dates.filter(x=>x<date).at(-1),next=dates.find(x=>x>date)
 const {photos,videos,cards,events,votes,ids}=useMemo(()=>{
  const photos=a.photos.filter(p=>p.date===date),videos=v.items.filter(p=>p.date===date),cards=a.objekts.filter(r=>r.date===date)
  const events=h.events.filter(r=>r.date===date),votes=(g.value?.items||[]).filter(r=>r.start.slice(0,10)<=date&&(r.end||r.start).slice(0,10)>=date)
  const tagged=[...photos,...videos,...cards,...events,...votes]
  const ids=new Set(tagged.flatMap(i=>i.members))
  return {photos,videos,cards,events,votes,ids}
 },[a,v,h,g.value,date])
 const channel=videos.filter(x=>fromChannel(x)&&visibleVideo(x,stamp))
 const roles:Record<string,string>={all:L('전체','All','すべて'),official:L('공식 영상','Official videos','公式動画'),event:L('일정','Schedule','予定'),video:L('영상','Videos','動画'),signal:'SIGNAL',photo:L('사진','Photos','写真'),objekt:'Objekt',vote:'Gravity'}
 const media=(key:string,r:Pick17):Row=>({key,media:r,label:recordText(r.title),url:key==='photo'?href('archive','search',{record:r.id,type:'photo'}):key==='objekt'?href('objekt','catalog',{edition:r.id}):href('media','all',{video:r.id})})
 const rows:Row[]=[
  ...events.map(r=>({key:'event',label:activityTitle(r)+(r.status==='cancelled'?'  '+L('취소','Cancelled','中止'):r.status==='postponed'?'  '+L('연기','Postponed','延期'):''),url:href('archive','schedule',{date,event:r.id})})),
  ...votes.map(r=>({key:'vote',label:r.title,url:href('archive','gravity',undefined,r.id)})),
  ...videos.map(r=>media(r.kind==='signal'?'signal':'video',r)),...photos.map(r=>media('photo',r)),...cards.map(r=>media('objekt',r))]
 const list=tab==='official'?channel.map(v=>media('video',v)):tab==='all'?rows:rows.filter(r=>r.key===tab)
 const link=new URL(path(date),location.href).href
 return <><div className="line17 calendar17">
 {prev&&<a href={path(prev)}>{L('이전','Previous','前へ')} {prev}</a>}
 <input className="input17" type="date" aria-label={L('기록 날짜','Archive date','日付')} value={date} onChange={e=>{if(validDay(e.target.value))location.hash=path(e.target.value)}}/>
 {next&&<a href={path(next)}>{L('다음','Next','次へ')} {next}</a>}
 <a href={path(today)}>{L('오늘','Today','今日')}</a><a href={href('archive','schedule',{date})}>{L('캘린더','Calendar','カレンダー')}</a>
 <a href={href('archive','era')}>ERA REPLAY</a><a href="#/home/os/time">{L('타임머신','Time machine','タイムマシン')}</a><CopyLink url={link}/>
 </div><div className="caps17">
 {members.filter(m=>ids.has(m.id)).map(m=><a href={href('members',m.id)} key={m.id} title={nameFor(m.id)}><img loading="lazy" alt={nameFor(m.id)} src={portrait(m.id)}/>{m.id}</a>)}
 </div>
 <div className="line17">{Object.entries(roles).map(([key,s])=><button className="btn17" key={key} aria-pressed={tab===key} onClick={()=>{choose(key);more(18)}}>{s}　{key==='all'?rows.length:key==='official'?channel.length:rows.filter(r=>r.key===key).length}</button>)}</div>
 <p>{L('이날 진행 중이던 Gravity도 함께 모았어요','Catalog dates and tags, including active Gravity periods','登録日とタグに基づき、Gravity は開催期間を含みます')}</p>
 <div className="days17">{list.slice(0,cap).map((r,i)=>{
 const m=r.media
 return <article key={r.url+i}><a href={r.url} onClick={e=>{if(m&&!e.ctrlKey&&!e.metaKey&&side(m))e.preventDefault()}}>
 {m&&(m.kind==='photo'||m.kind==='objekt'?<LazyImage src={m.image} backup={m.high} alt="" label={roles[r.key]}/>:<VideoThumbnail id={m.id} unavailable={m.unavailable}/>)}
 <div><small>{roles[r.key]}</small><strong>{r.label}</strong></div></a>
 {m&&'broadcast' in m&&m.broadcast&&!m.unavailable&&<a href={replayLink(m.id)}>STAGE REPLAY</a>}</article>})}</div>
 {!list.length&&<p>{L('이날은 아직 남겨 둔 기록이 없어요','No matching records for this day','この日の記録はありません')}</p>}
 {cap<list.length&&<button className="btn17" onClick={()=>more(cap+24)}>{L('더 보기','Show more','もっと見る')}　{cap}/{list.length}</button>}</>
}
