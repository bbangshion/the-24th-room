import {useEffect,useRef,useState} from 'react'
import {interpolation215} from './interpolation215'
import type {PlayerProps} from './MVCompanion'
import {cap} from './mvParts197'
import {duration201} from './sync201'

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
  props.player.current?.dispatchEvent(new Event('wav:mv-seek'))
  send('seekTo',[ms/1000,true])
  if(play)send('playVideo',[])
  return true
}

export function useMVClock({player,id,reviewed,desk}:PlayerProps,interpolate=true){
  const enabled=useRef(interpolate)
  useEffect(()=>{enabled.current=interpolate},[interpolate])
  const [pulse,set]=useState<{film:string;clock:Pulse199;visualNow?:number}>(()=>({film:id,clock:{time:null,hold:false}}))
  useEffect(()=>{
    let mounted=true,fresh=false
    let previous:Pulse199|undefined
    const bridge=interpolation215()
    const node=player.current
    let timer:number|undefined,painted:number|undefined,epoch=0
    let source:MessageEventSource|null=null
    const stop=()=>{
      window.clearTimeout(timer)
      timer=undefined
      source=null
      bridge.reset()
      if(mounted&&previous&&painted!==undefined)set({film:id,clock:previous})
      painted=undefined
    }
    const paint=()=>{
      if(!mounted||!previous||!enabled.current||document.hidden||source!==filmFrame({player,id})){stop();return}
      const visualNow=bridge.visual(performance.now())
      if(visualNow===undefined){stop();return}
      if(visualNow!==painted){
        painted=visualNow
        set({film:id,clock:previous,visualNow})
      }
      timer=window.setTimeout(paint,50)
    }
    // Registered edits do not wait on a fetch before processing the first packet.
    const known=reviewed?.sheet.duration??duration201(id)
    const length=known?Promise.resolve(known):
      filmLengths().then(all=>fullLength(all[id])?all[id]:0)
    let ready=length.then(ms=>partClock199(id,ms,!!known||!!desk))
    let recovery:number|undefined
    const recover=()=>{
      recovery=undefined
      if(!mounted||fresh)return
      if(document.hidden)return
      refresh()
      recovery=window.setTimeout(recover,1800)
    }
    const listen=(e:MessageEvent)=>{
      if(document.hidden||e.origin!==origin||!e.source||filmFrame({player,id})!==e.source)return
      try{
        const msg=typeof e.data==='string'?JSON.parse(e.data):e.data
        const rateChange=msg?.event==='onPlaybackRateChange'
        if(!rateChange&&!['initialDelivery','infoDelivery','onStateChange'].includes(msg?.event))return
        const version=epoch,at=performance.now()
        void ready.then(read=>{
          if(!mounted||document.hidden||version!==epoch||filmFrame({player,id})!==e.source)return
          const state=read(msg)
          if(previous?.hold&&!state.time)return
          const details=rateChange?{playbackRate:msg.info}:msg.info||{}
          const motion=bridge.report(state,details,at)
          fresh=!!state.time&&!state.hold
          // Re-request identity even when a midroll ends after the initial retries.
          if(state.hold&&recovery===undefined)recovery=window.setTimeout(recover,650)
          if(fresh&&recovery!==undefined){window.clearTimeout(recovery);recovery=undefined}
          if(motion!=='ignore'){
            window.clearTimeout(timer)
            timer=undefined
            if(enabled.current&&motion==='bridge'){
              source=e.source
              timer=window.setTimeout(paint,50)
            }
          }
          if(previous!==state||motion!=='ignore'&&painted!==undefined){
            previous=state
            painted=undefined
            set({film:id,clock:state})
          }
        })
      }catch{/* Other messages don't affect playback. */}
    }
    window.addEventListener('message',listen)
    node?.addEventListener('wav:mv-seek',stop)
    const refresh=()=>filmFrame({player,id})?.postMessage(JSON.stringify({event:'listening'}),origin)
    const retry=()=>{if(!fresh&&!document.hidden)refresh()}
    const visible=()=>{
      window.clearTimeout(recovery)
      recovery=undefined
      if(document.hidden){
        fresh=false
        epoch++
        stop()
        if(previous?.time?.ended)return
        // Do not let a post-background partial packet inherit an old ID.
        ready=length.then(ms=>partClock199(id,ms,true))
        if(previous?.time){
          previous={time:{...previous.time,playing:false},hold:true}
          set({film:id,clock:previous})
        }
        return
      }
      refresh()
      if(!fresh)recovery=window.setTimeout(recover,1800)
    }
    const timers=[450,1500,4000,9500,18000,35000,65000].map(t=>window.setTimeout(retry,t))
    document.addEventListener('visibilitychange',visible)
    return ()=>{
      mounted=false
      stop()
      node?.removeEventListener('wav:mv-seek',stop)
      window.clearTimeout(recovery)
      timers.forEach(t=>window.clearTimeout(t))
      document.removeEventListener('visibilitychange',visible)
      window.removeEventListener('message',listen)
    }
  },[player,id,desk,reviewed])
  return pulse.film===id?{...pulse.clock,visualNow:interpolate?pulse.visualNow:undefined}
    :{time:null,hold:false,visualNow:undefined}
}
