import {useMeter} from '../issues/meter18'
import {useEffect,useRef,useState} from 'react'
const host='https://www.youtube-nocookie.com'
const storage='wav.os.9.life.resume14'
export function lastMoment(){
 try{
  const r=JSON.parse(localStorage.getItem(storage)||'null')
  if(r&&/^[\w-]{11}$/.test(r.id)&&Number.isSafeInteger(r.sec)&&r.sec>=0&&r.sec<86400)return r as {id:string,sec:number}
 }catch{/* Local history is optional. */}
 return null
}
export function useMoment(id:string,active:boolean,start:number){
 const [watching,meter]=useState(false)
 useMeter('video',watching&&active)
 const frame=useRef<HTMLIFrameElement>(null)
 useEffect(()=>{
  meter(false);if(!active)return
  let sec=start,lastWrite=0,ended=false
  const save=()=>{
   try{
    if(ended){if(lastMoment()?.id===id)localStorage.removeItem(storage)}
    else localStorage.setItem(storage,JSON.stringify({id,sec}))
    lastWrite=Date.now()
   }catch{/* No upload fallback. */}
  }
  function receive(event:MessageEvent){
   if(event.origin!==host||!frame.current||event.source!==frame.current.contentWindow)return
   try{
    const msg=typeof event.data==='string'?JSON.parse(event.data):event.data
    if(msg?.event!=='infoDelivery')return
    const now=msg.info?.currentTime,state=msg.info?.playerState
    if(typeof state==='number')meter(state===1)
    if(state===0){ended=true;save();return}
    if(state===1)ended=false
    if(!Number.isFinite(now)||now<0||now>=86400||ended||(!now&&start>0&&state!==1))return
    sec=Math.floor(now)
    if(Date.now()-lastWrite>5000||state===2)save()
   }catch{/* Ignore unrelated player messages. */}
  }
  save()
  window.addEventListener('message',receive)
  window.addEventListener('pagehide',save)
  return ()=>{window.removeEventListener('message',receive);window.removeEventListener('pagehide',save);save();window.dispatchEvent(new Event('wav:resume'))}
 },[active,id,start])
 return {ref:frame,onLoad:()=>frame.current?.contentWindow?.postMessage(JSON.stringify({event:'listening',id:'record14'}),host)}
}
