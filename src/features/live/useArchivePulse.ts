import { useMemo, useSyncExternalStore } from 'react'
import { pulseLimit, pulsePath, type PulseSnapshot } from '../../data/archivePulse'
import { supabaseOrigin } from '../../data/archiveLive'
import { pulseJson } from '../../data/pulseSources'

import { accept2041, empty2041 as never203 } from './pulseGuard2041'
const idle = {health:()=>never203,subscribe:()=>()=>{}, get:()=>null, refresh:()=>{}}
const events = ['pagehide','pageshow','offline','online','focus']
const feeds = new Map<string,ReturnType<typeof createPulse>>()

// A visible page shares one connection across the home shelf, WAV OS and HAUS.
// The server collects once per minute. Read just after the minute rolls over.
function createPulse(origin:string) {
  const supabase=supabaseOrigin(origin)
  const url=new URL(supabase?'/functions/v1/archive-pulse':pulsePath,origin)
  const listeners=new Set<()=>void>()
  const offset=8000+Math.floor(Math.random()*2000)
  let health=never203
  let data:PulseSnapshot|null=null, task:AbortController|undefined
  let timer=0, last=0, errors=0
  const notify=()=>listeners.forEach(fn=>fn())
  function pause(){
    window.clearTimeout(timer)
    task?.abort()
    task=undefined
  }
  function schedule(){
    window.clearTimeout(timer)
    if(!listeners.size||document.hidden||navigator.onLine===false)return
    const now=Date.now()
    let wait=30000
    if(supabase){
      const pos=now%60000, issued=Date.parse(data?.videos?.at??'')
      const early=pos>=offset&&pos<22000&&issued<now-pos
      wait=early ? 23000-pos : pos<offset ? offset-pos : 60000+offset-pos
    }
    if(errors)wait=Math.min(60000,10000*2**(errors-1))
    timer=window.setTimeout(()=>void poll(),Math.max(1800,wait))
  }
  async function poll(){
    if(!listeners.size||task||document.hidden||navigator.onLine===false)return
    window.clearTimeout(timer)
    const ctrl=task=new AbortController()
    health={...health,checking:true,offline:false}
    notify()
    const guard=window.setTimeout(()=>ctrl.abort(),8500)
    try{
      const raw=await pulseJson(await fetch(url,{signal:ctrl.signal,cache:'no-store',redirect:'error',credentials:'omit'}),pulseLimit)
      if(task!==ctrl||ctrl.signal.aborted)return
      const now=Date.now()
      const {data:result,blocked}=accept2041(raw,data,now)
      health={at:now,success:now,failed:false,checking:false,offline:false,blocked}
      errors=0
      last=now
      if(JSON.stringify(result)!==JSON.stringify(data)){
        data=result
      }
      listeners.forEach(fn=>fn())
    }catch{if(task===ctrl){errors=Math.min(4,errors+1);health={...health,at:Date.now(),checking:false,failed:true};notify()}}
    finally{
      window.clearTimeout(guard)
      if(task===ctrl){task=undefined;schedule()}
    }
  }
  function wake(event:Event){
    const offline=navigator.onLine===false||event.type==='offline'
    if(document.hidden||offline||event.type==='pagehide'){
      pause()
      health={...health,checking:false,offline}
      notify()
    }
    else if(event.type==='focus'&&Date.now()-last<8000)schedule()
    else void poll()
  }
  function subscribe(fn:()=>void){
    listeners.add(fn)
    if(listeners.size===1){
      document.addEventListener('visibilitychange',wake)
      events.forEach(event=>window.addEventListener(event,wake))
      if(navigator.onLine===false){health={...health,checking:false,offline:true};notify()}
      else if(data&&Date.now()-last<5000&&!health.offline&&!health.failed)schedule()
      else void poll()
    }
    return ()=>{
      listeners.delete(fn)
      if(!listeners.size){
        pause()
        if(health.checking)health={...health,checking:false}
        document.removeEventListener('visibilitychange',wake)
        events.forEach(event=>window.removeEventListener(event,wake))
      }
    }
  }
  return {subscribe,health:()=>health,get:()=>data,refresh:()=>void poll(),active:()=>listeners.size>0}
}

function feed188(origin:string|undefined){
  if(!origin)return idle
  let current=feeds.get(origin)
  if(!current){
    for(const [name,feed] of feeds)if(feeds.size>=3&&!feed.active())feeds.delete(name)
    feeds.set(origin,current=createPulse(origin))
  }
  return current
}

export function useArchivePulse(origin:string|undefined) {
  const store=useMemo(()=>feed188(origin),[origin])
  return useSyncExternalStore(store.subscribe,store.get)
}
export const recheckPulse=(origin:string|undefined)=>feed188(origin).refresh()

export function usePulseHealth203(origin:string|undefined){
  const store=feed188(origin)
  return useSyncExternalStore(store.subscribe,store.health)
}
