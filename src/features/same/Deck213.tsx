import {useEffect,useRef,useState} from 'react'
import type {Video} from '../../data/model'
import {recordText} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {useMeter} from '../issues/meter18'
import {playSession212} from '../brief/journalPlay212'
import {deckClock213,validCue213} from './deckClock213'
import './deck213.css'

const host='https://www.youtube-nocookie.com'
type Props={video:Video;start:number;onTime:(seconds:number|null)=>void;onError:()=>void}
export default function Deck213({video,start,onTime,onError}:Props){
 const id=video.id,valid=/^[\w-]{11}$/.test(id)&&!video.unavailable&&validCue213(start)
 const frame=useRef<HTMLIFrameElement>(null)
 const events=useRef({onTime,onError})
 const [playing,meter]=useState(false),[blocked,setBlocked]=useState(false)
 useMeter('video',playing)
 // Keep the iframe and its event subscription stable as the parent paints its clock.
 useEffect(()=>{events.current={onTime,onError}},[onTime,onError])
 useEffect(()=>{
  const target=frame.current
  if(!valid||!target){events.current.onError();return}
  const el=target
  const clock=deckClock213(id,start)
  const session=playSession212(id)
  let retry:number|undefined,timeout:number|undefined
  let failed=false,responded=false,closed=false,registered=false
  const send=(msg:object)=>el.contentWindow?.postMessage(JSON.stringify(msg),host)
  const command=(func:string,args:unknown[])=>send({event:'command',func,args})
  function stop(){
   if(!closed)events.current.onTime(null)
   session?.sample(null)
   meter(false)
  }
  function failure(){
   if(closed||failed)return
   failed=true
   stop()
   clearTimeout(timeout)
   clearTimeout(retry)
   events.current.onError()
  }
  function listen(){
   clearTimeout(retry)
   retry=undefined
   if(closed||failed||document.hidden)return
   send({event:'listening',id:'same213'})
   retry=window.setTimeout(listen,2000)
  }
  function refresh(){
   clearTimeout(timeout)
   clearTimeout(retry)
   retry=undefined
   clock.reset()
   stop()
   if(document.hidden||failed)return
   listen()
   if(!responded)timeout=window.setTimeout(failure,25000)
  }
  function receive(e:MessageEvent){
   if(closed||failed||e.origin!==host||!e.source||e.source!==el.contentWindow)return
   let packet
   try{packet=typeof e.data==='string'?JSON.parse(e.data):e.data}catch{return}
   if(!packet||!['onReady','initialDelivery','infoDelivery','onAutoplayBlocked','onStateChange','onError'].includes(packet.event))return
   responded=true
   clearTimeout(timeout)
   if(packet.event==='onError'){failure();return}
   if(packet.event==='onReady'){
    if(registered)return
    registered=true
    for(const name of ['onError','onAutoplayBlocked','onStateChange'])command('addEventListener',[name])
    return
   }
   if(packet.event==='onAutoplayBlocked'){stop();setBlocked(true);return}
   if(document.hidden)return
   const step=clock.receive(packet)
   if(step.kind==='ignore')return
   if(step.kind==='invalid'){failure();return}
   if(step.kind==='sample'){
    clearTimeout(retry)
    retry=undefined
    if(step.playing)setBlocked(false)
    meter(step.playing)
    session?.sample(step.playing?step.seconds:null)
    events.current.onTime(step.seconds)
    return
   }
   if(packet.event==='onStateChange'&&packet.info===2){session?.sample(null);meter(false);return}
   stop()
   if(step.kind==='seek')command('seekTo',[step.seconds,true])
   if(retry===undefined)retry=window.setTimeout(listen,450)
  }
  el.addEventListener('load',listen)
  el.addEventListener('error',failure)
  window.addEventListener('message',receive)
  document.addEventListener('visibilitychange',refresh)
  refresh()
  return ()=>{
   closed=true
   clearTimeout(retry)
   clearTimeout(timeout)
   session?.close()
   el.removeEventListener('load',listen)
   el.removeEventListener('error',failure)
   window.removeEventListener('message',receive)
   document.removeEventListener('visibilitychange',refresh)
  }
 },[id,start,valid])
 if(!valid)return null
 const src=host+'/embed/'+id+'?autoplay=1&controls=1&playsinline=1&enablejsapi=1&origin='+encodeURIComponent(location.origin)+'&start='+Math.floor(start)
 return <>
  <iframe key={src} ref={frame} className="deck213" data-video={id} src={src} title={recordText(video.title)}
   allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>
  <span role="status" className="deck213Hint">{blocked&&L('영상에서 재생을 눌러 주세요','Press play in the video','動画の再生ボタンを押してください')}</span>
 </>
}
