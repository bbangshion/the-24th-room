import {useEffect,useMemo,useRef,useState} from 'react'
import {useFeed} from '../../data/DataSyncService'
import {members} from '../../data/catalog'
import {kstDay} from '../../app/dates'
import {isOfficialMusicVideo} from '../../data/pulseSources'
import {memberName,recordText} from '../../i18n/records'
import {read,write,L} from '../os/common'
import './style.css'
export type History=Record<string,Record<string,{sec:number;plays:number}>>
const host='https://www.youtube-nocookie.com'
export default function TV(){
 const feed=useFeed('videos')
 const [ch,tune]=useState(0),[index,jump]=useState(0),[on,start]=useState(false)
 const [warning,warn]=useState(false)
 const frame=useRef<HTMLIFrameElement>(null)
 const channels=useMemo(()=>{
  const v=feed.value.items.filter(x=>!x.unavailable&&/^[\w-]{11}$/.test(x.id))
  const official=v.filter(x=>x.official),signals=v.filter(x=>x.kind==='signal')
  return [signals,official.filter(x=>isOfficialMusicVideo(x.title)),v.filter(x=>x.kind==='stage'||x.broadcast?.cut==='stage'),official.filter(x=>x.kind==='official'&&!isOfficialMusicVideo(x.title)),v.filter(x=>x.kind==='fancam'),v.filter(x=>/badge\s*war|배지\s*전쟁/i.test(x.title)),[...official].reverse().filter(x=>x.kind==='signal'||isOfficialMusicVideo(x.title)),[...signals].reverse(),...members.map(m=>v.filter(x=>x.members.includes(m.id)))]
 },[feed.value])
 const names=['SIGNAL','MV','STAGE',L('공식 콘텐츠','Official','公式'),L('직캠','Fancam','チッケム'),'BADGE WAR',L('입덕 첫걸음','First steps','入門'),L('그때 그 SIGNAL','Rewind','思い出'),...members.map(m=>memberName(m))]
 const list=channels[ch],pos=index%Math.max(1,list.length),video=list[pos]
 useEffect(()=>{
  if(!on||!video)return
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
    const state=data.event==='onStateChange'?data.info:data.info?.playerState
    if(data.event==='onError'){flush();playing=false;warn(true);return}
    if(typeof state!=='number')return
    lastBeat=performance.now()
    if(state===1){playing=true;if(!last&&!document.hidden)last=lastBeat}
    else{flush();playing=false}
    if(state===0&&!finished){finished=true;jump(i=>i+1)}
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
 },[video,on,ch,index])
 return <section className="panel70 tv70">
 <small>WAV TV　/　32 CHANNELS</small>
 <div className="line70"><select aria-label="WAV TV" value={ch} onChange={e=>{tune(+e.target.value);jump(0);warn(false)}}>{names.map((s,i)=><option key={i} value={i}>CH {String(i+1).padStart(2,'0')}　{s} ({channels[i].length})</option>)}</select>
 <button disabled={!video} onClick={()=>start(!on)}>{on?L('방송 닫기','Stop','停止'):L('채널 재생','Play','再生')}</button></div>
 {video?<>{on?<iframe ref={frame} key={ch+'-'+index+video.id} title={video.title} allowFullScreen allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" onLoad={()=>{
 const w=frame.current?.contentWindow
 for(const msg of [{event:'listening',id:'wavtv'},...['onStateChange','onError'].map(x=>({event:'command',func:'addEventListener',args:[x]}))])w?.postMessage(JSON.stringify(msg),host)
 }} src={host+'/embed/'+video.id+'?enablejsapi=1&autoplay=1&playsinline=1&origin='+encodeURIComponent(location.origin)}/>:<div className="screen70"><small>CH {String(ch+1).padStart(2,'0')}</small><h2>{names[ch]}</h2></div>}
 <h3>{recordText(video.title)}</h3>
 <div className="line70"><button onClick={()=>{jump((pos+list.length-1)%list.length);warn(false)}}>{L('이전 영상','Previous','前へ')}</button><button onClick={()=>{jump(index+1);warn(false)}}>{L('다음 영상','Next','次へ')}</button><a href={'https://www.youtube.com/watch?v='+video.id} target="_blank" rel="noreferrer">YouTube</a></div>
 {warning&&<p role="status">{L('재생 또는 기록 저장을 확인해 주세요.','Check playback or storage.','再生や保存を確認してください。')}</p>}
 <small>{L('다음 편성','Up next','次の番組')}</small>
 {list.slice(0,Math.min(8,list.length-1)).map((_,i)=>{const n=(pos+i+1)%list.length;return <button className="track70" key={n} onClick={()=>{jump(n);start(true);warn(false)}}><small>{String(i+1).padStart(2,'0')}</small>{recordText(list[n].title)}</button>})}
 </>:<p>{L('이 채널에 등록된 영상이 없어요.','No clips available.','動画がありません。')}</p>}
 </section>
}
