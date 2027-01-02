import {useEffect, useSyncExternalStore} from 'react'

type Source = 'mv' | 'chart' | 'track'
type Readings = Partial<Record<Source, string>>

// Inputs are UTC feed stamps, never device refresh, request or receipt times.
export function latestStamp2204(now:number, ...times:(string|undefined)[]) {
  let best = -Infinity, stamp:string|undefined
  for (const value of times) {
    if (!value || !Number.isFinite(now)) continue
    const epoch = Date.parse(value)
    const utc = value.length===20 ? value.replace(/Z$/, '.000Z') : value
    if (epoch > best && epoch <= now && new Date(epoch).toISOString() === utc) {
      best = epoch
      stamp = value
    }
  }
  return stamp
}

export function selectStamp2204(now:number, archive:string|undefined, readings:Readings) {
  const {mv,chart,track}=readings
  const at=latestStamp2204(now,mv,chart,track,archive)
  if(!at)return undefined
  const source=at===mv?'mv':at===chart?'chart':at===track?'track':'archive'
  return {at,source} as const
}

// Only the readings in the mounted home overview contribute. No duplicate polling.
const listeners=new Set<()=>void>()
let readings: Readings={}
function set(source:Source, at?:string){
  if(readings[source]===at)return
  readings={...readings,[source]:at}
  listeners.forEach(fn=>fn())
}
export function useShownStamp2204(source:Source,at?:string){
  useEffect(()=>{
    if(!at)return
    set(source,at)
    return ()=>set(source)
  },[source,at])
}

const desktop=typeof window==='undefined'?null:window.matchMedia('(min-width:1024px)')
const snapshot=()=>desktop?.matches?readings:null
function subscribe(fn:()=>void){
  listeners.add(fn)
  desktop?.addEventListener('change',fn)
  return ()=>{
    listeners.delete(fn)
    desktop?.removeEventListener('change',fn)
  }
}
export function useUpdateClock2204(archive?:string){
  const active=useSyncExternalStore(subscribe,snapshot,()=>null)
  return active ? selectStamp2204(Date.now(),archive,active) : null
}
