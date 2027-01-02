import {useEffect,useState} from 'react'
import {href} from '../../app/routes'
import {kstTimestamp,useToday,dateText} from '../../app/dates'
import {L,num,storageWarning} from '../os/common'
import {recordText,nameFor} from '../../i18n/records'
import {asset} from '../../data/DataSyncService'
import {memberIndex} from '../../data/catalog'
import type {MemberId} from '../../data/model'
import {albumPortrait,firstLook} from '../members/portraitSet205'
import {editionMap204} from '../media/editionMap204'
import {useMusic} from '../pulse15/feed'
import {useLiveArchive} from '../live/useLiveArchive'
import {liveMeasurement} from '../../data/archivePulse'
import {useArchivePulse,recheckPulse} from '../live/useArchivePulse'
import {useInbox212,receiveViews} from './useInbox212'
import {channels,token,type Letter,type Channel} from './inbox212'
import Postcard212 from './Postcard212'
import './brief212.css'

function target(r:Letter){
 switch(r.kind){
  case 'photo':return href('archive','search',{type:'photo',record:r.id})
  case 'video':return href('media','all',{video:r.id})
  case 'objekt':return href('objekt','catalog',{edition:r.id})
  case 'event':return href('archive','schedule',{date:r.date,event:r.id})
  case 'gravity':return href('archive','gravity',{},r.parent||r.id)
  case 'mv':return href('home','os',{mv:r.id},'pulse')
 }
}
function labels(){return {photo:L('사진','Photos','写真'),video:L('영상','Videos','動画'),objekt:'Objekt',event:L('일정','Calendar','予定'),gravity:'Gravity',mv:L('뮤비 조회수','MV views','MV再生数')}}
function content(r:Letter){
 if(r.kind==='mv'&&r.count!=null){
  const diff=r.prior==null?0:r.count-r.prior
  return [num(r.count)+L('회',' views','回'),diff?(diff>0?'+':'')+num(diff):'',kstTimestamp(new Date(r.at).toISOString())].filter(Boolean).join('　')
 }
 if(r.kind==='gravity'){
  const moved=r.ranks?.flatMap(([name,rank])=>{
   const prev=r.before?.find(([x])=>x===name)?.[1]
   const place=(n:number)=>L(n+'위','#'+n,n+'位')
   return prev&&prev!==rank?[recordText(name)+' '+place(prev)+L('에서 ',' to ','から')+place(rank)]:[]
  })??[]
  const first=(r.ranks||[]).filter(([,rank])=>rank===1).map(([name])=>recordText(name)).join(', ')
  const result=r.result?recordText(r.result):''
  return [result&&L('결과 ','Result ','結果 ')+result,moved.length?moved.slice(0,3).join(', '):
    first&&first!==result?L('공개 집계 1위 ','Published lead ','公開集計1位 ')+first:
    r.result?'':L('공개된 순위가 없어요','No public rankings','順位は未公開です')].filter(Boolean).join('　')
 }
 if(r.kind==='event'){
  const state=r.status==='cancelled'?L('취소','Cancelled','中止'):r.status==='postponed'?L('연기','Postponed','延期'):
    r.status==='announced'?L('공지','Announced','告知'):L('확정','Confirmed','確定')
  return [state,r.oldWhen&&L('변경 전 ','Previously ','変更前 ')+r.oldWhen,r.time].filter(Boolean).join('　')
 }
 return r.ids.length?r.ids.slice(0,5).map(id=>nameFor(id)).join('　')+(r.ids.length>5?'　+'+(r.ids.length-5):''):'tripleS'
}
const signed=(e:Letter)=>e.kind==='mv'?editionMap204[e.id]?.cover:undefined
function Picture({row:r}:{row:Letter}){
 const m=memberIndex.get(r.ids[0]),image=signed(r)
 if(image)return <img src={asset(image)} loading="lazy" alt=""/>
 if(m&&r.ids.length===1&&!['gravity','event'].includes(r.kind))return <img src={asset(albumPortrait(m,firstLook[m.index-1]))} loading="lazy" alt=""/>
 return <em aria-hidden="true">{r.kind==='event'?r.date.slice(-2):r.kind==='gravity'?'G':r.kind==='video'?'V':r.kind==='objekt'?'O':'S'}</em>
}
export default function Brief212({ids}:{ids:MemberId[]}){
 const {previousVisit,list,unread,box,mark,retained,retry,saved,status}=useInbox212()
 const {value}=useLiveArchive('home'),feed=value?.kind==='home'?value:null
 const fast=useArchivePulse(feed?.pulseBase)
 const {latest}=useMusic(liveMeasurement(fast?.videos,Date.now()),liveMeasurement(feed?.observations?.videos,Date.now()))
 useEffect(()=>receiveViews(latest),[latest])
 const today=useToday()
 const [mode,setMode]=useState<'new'|'latest'|'auto'>('auto')
 const [only,favorites]=useState(false)
 const [select,filter]=useState<Channel|'all'>('all')
 const [limit,more]=useState(12)
 const [confirm,ask]=useState(false)
 const news=mode==='new'||(mode==='auto'&&unread.length>0)
 const change=()=>{ask(false);more(12)}
 const categories=labels()
 const shown=(news?unread:list).filter(r=>!only||r.ids.some(id=>ids.includes(id)))
 const items=shown.filter(r=>select==='all'||r.kind===select)
 const pending=items.filter(r=>r.unread)
 const rows=news?items:items.slice().sort((a,b)=>{
  const ahead=(r:Letter)=>r.kind==='event'&&r.date>today
  if(ahead(a)!==ahead(b))return ahead(a)?1:-1
  return ahead(a)?a.date.localeCompare(b.date):b.date.localeCompare(a.date)||b.at-a.at
 })
 const act=(arr:Letter[])=>{mark(arr);ask(false);if(news)setMode('new')}
 return <section className="brief212">
  <Postcard212 ids={ids} count={unread.length} ready={status==='ok'||box.ready.includes('photo')}/>
  <div className="origin212">
   <span>{!saved?storageWarning():retained?L('일부 자료가 늦어져 마지막으로 확인한 기록을 함께 보여드려요','Some sources are delayed  Last saved records are included','一部の資料に前回の記録を使用しています'):
    previousVisit?L('지난 방문 ','Previous visit ','前回の訪問 ')+kstTimestamp(new Date(previousVisit).toISOString())+L('　읽지 않은 소식은 그대로 남겨 뒀어요','　Unread updates stay here','　未読のお知らせを残しています'):
    L('이 브라우저에서 처음 확인한 자료를 기준으로 새 소식을 모아요','Updates start from the first check in this browser','このブラウザで初回に確認した記録を基準にしています')}</span>
   <a href={href('my','health')}>{L('자료별 시각','Source times','確認時刻')}</a>
   <button type="button" disabled={status==='loading'} onClick={()=>{retry();recheckPulse(feed?.pulseBase)}}>{status==='loading'?L('확인 중','Checking','確認中'):L('새로고침','Refresh','更新')}</button>
  </div>
  <div className="edition212">
    <button type="button" aria-pressed={news} onClick={()=>{setMode('new');change()}}>{L('새 소식','Unread','新着')} <b>{num(unread.length)}</b></button>
    <button type="button" aria-pressed={!news} onClick={()=>{setMode('latest');change()}}>{L('최근 기록','Recent records','最近の記録')}</button>
    <label><input type="checkbox" checked={only} onChange={e=>{favorites(e.target.checked);change()}}/>{L('내 네 명만','My four only','4人だけ')}</label>
  </div>
  <div className="sections212" role="group" aria-label={L('소식 종류','Category','種類')}>
   {(['all',...channels] as const).map(key=><button key={key} type="button" aria-pressed={select===key} onClick={()=>{filter(key);change()}}>
    {key==='all'?L('전체','All','すべて'):categories[key]}{news&&<small>{key==='all'?shown.length:shown.filter(r=>r.kind===key).length}</small>}
   </button>)}
   {pending.length>0&&<button className="collect212" type="button" onClick={()=>confirm?act(pending):ask(true)}>{confirm?L(pending.length+'건 확인할까요?','Confirm '+pending.length+'? ',pending.length+'件を既読にしますか？'):L('이 목록 모두 읽음','Mark list read','リストを既読にする')}</button>}
   {confirm&&<button type="button" onClick={()=>ask(false)}>{L('취소','Cancel','キャンセル')}</button>}
  </div>
  {!items.length?<div className="silence212"><h3>{news?L('아직 읽지 않은 소식이 없어요','All caught up','未読のお知らせはありません'):L('조건에 맞는 기록이 없어요','No matching records','該当する記録はありません')}</h3>
    <button type="button" onClick={()=>{setMode('latest');favorites(false);filter('all');change()}}>{L('최근 기록 보기','Browse recent records','最近の記録を見る')}</button></div>:
   <ul className="news212">{rows.slice(0,limit).map(r=><li key={token(r)} data-new={!!r.unread}>
     <a href={target(r)} onClick={()=>{if(r.unread)act([r])}}>
      <span className="date212"><time dateTime={r.date}>{dateText(r.date)}</time><small>{categories[r.kind]}{r.change==='updated'?L(' 변경',' updated',' 更新'):''}</small></span>
      <div className="stamp212"><Picture row={r}/></div>
      <span className="title212"><strong>{recordText(r.title)}</strong><small>{content(r)}</small></span>
     </a>
     {r.unread&&<button type="button" onClick={()=>act([r])}>{L('읽음','Mark read','既読にする')}</button>}
   </li>)}</ul>}
  {rows.length>limit&&<button type="button" className="expandBrief212" onClick={()=>more(n=>n+12)}>{L('더 보기','Show more','もっと見る')}</button>}
 </section>
}
