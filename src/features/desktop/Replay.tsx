import {shortcut,Expand} from './Viewing173'
import {useLocale} from '../../i18n/locale'
import {useEffect,useMemo,useRef,useState} from 'react'
import {useFeed} from '../../data/DataSyncService'
import {useWav} from '../../app/wavState'
import {VideoThumbnail} from '../../components/VideoThumbnail'
import type {Video} from '../../data/model'
import {nameFor, recordText} from '../../i18n/records'
import {L,normalize,storageWarning,useLocal} from '../os/common'
import {clock17,firstCams,number17,offset17,playAt,stages17,link17,type Cue17} from './model17'
import {showId} from '../records/shows'
const site='https://www.youtube-nocookie.com'
const label=(v:Video)=>v.broadcast?.cut==='stage'?L('본 무대','Stage','放送'):v.broadcast?.cut==='group'?L('단체캠','Full cam','全体'):v.members.length===1?v.members[0]+' '+nameFor(v.members[0]):recordText(v.title)
export default function Replay({params}:{params:URLSearchParams}){
 const {value,status}=useFeed('videos')
 const preferred=params.get('video')||''
 const [q,type]=useState('')
 const groups=useMemo(()=>stages17(value.items),[value])
 const group=groups.find(g=>g.items.some(v=>v.id===preferred))??groups[0]
 const locale=useLocale(), needle=normalize(q)
 const index=useMemo(()=>new Map<typeof groups[number],string>(),[groups,locale])
 const list=needle?groups.filter(g=>{
  if(!index.has(g))index.set(g,normalize(g.name+' '+g.items.map(v=>v.title+label(v)).join(' ')))
  return index.get(g)!.includes(needle)
 }):groups
 if(!group)return <p role="status">{status==='fallback'?L('무대를 불러오는 중','Loading stages','読み込み中'):L('등록된 무대가 없어요','No stages','公演はありません')}</p>
 return <div className="stage17">
 <aside><small>{L('방송별 무대','Performances','ステージ')}　 /　{list.length}</small>
 <input className="input17" type="search" value={q} onChange={e=>type(e.target.value)} aria-label={L('무대 찾기','Find a stage','ステージ検索')} placeholder={L('멤버, 방송, 곡','Member, show, song','メンバー、番組、曲')}/>
 <div>{list.map(g=><a key={g.name} aria-current={group===g?'true':undefined} href={'#/home/replay?video='+g.items[0].id}>
 <span>{g.items[0].date}　/　{g.items.length} CAM</span>
 <strong>{g.items[0].broadcast?.song}</strong>{g.items[0].broadcast?.show} {g.items[0].broadcast?.edition}</a>)}
 {!list.length&&<p>{L('해당 무대가 없어요','No matches','見つかりません')}</p>}</div></aside>
 <div>{preferred&&!group.items.some(v=>v.id===preferred)&&<p role="status">{L('선택한 영상을 찾을 수 없어 최근 무대를 열었어요','Video missing, showing a recent stage','選択した動画がないため最近のステージを表示しています')}</p>}
 <Wall key={group.name+params.toString()} rows={group.items} name={group.name} params={params}/></div>
 </div>
}
function Wall({rows,name,params}:{rows:Video[];name:string;params:URLSearchParams}){
 const wav=useWav(),preferred=params.get('video')||''
 const [ids,choose]=useState(()=>firstCams(rows,preferred,(params.get('cams')||'').split(','),wav.favorites))
 const [main,switchTo]=useState(ids.includes(preferred)?preferred:ids[0])
 const [offsets,tune,failed]=useLocal<Record<string,number>>('sync17',{})
 const [saved,save,err]=useLocal<Cue17[]>('moments17',[])
 const [at,move]=useState(number17(params.get('at'))),[on,launch]=useState(false)
 const [note,edit]=useState(''),[solo,one]=useState(false)
 const box=useRef<HTMLDivElement>(null), now=useRef(at), playing=useRef(false)
 // Keep the iframe URL steady across edits. Use the player API for later seeks.
 const starts=useRef(new Map<string,number>())
 const frames=()=>Array.from(box.current?.querySelectorAll('iframe')||[])
 const offset=(id:string)=>offset17(offsets[id])
 function send(id:string,func:string,args:number[]=[]){
  for(const el of frames())if(!id||el.dataset.cam===id)el.contentWindow?.postMessage(JSON.stringify({event:'command',func,args}),site)
 }
 function seek(n:number,run=false){
  const base=number17(n)
  move(base);now.current=base
  ids.forEach(id=>send(id,'seekTo',[playAt(base,offset(id)),1]))
  if(run){send('','mute');send(main,'unMute');send('','playVideo');playing.current=true}
  else if(!playing.current)send('','pauseVideo')
 }
 function focus(id:string){
  send('','mute')
  if(playing.current){send(id,'seekTo',[playAt(now.current,offset(id)),1]);send(id,'playVideo');send(id,'unMute')}
  switchTo(id)
 }
 useEffect(()=>{
  if(!on)return
  function receive(e:MessageEvent){
   if(e.origin!==site)return
   const id=frames().find(el=>el.contentWindow===e.source)?.dataset.cam
   if(!id)return
   try{
    const msg=typeof e.data==='string'?JSON.parse(e.data):e.data
    if(msg?.event==='onReady'){send(id,'mute');send(id,'seekTo',[playAt(now.current,offset(id)),1]);if(playing.current){send(id,'playVideo');if(id===main)send(main,'unMute')}else send(id,'pauseVideo')}
    if(id!==main||msg?.event!=='infoDelivery')return
    const n=msg.info?.currentTime,st=msg.info?.playerState
    if(st===1)playing.current=true
    if(st===0||st===2)playing.current=false
    if(Number.isFinite(n)&&n>=0&&(n>0||st===1)){
     now.current=playAt(n,-offset(main));move(Math.floor(now.current))
    }
   }catch{}
  }
  window.addEventListener('message',receive)
  return ()=>window.removeEventListener('message',receive)
 },[on,main,offsets,ids])
 function change(id:string){
  if(ids.length===1&&ids.includes(id))return
  if(!ids.includes(id)&&ids.length>=4)return
  const next=ids.includes(id)?ids.filter(i=>i!==id):[...ids,id]
  if(ids.includes(id))starts.current.delete(id)
  if(!next.includes(main))focus(next[0])
  choose(next)
 }
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(!shortcut(e)||e.shiftKey||document.querySelector('.side17[data-focus173]'))return
   const camera=ids[Number(e.key)-1]
   if(camera)focus(camera)
   else if(e.code==='KeyJ'||e.code==='KeyL')seek(now.current+(e.code==='KeyL'?5:-5))
   else if(e.code==='KeyK'){
    if(playing.current){playing.current=false;send('','pauseVideo')}
    else if(!on){playing.current=true;launch(true)}
    else seek(now.current,true)
   }else return
   e.preventDefault()
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 },[on,main,ids,offsets])
 const time=number17(Math.round(at))
 const marks=saved.filter(v=>v.name===name)
 function mark(){
  const v={key:Date.now().toString(),title:note.trim()||label(rows.find(v=>v.id===main)!)+'　'+clock17(time),main,ids,name,at:time}
  save([v,...saved].slice(0,160));edit('')
 }
 const info=rows[0]
 return <section className="wall17">
 <div className="line17"><a href={'#/home/day?date='+info.date}>{info.date}</a><span>{info.broadcast?.show}</span>
 <a href={'#/media/record?event='+encodeURIComponent(showId(info.date!,info.broadcast!.show))}>{L('회차 기록','Show page','番組の記録')} ↗</a></div>
 <h2>{info.broadcast?.song} {info.broadcast?.edition}</h2>
 <div className="cams17">{rows.map(v=><button className="btn17" key={v.id} title={v.title} onClick={()=>change(v.id)}
 disabled={ids.includes(v.id)?ids.length===1:ids.length>=4} aria-pressed={ids.includes(v.id)}>{label(v)}</button>)}</div>
 <div className="screen173" data-rows={!solo&&ids.length>2?2:1}>
 <div ref={box} className="players17" data-one={solo||ids.length===1}>
 {ids.map(id=>{
  const v=rows.find(v=>v.id===id)!
  if(on&&!starts.current.has(id))starts.current.set(id,Math.floor(playAt(now.current,offset(id))))
  return <article key={id} data-main={id===main}>
  {on?<iframe data-cam={id} title={recordText(v.title)} onLoad={e=>e.currentTarget.contentWindow?.postMessage(JSON.stringify({event:'listening',id}),site)}
   allowFullScreen allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" src={site+'/embed/'+id+'?enablejsapi=1&playsinline=1&mute=1&origin='+encodeURIComponent(location.origin)+'&start='+starts.current.get(id)}/>:
   <button className="still17" onClick={()=>{focus(id);launch(true)}}><VideoThumbnail id={id} large/><span>▶　{label(v)}</span></button>}
  <div className="sync17"><button aria-pressed={id===main} onClick={()=>focus(id)}>{id===main?'◉ ':'○ '}{label(v)}</button>
  <label>{L('보정','Offset','補正')} <input type="number" step="0.1" min="-120" max="120" defaultValue={offset(id)} onBlur={e=>{e.currentTarget.value=String(offset(id))}} onChange={e=>{
   if(!e.currentTarget.value)return
   const n=offset17(e.currentTarget.value);tune({...offsets,[id]:n});send(id,'seekTo',[playAt(now.current,n),1]);if(!playing.current)send(id,'pauseVideo')
  }}/> s</label>
  <a aria-label={recordText(v.title)+' YouTube'} href={'https://www.youtube.com/watch?v='+id+'&t='+Math.floor(playAt(at,offset(id)))} target="_blank" rel="noreferrer">↗</a></div></article>
 })}
 </div>
 <div className="line17">
 <button className="btn17 gold17" onClick={()=>on?seek(at,true):launch(true)}>{on?L('맞춰 재생','Sync and play','同期再生'):L('플레이어 열기','Load players','プレーヤーを開く')}　{ids.length}/4</button>
 {on&&<button className="btn17" onClick={()=>{playing.current=false;send('','pauseVideo')}}>{L('모두 정지','Pause all','一時停止')}</button>}
 <button className="btn17" onClick={()=>one(!solo)} aria-pressed={solo}>{solo?L('여러 화면','Grid','一覧'):L('한 화면','Solo','単画面')}</button>
 <button className="btn17" onClick={()=>seek(at-5)}>−5s</button><strong>{clock17(time)}</strong><button className="btn17" onClick={()=>seek(at+5)}>+5s</button>
 <Expand/>
 </div>
 {solo&&<div className="line17">{ids.map(id=><button key={id} className="btn17" aria-pressed={main===id} onClick={()=>focus(id)}>{label(rows.find(v=>v.id===id)!)}</button>)}</div>}
 </div>
 <p>{L('◉ 주 화면과 소리　각 영상의 시작 차이를 초 단위로 보정하세요　광고나 재생 제한이 있으면 재생 후 다시 맞춰 주세요','◉ Main camera and sound　Adjust each offset in seconds and resync after ads or playback restrictions','◉ メイン映像と音声　秒単位で補正し、広告などの後は再度同期してください')}</p>
 <form className="line17" onSubmit={e=>{e.preventDefault();mark()}}><input maxLength={72} className="input17" value={note} onChange={e=>edit(e.target.value)} placeholder={L('기억할 장면','Scene note','シーン名')}/><button className="btn17">{L('장면 저장','Save scene','シーン保存')}</button></form>
 {(failed||err)&&<p role="alert">{storageWarning()}</p>}
 {marks.map(m=><div className="row17" key={m.key}><a href={link17(m)}>{clock17(m.at)}　{m.title}　/　{m.ids.length} CAM</a>
 <button onClick={()=>save(saved.filter(s=>s.key!==m.key))}>{L('삭제','Delete','削除')}</button></div>)}
 </section>
}
