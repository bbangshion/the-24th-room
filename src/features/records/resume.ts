import {useMeter} from '../issues/meter18'
import {useEffect,useRef,useState} from 'react'
const host='https://www.youtube-nocookie.com'
export const resumeKey='wav.os.9.life.resume14'
export function lastMoment(){
 try{
  const r=JSON.parse(localStorage.getItem(resumeKey)||'null')
  if(typeof r?.id==='string'&&/^[\w-]{11}$/.test(r.id)&&Number.isSafeInteger(r.sec)&&r.sec>0&&r.sec<86400)return r as {id:string,sec:number}
 }catch{/* Local history is optional. */}
 return null
}
export function useMoment(id:string,active:boolean,start:number,preview=false){
 const [watching,meter]=useState(false)
 useMeter('video',watching&&active)
 const frame=useRef<HTMLIFrameElement>(null)
 useEffect(()=>{
  meter(false);if(!active)return
  // Loading the player or requesting a seek is not a playback observation.
  let sec=0,lastWrite=0,ended=false,hold=false,state=-1
  let session:ReturnType<typeof import('../brief/journalPlay212').playSession212>,closed=false
  if(!preview)void import('../brief/journalPlay212').then(log=>{
   if(!closed)session=log.playSession212(id)
  }).catch(()=>{})
  const save=()=>{
   if(preview||(!sec&&!ended))return
   try{
    if(ended){if(lastMoment()?.id===id)localStorage.removeItem(resumeKey)}
    else localStorage.setItem(resumeKey,JSON.stringify({id,sec}))
    lastWrite=Date.now()
   }catch{/* No upload fallback. */}
  }
  function receive(event:MessageEvent){
   if(event.origin!==host||!frame.current||event.source!==frame.current.contentWindow)return
   try{
    const msg=typeof event.data==='string'?JSON.parse(event.data):event.data
    if(msg?.event!=='infoDelivery'||!msg.info)return
    const info=msg.info,data=info.videoData
    const urlId=info.videoUrl?.match(/(?:[?&]v=|\/embed\/)([\w-]{11})/)?.[1]
    const ids=[data?.video_id,data?.videoId,info.videoId,urlId].filter(Boolean)
    const flags=[info.adPlaying,info.isAd,info.isPlayingAd,data?.isAd,data?.isPlayingAd]
    if(flags.some(Boolean)||ids.some(x=>x!==id)){
     session?.sample(null);hold=true;state=-1;meter(false);return
    }
    if(hold&&!ids.includes(id)&&!flags.includes(false))return
    hold=false
    const now=info.currentTime
    if(typeof info.playerState==='number'){state=info.playerState;meter(state===1)}
    if(state!==1)session?.sample(null)
    else if(Number.isFinite(now))session?.sample(info.duration>0&&now>=info.duration?null:now)
    if(state===0){if(!ended){ended=true;sec=0;save()}return}
    if(state===1)ended=false
    if((state!==1&&state!==2)||!Number.isFinite(now)||now<1||now>=86400||ended)return
    if(Number.isFinite(info.duration)&&info.duration>0&&now>=info.duration){ended=true;sec=0;save();return}
    sec=Math.floor(now)
    if(Date.now()-lastWrite>5000||state===2)save()
   }catch{/* Ignore unrelated player messages. */}
  }
  window.addEventListener('message',receive)
  window.addEventListener('pagehide',save)
  return ()=>{closed=true;session?.close();window.removeEventListener('message',receive);window.removeEventListener('pagehide',save);save();window.dispatchEvent(new Event('wav:resume'))}
 },[active,id,start,preview])
 return {ref:frame,onLoad:()=>frame.current?.contentWindow?.postMessage(JSON.stringify({event:'listening',id:'record14'}),host)}
}
