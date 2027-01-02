import { StepLabel205 } from '../StepLabel205'
import { wording } from '../../i18n/wording.js'
import {Cast,Faces} from '../../components/Cast'
import {Studio} from './Studio'
import {Reels} from './Reels'
import {units,formats,params,parseStation,queue,type Station} from './station'
import {useWav} from '../../app/wavState'
import {secretBase} from '../../data/secretBase'
import {useLocal} from '../os/common'
import './station.css'
import {useEffect,useMemo,useRef,useState} from 'react'
import {useFeed} from '../../data/DataSyncService'
import {members} from '../../data/catalog'
import {kstDay} from '../../app/dates'
import {MVCompanion} from '../media/MVCompanion'
import {archiveMVIds} from '../../data/pulseSources'
import {memberName,recordText} from '../../i18n/records'
import {read,write,L} from '../os/common'
import './style.css'
export type History=Record<string,Record<string,{sec:number;plays:number}>>
const host='https://www.youtube-nocookie.com'
export default function TV({query=new URLSearchParams()}:{query?:URLSearchParams}){
 const feed=useFeed('videos')
 const [ch,tune]=useState(query.get('custom')==='1'?32:query.get('intro')==='1'?6:0),[index,jump]=useState(0),[on,start]=useState(false)
 const [warning,warn]=useState(false)
 const frame=useRef<HTMLIFrameElement>(null)
 const [station,setStation]=useState(()=>parseStation(query,kstDay()))
 const [name,rename]=useState('')
 const [presets,store,failed]=useLocal<{name:string;value:string}[]>('tv.stations.1',[])
 const [resume,remember]=useLocal<{id:string;sec:number;station:string}|null>('tv.resume.1',null)
 const [startAt,seek]=useState(0),[limit,more]=useState(12)
 const [repeat,loop]=useState(false)
 const wav=useWav()
 const [view,changeView]=useState(0)
 const [term,search]=useState(''),[reels,show]=useState(false)
 const [stored,saveList,listError]=useLocal<string[]>('tv.playlist.1',[])
 const library=useMemo(()=>{
  const map=new Map<string,(typeof feed.value.items)[number]>()
  for(const x of feed.value.items)for(const id of [x.id,...x.alternateIds||[]])map.set(id,x)
  return map
 },[feed.value])
 const playlist=useMemo(()=>[...new Set((Array.isArray(stored)?stored:[]).filter(id=>typeof id==='string'&&/^[\w-]{11}$/.test(id)).map(id=>library.get(id)?.id||id))],[stored,library])
 const personal=ch===32&&station.format==='Playlist'
 const custom=useMemo(()=>{
  const q=term.trim().toLowerCase()
  const pool=station.format==='Playlist'?playlist.flatMap(id=>{const x=library.get(id);return x?[x]:[]}):feed.value.items
  const filtered=queue(pool,station,wav).filter(x=>!q||(x.title+' '+(x.channel||'')).toLowerCase().includes(q))
  if(station.format!=='Playlist')return filtered
  const available=new Set(filtered.map(x=>x.id))
  return pool.filter(x=>available.has(x.id))
 },[feed.value,station,wav,term,playlist,library])
 const signature=new URLSearchParams(params(station)).toString()+(term?'&find='+encodeURIComponent(term):'')
 function edit(patch:Partial<Station>){
  start(false);jump(0);seek(0);warn(false);more(12)
  setStation(s=>({...s,...patch}))
 }
 const located=resume?custom.findIndex(x=>x.id===resume.id):-1
 const lastVideo=resume&&feed.value.items.find(x=>x.id===resume.id)
 const editor=<div className="radio7" tabIndex={-1} id="tune118">
 <div className="line70"><strong>MY WAV TV</strong><button onClick={()=>{search('');edit(parseStation(new URLSearchParams(),kstDay()))}}>{L('초기화','Reset','リセット')}</button></div>
 <div className="line70"><select aria-label="Format" value={station.format} onChange={e=>edit({format:e.target.value})}>{formats.map(x=><option key={x} value={x}>{x}</option>)}</select>
 <button onClick={()=>edit({ids:wav.favorites})} disabled={!wav.favorites.length}>{L('내 최애','Favorites','推し')}</button>
 <button onClick={()=>edit({ids:[]})}>{L('전원','All','全員')}</button></div>
 <div className="cast7">{members.map(m=><button key={m.id} aria-pressed={station.ids.includes(m.id)} onClick={()=>edit({ids:station.ids.includes(m.id)?station.ids.filter(x=>x!==m.id):[...station.ids,m.id]})}><small>{m.id}</small>{memberName(m)}</button>)}</div>
 <div className="line70">
 <label><input type="checkbox" checked={station.every} onChange={e=>edit({every:e.target.checked})}/>{L('선택 멤버 모두 포함','All selected members','全員を含む')}</label>
 <label><input type="checkbox" checked={station.unseen} onChange={e=>edit({unseen:e.target.checked})}/>{L('미시청만','Unwatched','未視聴')}</label>
 <label><input type="checkbox" checked={station.reverse} onChange={e=>edit({reverse:e.target.checked})}/>{L('오래된 순','Oldest first','古い順')}</label></div>
 <div className="line70">{(['from','to'] as const).map(k=><label key={k}>{k==='from'?L('시작일','From','開始'):L('종료일','To','終了')} <input aria-label={k} type="date" max={kstDay()} value={station[k]} onChange={e=>edit({[k]:e.target.value})}/></label>)}</div>
 {station.from&&station.to&&station.from>station.to&&<p role="alert">{L('날짜 순서를 확인해 주세요','Check date order','日付を確認してください')}</p>}
 <div className="line70"><input type="text" maxLength={28} placeholder={L('새 채널 이름','Channel name','チャンネル名')} value={name} onChange={e=>rename(e.target.value)}/>
 <button disabled={!name.trim()||!custom.length||presets.length>=12||presets.some(p=>p.name===name.trim())} onClick={()=>{store([...presets,{name:name.trim(),value:signature}]);rename('')}}>{L('채널 저장','Save','保存')} {presets.length}/12</button></div>
 {presets.map((p,i)=><div key={p.name} className="line70"><button aria-pressed={p.value===signature} onClick={()=>{const q=new URLSearchParams(p.value);search(q.get('find')||'');edit(parseStation(q,kstDay()))}}>{p.name}</button><button aria-label={p.name+' ×'} onClick={()=>store(presets.filter((_,j)=>i!==j))}>×</button></div>)}
 {failed&&<p role="alert">{L('저장 공간 확인','Check device storage','保存容量を確認')}</p>}
 {lastVideo&&resume&&<div className="line70"><small>{recordText(lastVideo.title)} {Math.floor(resume.sec/60)}:{String(resume.sec%60).padStart(2,'0')}</small>
 {signature!==resume.station?<button onClick={()=>{const q=new URLSearchParams(resume.station);search(q.get('find')||'');edit(parseStation(q,kstDay()))}}>{L('최근 채널 열기','Last station','前のチャンネル')}</button>:located>=0&&<button onClick={()=>{jump(located);seek(resume.sec);start(true)}}>{L('이어보기','Resume','続きから')}</button>}</div>}
 <div className="line70"><strong>{custom.length}　VIDEOS</strong><label><input type="checkbox" checked={repeat} onChange={e=>loop(e.target.checked)}/>{L('반복 재생','Repeat','リピート')}</label></div>
 </div>
 const presetsByFeed=useMemo(()=>{
  const v=feed.value.items.filter(x=>!x.unavailable&&/^[\w-]{11}$/.test(x.id))
  const official=v.filter(x=>x.official),signals=v.filter(x=>x.kind==='signal')
  return [signals,official.filter(x=>archiveMVIds.includes(x.id)),v.filter(x=>x.kind==='stage'||x.broadcast?.cut==='stage'),official.filter(x=>x.kind==='official'&&!archiveMVIds.includes(x.id)),v.filter(x=>x.kind==='fancam'),v.filter(x=>/badge\s*war|배지\s*전쟁/i.test(x.title)),[...official].reverse().filter(x=>x.kind==='signal'||archiveMVIds.includes(x.id)),[...signals].reverse(),...members.map(m=>v.filter(x=>x.members.includes(m.id))),v.filter(secretBase)]
 },[feed.value])
 const channels=useMemo(()=>[...presetsByFeed.slice(0,-1),custom,presetsByFeed[presetsByFeed.length-1]],[custom,presetsByFeed])
 const names=['SIGNAL','MV','STAGE',L('공식 콘텐츠','Official','公式'),L('직캠','Fancam','チッケム'),'BADGE WAR',L('입덕 첫걸음','First steps','入門'),L('그때 그 SIGNAL','Rewind','思い出'),...members.map(m=>memberName(m)),'MY WAV TV','SecretBase']
 function revise(next:string[]){
  if(personal){start(false);jump(0);seek(0);more(12)}
  saveList(next)
 }
 function move(i:number,d:number){
  const next=playlist.slice()
  next.splice(i+d,0,...next.splice(i,1))
  revise(next)
 }
 const list=channels[ch],pos=index%Math.max(1,list.length),video=list[pos]
 useEffect(()=>{
  if(!on||!video)return
  let checkpoint=-1
  let last=0,counted=false,finished=false,playing=false,lastBeat=0
  const send=(msg:unknown)=>frame.current?.contentWindow?.postMessage(JSON.stringify(msg),host)
  function flush(){
   if(!last)return
   const end=performance.now()
   const sec=Math.max(0,Math.min(6,(end-last)/1000));last=0
   const all=read<History>('tv.history',{}),day=kstDay()
   const log=all[day]??={},old=log[video.id]??{sec:0,plays:0}
   log[video.id]={sec:old.sec+sec,plays:old.plays+(counted?0:1)}
   all[day]=log;counted=true
   if(!write('tv.history',all))warn(true)
  }
  function receive(e:MessageEvent){
   if(e.origin!==host||e.source!==frame.current?.contentWindow)return
   try{
    const data=typeof e.data==='string'?JSON.parse(e.data):e.data
    const sec=data.info?.currentTime
    if(ch===32&&!finished&&Number.isFinite(sec)&&sec>=1&&sec<86400&&Math.floor(sec/5)!==checkpoint){
     checkpoint=Math.floor(sec/5)
     remember({id:video.id,sec:Math.floor(sec),station:signature})
    }
    const state=data.event==='onStateChange'?data.info:data.info?.playerState
    if(data.event==='onError'){flush();playing=false;warn(true);return}
    if(typeof state!=='number')return
    lastBeat=performance.now()
    if(state===1){playing=true;if(!last&&!document.hidden)last=lastBeat}
    else{flush();playing=false}
    if(state===0&&!finished){finished=true;seek(0)
     if(ch===32){
      const next=list[pos+1]||(repeat?list[0]:null)
      remember(next?{id:next.id,sec:0,station:signature}:null)
      if(!next){start(false);jump(0);return}
     }
     jump(i=>i+1)}
   }catch{/* ignore non-player messages */}
  }
  const visibility=()=>{flush();if(playing&&!document.hidden)last=performance.now()}
  window.addEventListener('message',receive);document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',flush)
  const timer=setInterval(()=>{
   if(!lastBeat)send({event:'listening',id:'wavtv'})
   if(playing&&!document.hidden){flush();if(performance.now()-lastBeat<10000)last=performance.now()}
  },4000)
  return ()=>{flush();clearInterval(timer);window.removeEventListener('message',receive);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',flush)}
 },[video,on,ch,index,repeat,signature,startAt,list.length])
 useEffect(()=>{
  if(ch===32&&pos>=limit)more(pos+12)
  const box=document.querySelector('.tv70 .queue118 button[aria-current=true]') as HTMLElement|null
  const parent=box?.closest<HTMLElement>('.queue118')
  if(box&&parent&&(box.offsetTop<parent.scrollTop||box.offsetTop+box.offsetHeight>parent.scrollTop+parent.clientHeight))parent.scrollTop=box.offsetTop
 },[pos,limit,ch,signature])
 return <section className="panel70 tv70">
 <small>WAV TV　/　{channels.length} CHANNELS</small>
 <nav className="tabs120">{["WAV TV",L("멀티뷰","Multiview","マルチビュー"),L("관제센터","Archive health","管理センター")].map((label,i)=><button key={i} aria-pressed={view===i} onClick={()=>{start(false);changeView(i)}}>{label}</button>)}</nav>
 {view?<Studio mode={view}/>:<>
 <div className="line70"><button onClick={()=>{tune(ch===32?0:32);jump(0);seek(0);start(false)}}>{ch===32?'CH 01 SIGNAL':'+ MY WAV TV'}</button>
 <button className="open119" aria-pressed={personal} onClick={()=>{show(false);tune(32);search('');edit({...parseStation(new URLSearchParams(),kstDay()),format:'Playlist'})}}>{L('내 재생목록','My playlist','再生リスト')} {playlist.length}</button>
 {video&&<button className="add119" disabled={playlist.includes(video.id)} onClick={()=>saveList([...playlist,video.id])}>{playlist.includes(video.id)?L('✓ 추가됨','✓ Added','✓ 追加済み'):L('＋ 현재 영상 추가','＋ Add current','＋ 現在の動画を追加')}</button>}</div>
 {listError&&<p role="alert">{L('이 기기에 저장하지 못했어요','Could not save on this device','保存できません')}</p>}
 {personal&&<details className="edit119"><summary>{L('순서 변경 삭제','Reorder Remove','並べ替え・削除')}</summary>
 {playlist.map((id,i)=><div key={id}><span>{i+1}. {library.get(id)?.title||id}</span>
 <button disabled={!i} aria-label={L('위로','Up','上へ')+' '+(i+1)} onClick={()=>move(i,-1)}><StepLabel205 action="up"/></button>
 <button disabled={i===playlist.length-1} aria-label={L('아래로','Down','下へ')+' '+(i+1)} onClick={()=>move(i,1)}><StepLabel205 action="down"/></button>
 <button aria-label={L('삭제','Remove','削除')+' '+(i+1)} onClick={()=>revise(playlist.filter(x=>x!==id))}>×</button></div>)}</details>}
 <nav className="genres118" aria-label="Video categories">
 {formats.slice(8,15).map((format,i)=><button key={format} aria-pressed={ch===32&&(station.format===format||format==="Units"&&Object.hasOwn(units,station.format))&&!reels} onClick={()=>{show(false);tune(32);edit({format})}}>{[L('음방 개인 직캠','Music & focus','音楽番組・個人'),L('공식 쇼츠','Shorts','ショート'),L('자체 예능 배지전쟁','Variety','バラエティ'),L('콘서트 행사','Live events','公演・イベント'),L('인터뷰 라디오 예능','Interviews','インタビュー'),L('유닛','Units','ユニット'),L('해외 활동','Overseas','海外')][i]}</button>)}
 <button aria-expanded={reels} onClick={()=>show(!reels)}>{L('공식 릴스','Reels','リール')}</button></nav>
 {reels&&<Reels pause={()=>start(false)}/>}
 {ch===32&&<div className="filters118">
 {(station.format==='Units'||Object.hasOwn(units,station.format))&&<div className="genres118 units118">{['Units',...Object.keys(units)].map(u=><button key={u} aria-pressed={station.format===u} onClick={()=>edit({format:u})}>{u==='Units'?L('유닛 전체','All units','全ユニット'):u}</button>)}</div>}
 <input type="search" aria-label="Video search" value={term} placeholder={L('영상 제목이나 채널 검색','Title or channel','タイトル・チャンネル')} onChange={e=>{search(e.target.value);edit({})}}/>
 <button type="button" onClick={()=>document.getElementById('tune118')?.focus()}>{L('멤버 상세 설정','Members & filters','メンバー・設定')}</button></div>}
 <div className="line70"><select aria-label="WAV TV" value={ch} onChange={e=>{start(false);seek(0);tune(+e.target.value);jump(0);warn(false)}}>{names.map((s,i)=><option key={i} value={i}>CH {String(i+1).padStart(2,'0')}　{s} ({channels[i].length})</option>)}</select>
 <button disabled={!video} onClick={()=>start(!on)}>{on?L('방송 닫기','Stop','停止'):L('채널 재생','Play','再生')}</button></div>
 {video?<div className="deck118"><div className="player118">{on?<iframe ref={frame} key={ch+'-'+index+video.id+':'+startAt} title={wording(video.title)} allowFullScreen allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" onLoad={()=>{
 const w=frame.current?.contentWindow
 for(const msg of [{event:'listening',id:'wavtv'},...['onStateChange','onError'].map(x=>({event:'command',func:'addEventListener',args:[x]}))])w?.postMessage(JSON.stringify(msg),host)
 }} src={host+'/embed/'+video.id+'?enablejsapi=1&autoplay=1&playsinline=1&start='+startAt+'&origin='+encodeURIComponent(location.origin)}/>:<div className="screen70"><small>CH {String(ch+1).padStart(2,'0')}</small><h2>{names[ch]}</h2></div>}
 {on&&<MVCompanion key={startAt} id={video.id} player={frame}/>}
 <h3>{recordText(video.title)}</h3><Cast key={video.id} video={video}/>
 <div className="line70"><button onClick={()=>{seek(0);jump((pos+list.length-1)%list.length);warn(false)}}>{L('이전 영상','Previous','前へ')}</button><button onClick={()=>{seek(0);jump(index+1);warn(false)}}>{L('다음 영상','Next','次へ')}</button><a href={'https://www.youtube.com/watch?v='+video.id} target="_blank" rel="noreferrer">YouTube</a></div>
 {warning&&<p role="status">{L('재생 또는 기록 저장을 확인해 주세요','Check playback or storage','再生や保存を確認してください')}</p>}
 </div><div className="queue118" key={ch+signature}>{ch===32?<><small>{pos+1} / {list.length}</small>
 {list.slice(0,limit).map((x,i)=><div className="row119" key={x.id}><button className="track70" aria-current={i===pos?'true':undefined} key={x.id} onClick={()=>{seek(0);jump(i);start(true);warn(false)}}><small>{i===pos?L('현재','Now','現在'):i+1} {x.date}</small><Faces members={x.members}/>{recordText(x.title)}</button>{!personal&&<button className="pick119" disabled={playlist.includes(x.id)} aria-label={L('재생목록에 추가','Add to playlist','リストに追加')+' '+x.title} onClick={()=>saveList([...playlist,x.id])}>{playlist.includes(x.id)?'✓':'＋'}</button>}</div>)}
 {limit<list.length&&<button onClick={()=>more(limit+24)}>{L('더 보기','More','もっと見る')}</button>}</>:<>
 <small>{L('다음 편성','Up next','次の番組')}</small>
 {list.slice(0,Math.min(8,list.length-1)).map((_,i)=>{const n=(pos+i+1)%list.length;return <button className="track70" key={n} onClick={()=>{seek(0);jump(n);start(true);warn(false)}}><small>{String(i+1).padStart(2,'0')}</small><Faces members={list[n].members}/>{recordText(list[n].title)}</button>})}
 </>}
 </div></div>:<p>{L('이 채널에 등록된 영상이 없어요','No clips available','動画がありません')}</p>}
 {ch===32&&editor}
 </>}
 </section>
}
