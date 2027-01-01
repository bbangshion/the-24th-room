import {useEffect,useState} from 'react'
import type {PlayerProps} from './MVCompanion'
import {cap} from './mvParts197'
const origin='https://www.youtube-nocookie.com'
type Clock={now:number;duration:number;ended:boolean}

export function useMVClock({player,id}:PlayerProps){
  const [time,set]=useState<Clock|null>(null)
  useEffect(()=>{
    let duration=0,active=false,ended=false
    const getFrame=()=>{
      const node=player.current
      return node instanceof HTMLIFrameElement?node:node?.querySelector('iframe')
    }
    const listen=(e:MessageEvent)=>{
      if(e.origin!==origin)return
      const iframe=getFrame()
      if(!iframe?.contentWindow||iframe.contentWindow!==e.source||!iframe.src.includes('/embed/'+id+'?'))return
      try{
        const msg=typeof e.data==='string'?JSON.parse(e.data):e.data
        if(!['initialDelivery','infoDelivery','onStateChange'].includes(msg?.event))return
        const info=msg.info
        const state=msg.event==='onStateChange'?info:info?.playerState
        if(info?.videoData?.video_id&&info.videoData.video_id!==id)return
        if(Number.isFinite(info?.duration)&&info.duration>=1&&info.duration*1000<cap)duration=Math.round(info.duration*1000)
        const sec=info?.currentTime
        if(state===1||state===2||(!active&&state===undefined&&Number.isFinite(sec)&&sec>0)){active=true;ended=false}
        if(state===0&&active){
          ended=true
          set(old=>old||duration?{now:duration||old!.now,duration,ended:true}:null)
          return
        }
        if(!active||ended)return
        if(!Number.isFinite(sec)||sec<0||sec*1000>=cap){
          if(duration)set(old=>old&&old.duration!==duration?{...old,duration}:old)
          return
        }
        const now=Math.min(Math.round(sec*1000),duration||cap-1)
        set(old=>old?.now===now&&old.duration===duration&&!old.ended?old:{now,duration,ended:false})
      }catch{/* Ignore unrelated messages. */}
    }
    window.addEventListener('message',listen)
    // The panel is lazy. Ask for a fresh snapshot if the initial one was missed.
    const refresh=window.setTimeout(()=>{
      if(!duration)getFrame()?.contentWindow?.postMessage(JSON.stringify({event:'listening'}),origin)
    },1100)
    return ()=>{window.clearTimeout(refresh);window.removeEventListener('message',listen)}
  },[player,id])
  return time
}
