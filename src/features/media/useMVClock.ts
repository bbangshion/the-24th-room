import {useEffect,useState} from 'react'
import type {PlayerProps} from './MVCompanion'
import {cap} from './mvParts197'

import {asset} from '../../data/DataSyncService'
import {partClock199,fullLength,type Pulse199} from './partClock199'
const origin='https://www.youtube-nocookie.com'

let cached:Promise<Record<string,unknown>>|undefined
function filmLengths(){
  if(!cached){
    const ctrl=new AbortController()
    const timer=window.setTimeout(()=>ctrl.abort(),1400)
    cached=fetch(asset('data/os/mvLengths199.json'),{signal:ctrl.signal,cache:'no-cache'})
      .then(r=>r.ok?r.json():{}).then(x=>x&&typeof x==='object'?x as Record<string,unknown>:{})
      .catch(()=>({})).finally(()=>window.clearTimeout(timer))
  }
  return cached
}

function filmFrame({player,id}:PlayerProps){
  const node=player.current
  const iframe=node instanceof HTMLIFrameElement?node:node?.querySelector('iframe')
  if(!iframe?.contentWindow||!iframe.src.startsWith(origin+'/embed/'+id+'?'))return
  return iframe.contentWindow
}

export function seekFilm(props:PlayerProps,ms:number,play=false){
  const frame=filmFrame(props)
  if(!frame||!Number.isSafeInteger(ms)||ms<0||ms>=cap)return false
  const send=(func:string,args:unknown[])=>frame.postMessage(JSON.stringify({event:'command',func,args}),origin)
  send('seekTo',[ms/1000,true])
  if(play)send('playVideo',[])
  return true
}

export function useMVClock({player,id,reviewed,desk}:PlayerProps){
  const [pulse,set]=useState<Pulse199>({time:null,hold:false})
  useEffect(()=>{
    let mounted=true,fresh=false
    const ready=filmLengths().then(all=>partClock199(id,reviewed?.sheet.duration??(fullLength(all[id])?all[id]:0),!!desk))
    const listen=(e:MessageEvent)=>{
      if(e.origin!==origin||!e.source||filmFrame({player,id})!==e.source)return
      try{
        const msg=typeof e.data==='string'?JSON.parse(e.data):e.data
        if(!['initialDelivery','infoDelivery','onStateChange'].includes(msg?.event))return
        void ready.then(read=>{
          if(!mounted)return
          const state=read(msg)
          fresh=!!state.time&&!state.hold
          set(state)
        })
      }catch{/* Other messages don't affect playback. */}
    }
    window.addEventListener('message',listen)
    const refresh=()=>filmFrame({player,id})?.postMessage(JSON.stringify({event:'listening'}),origin)
    const retry=()=>{if(!fresh&&!document.hidden)refresh()}
    const visible=()=>{if(!document.hidden)refresh()}
    const timers=[450,1500,4000,9500,18000,35000,65000].map(t=>window.setTimeout(retry,t))
    document.addEventListener('visibilitychange',visible)
    return ()=>{
      mounted=false
      timers.forEach(t=>window.clearTimeout(t))
      document.removeEventListener('visibilitychange',visible)
      window.removeEventListener('message',listen)
    }
  },[player,id,desk,reviewed])
  return pulse
}
