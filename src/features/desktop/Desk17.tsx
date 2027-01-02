import { StepLabel205 } from '../StepLabel205'
import {useMemo,useState,useEffect} from 'react'
import {useFeed} from '../../data/DataSyncService'
import {useWav} from '../../app/wavState'
import {useEntry} from '../haus/entryState'
import {lastMoment} from '../records/resume'
import {L,useLocal,storageWarning,portrait} from '../os/common'
import {nameFor,recordText} from '../../i18n/records'
import {type SavedQuery} from './session'
import {clock17,link17,type Cue17} from './model17'
import {VideoThumbnail} from '../../components/VideoThumbnail'
const initial=['resume','members','fresh','haus','pins','collection','queries','scenes']
function Kept({slot,empty,url}:{slot:string;empty:string;url:string}){
 const [saved,save,err]=useLocal<SavedQuery[]>(slot,[])
 return <>{saved.length===0?<a href={url}>{empty}</a>:saved.map(r=><div className="row17" key={r.url}><a href={r.url.startsWith('#/')?r.url:'#/archive/search'}>{r.label}</a>
 <button onClick={()=>{
   const next=saved.filter(s=>s.url!==r.url)
   save(next)
   if(slot==='pins17')window.dispatchEvent(new CustomEvent('wav:unpin17',{detail:next}))
  }} aria-label={L('목록에서 삭제','Remove','削除')+' '+r.label}>×</button></div>)}{err&&<p>{storageWarning()}</p>}</>
}
export default function Desk(){
 const wav=useWav(),entry=useEntry()
 const {value:videos}=useFeed('videos')
 const {value:archive}=useFeed('archive')
 const [editing,edit]=useState(false)
 const [cfg,save,fail]=useLocal('widgets17',{order:initial,wide:['resume','pins']})
 const [cues]=useLocal<Cue17[]>('moments17',[])
 const [last,set]=useState(lastMoment)
 const [seen,clear,error]=useLocal<string[]>('read17',[])
 useEffect(()=>{const sync=()=>set(lastMoment());window.addEventListener('wav:resume',sync);return ()=>window.removeEventListener('wav:resume',sync)},[])
 const recent=useMemo(()=>videos.items.filter(v=>v.date&&!v.unavailable&&v.date<=entry.today).sort((a,b)=>b.date!.localeCompare(a.date!)),[videos,entry.today])
 const unviewed=useMemo(()=>{
  const known=new Set(seen)
  const first:typeof recent=[]
  for(const video of recent){
   if(!wav.watched[video.id]&&!known.has(video.id))first.push(video)
   if(first.length===5)break
  }
  return first
 },[recent,wav.watched,seen])
 const resume=videos.items.find(v=>v.id===last?.id&&!v.unavailable)
 const shortcut=(id:string)=>'#/media/all?video='+id
 const count=Object.keys(wav.owned).length,total=archive.objekts.length
 const labels:Record<string,string>={
  resume:L('이어보기','Resume','続きから'),members:L('최애의 기록','Favorites','推しの記録'),fresh:L('아직 안 본 영상','Unseen clips','未視聴'),
  collection:'Objekt',pins:L('고정한 자료','Pinned','固定した記録'),queries:L('저장한 검색','Saved searches','保存した検索'),scenes:L('저장한 장면','Scenes','保存したシーン'),haus:'THE 24TH HAUS'}
 const order=[...new Set([...cfg.order,...initial])].filter(k=>initial.includes(k))
 const [version,refresh]=useState(0)
 useEffect(()=>{const change=()=>refresh(n=>n+1);window.addEventListener('wav:pin17',change);return ()=>window.removeEventListener('wav:pin17',change)},[])
 function move(i:number,to:number){
  const next=order.slice();next.splice(to,0,...next.splice(i,1));save({...cfg,order:next})
 }
 const feature=resume||recent[0]
 return <>
 <div className="line17"><span>{entry.today}　 /　KST</span><button className="btn17" aria-pressed={editing} onClick={()=>edit(!editing)}>{editing?L('편집 완료','Done','完了'):L('위젯 편집','Edit widgets','編集')}</button>
 {editing&&<button className="btn17" onClick={()=>save({order:initial,wide:['resume','pins']})}>{L('기본 배치','Reset layout','初期配置')}</button>}
 {(fail||error)&&<span role="alert">{storageWarning()}</span>}</div>
 <div className="tiles17">{order.map((key,i)=><section key={key} data-slot={key} data-wide={cfg.wide.includes(key)}
 draggable={editing} onDragStart={e=>e.dataTransfer.setData('application/wav-widget',key)} onDragOver={e=>{if(editing)e.preventDefault()}}
 onDrop={e=>{const from=order.indexOf(e.dataTransfer.getData('application/wav-widget'));if(editing&&from>=0){e.preventDefault();move(from,i)}}}>
 <header><small>{String(i+1).padStart(2,'0')}</small><h2>{labels[key]}</h2>
 {editing&&<div><button aria-label={L('앞으로','Earlier','前へ')} disabled={!i} onClick={()=>move(i,i-1)}><StepLabel205 action="earlier"/></button><button aria-label={L('뒤로','Later','後へ')} disabled={i===order.length-1} onClick={()=>move(i,i+1)}><StepLabel205 action="later"/></button>
 <button aria-pressed={cfg.wide.includes(key)} onClick={()=>save({...cfg,wide:cfg.wide.includes(key)?cfg.wide.filter(s=>s!==key):[...cfg.wide,key]})}>{L('넓게','Wide','拡大')}</button></div>}</header>
 <div className="tileBody17">
 {key==='resume'&&(feature?<a className="continue17" href={shortcut(feature.id)+(resume?'&at='+last!.sec:'')}><VideoThumbnail id={feature.id} large/><span>{resume?clock17(last!.sec):L('최근 공개','Latest','最新')}　/　{feature.date}</span><b>{recordText(feature.title)}</b></a>:<a href="#/media">{L('영상 찾기','Browse videos','動画一覧')}</a>)}
 {key==='members'&&<>{!wav.favorites.length&&<p>{L('멤버 페이지에서 최애를 선택하면 최신 영상이 여기에 모여요','Choose favorites to see their latest videos','推しを選ぶと最新動画がここに並びます')}</p>}
 {wav.favorites.map(id=>{const v=recent.find(r=>r.members.includes(id));return <div className="row17" key={id}><a className="who17" href={'#/members/'+id}><img src={portrait(id)} alt=""/>{nameFor(id)}</a>{v&&<a href={shortcut(v.id)}>{recordText(v.title)}</a>}</div>})}<a href="#/members">{L('멤버 선택','Choose members','メンバー選択')}</a></>}
 {key==='fresh'&&<>{unviewed.map(v=><div className="row17" key={v.id}><a href={shortcut(v.id)}><small>{v.date}</small>　{recordText(v.title)}</a></div>)}
 {unviewed.length>0?<button className="btn17" onClick={()=>clear([...unviewed.map(v=>v.id),...seen].slice(0,1200))}>{L('이 목록 확인함','Dismiss this list','確認済み')}</button>:<p>{L('새 영상이 없어요','No new videos','新着なし')}</p>}</>}
 {key==='haus'&&<><a className="suite17" href="#/home/haus/lobby"><em>{entry.day?'Daylight':'After Hours'}</em>Signal {entry.progress}/3　 /　{L('택배','Mail','郵便')} {entry.deliveries}</a>
 <div className="line17"><a href="#/home/haus/mine">{L('내 방','My room','マイルーム')}</a><a href="#/home/haus/roof">{L('옥상','Rooftop','屋上')}</a><a href="#/home/haus/private">{L('개인 상영관','Screening room','上映室')}</a></div></>}
 {key==='collection'&&<><strong className="number17">{count.toLocaleString()} <small>/ {total.toLocaleString()}</small></strong>
 <progress value={count} max={Math.max(1,count,total)}/><div className="line17"><a href="#/objekt/owned">{L('내 소장','Owned','所持')}</a><a href="#/objekt/wish">{L('위시','Wish','ほしいもの')} {Object.keys(wav.wish).length}</a></div></>}
 {key==='queries'&&<Kept slot="queries17" url="#/archive/search" empty={L('검색 조건 저장하기','Save a search','検索を保存')}/>}
 {key==='pins'&&<Kept key={version} slot="pins17" url="#/archive/search" empty={L('분할 보기에서 자료 고정하기','Pin from split view','分割表示で固定')}/>}
 {key==='scenes'&&<>{cues.map(c=><div className="row17" key={c.key}><a href={link17(c)}><small>{c.name}</small><br/>{clock17(c.at)}　{c.title}</a></div>)}<a href="#/home/replay">STAGE REPLAY</a></>}
 </div></section>)}</div></>
}
