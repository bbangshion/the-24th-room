import { useMemo, useSyncExternalStore } from 'react'
import { pulseLimit, pulsePath, validPulse, type PulseSnapshot } from '../../data/archivePulse'
import { supabaseOrigin } from '../../data/archiveLive'
import { mergeCharts, pulseJson } from '../../data/pulseSources'

const never203={at:0,success:0,failed:false}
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
    const guard=window.setTimeout(()=>ctrl.abort(),8500)
    try{
      const raw=await pulseJson(await fetch(url,{signal:ctrl.signal,cache:'no-store',redirect:'error',credentials:'omit'}),pulseLimit)
      if(task!==ctrl||ctrl.signal.aborted)return
      if(!validPulse(raw))throw Error('Invalid archive pulse')
      const now=Date.now()
      const incoming=raw.videos&&Date.parse(raw.videos.at)<=now+60000&&Date.parse(raw.videos.until)>now?raw.videos:null
      const videos=data?.videos&&(!incoming||data.videos.at>incoming.at)?data.videos:incoming
      const next=raw.objekt&&Date.parse(raw.objekt.through)<=now+60000?raw.objekt:null
      const objekt=data?.objekt&&(!next||next.chain===data.objekt.chain&&data.objekt.through>next.through)?data.objekt:next
      const charts=mergeCharts(data?.charts??null,(raw.charts?.charts??[]).filter(c=>Date.parse(c.checkedAt)<=now+300000))
      const result={schema:1 as const,videos,charts,objekt}
      health={at:now,success:now,failed:false}
      errors=0
      last=now
      if(JSON.stringify(result)!==JSON.stringify(data)){
        data=result
      }
      listeners.forEach(fn=>fn())
    }catch{if(task===ctrl){errors=Math.min(4,errors+1);health={at:Date.now(),success:health.success,failed:true};listeners.forEach(fn=>fn())}}
    finally{
      window.clearTimeout(guard)
      if(task===ctrl){task=undefined;schedule()}
    }
  }
  function wake(event:Event){
    if(document.hidden||navigator.onLine===false||event.type==='pagehide'||event.type==='offline')pause()
    else if(event.type==='focus'&&Date.now()-last<8000)schedule()
    else void poll()
  }
  function subscribe(fn:()=>void){
    listeners.add(fn)
    if(listeners.size===1){
      document.addEventListener('visibilitychange',wake)
      events.forEach(event=>window.addEventListener(event,wake))
      if(data&&Date.now()-last<5000)schedule()
      else void poll()
    }
    return ()=>{
      listeners.delete(fn)
      if(!listeners.size){
        pause()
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
