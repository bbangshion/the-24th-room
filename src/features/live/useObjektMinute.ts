import { useEffect, useState } from 'react'
import { supabaseOrigin } from '../../data/archiveLive'
import { asset } from '../../data/DataSyncService'
import { pulseJson } from '../../data/pulseSources'
import { objektBucket } from '../../data/objektBucket'
import { editionKey, lookupCard, newerView, validMinuteView } from '../../data/objektMinute'
import type { MinuteView, IndexedCard, RecentCard } from '../../data/objektMinute'

type Reading={origin:string; value?:MinuteView; failed:boolean; received?:number; offline?:boolean}
// Keep just one public sample for navigation within this tab. Do not write card records to disk.
let lastGood:Reading|undefined
function initial(base?:string){
 const item=lastGood
 if(!item||item.origin!==base||!item.received||Date.now()-item.received>15*60_000)return
 return {...item,offline:navigator.onLine===false}
}
export function useObjektMinute(base:string|undefined,attempt=0) {
  const [current,setCurrent]=useState<Reading|undefined>(()=>initial(base))
  useEffect(()=>{
    if(!supabaseOrigin(base))return
    const origin=base
    const url=new URL('/functions/v1/objekt-sync?view=recent',origin)
    let pending:AbortController|undefined,stopped=false,timer=0,failures=0
    async function fetchView(){
      if(stopped||pending||document.hidden||navigator.onLine===false)return
      window.clearTimeout(timer)
      const request=new AbortController()
      pending=request
      const guard=window.setTimeout(()=>request.abort(),9000)
      try {
        const r=await fetch(url,{signal:request.signal,cache:'no-store',credentials:'omit',redirect:'error'})
        const data=await pulseJson(r,128000)
        if(!validMinuteView(data))throw Error('No complete Objekt reading')
        if(stopped||pending!==request||request.signal.aborted)return
        failures=0
        const prior=initial(origin)
        const value=newerView(prior?.value,data)
        if(value===data)lastGood={origin,value,failed:false,received:Date.now()}
        setCurrent(old=>{
          const strongest=newerView(old?.origin===origin?old.value:undefined,value)
          return {origin,value:strongest,failed:strongest!==data,received:strongest===data?lastGood?.received:old?.received}
        })
      }catch{
        if(!stopped&&pending===request)failures++
        if(!stopped&&pending===request)setCurrent(old=>({...(old?.origin===origin?old:initial(origin)),origin,failed:true}))
      }finally{
        window.clearTimeout(guard)
        if(!stopped&&pending===request){
          pending=undefined
          timer=window.setTimeout(fetchView,failures>1?60000:failures?30000:15000)
        }
      }
    }
    function wake(event?:Event){
      if(document.hidden||event?.type==='pagehide'||event?.type==='offline'||navigator.onLine===false){
        window.clearTimeout(timer);pending?.abort();pending=undefined
        if(navigator.onLine===false||event?.type==='offline')setCurrent(old=>({...old,origin,offline:true,failed:true,value:old?.origin===origin?old.value:undefined}))
      }
      else void fetchView()
    }
    wake()
    window.addEventListener('offline',wake)
    window.addEventListener('pagehide',wake)
    document.addEventListener('visibilitychange',wake)
    window.addEventListener('online',wake)
    window.addEventListener('pageshow',wake)
    return ()=>{
      stopped=true
      window.clearTimeout(timer)
      window.removeEventListener('offline',wake)
      window.removeEventListener('pagehide',wake)
      pending?.abort()
      document.removeEventListener('visibilitychange',wake)
      window.removeEventListener('online',wake)
      window.removeEventListener('pageshow',wake)
    }
  },[base,attempt])
  return current?.origin===base?current:undefined
}

// Bound the memory cache to recently used shards. Never download the full vault here.
const cache=new Map<string,{readAt:number;data:unknown}>()
async function load(path:string,signal:AbortSignal){
  const cached=cache.get(path)
  if(cached&&Date.now()-cached.readAt<900000)return cached.data
  try{
    const response=await fetch(asset(path),{signal,credentials:'omit',redirect:'error',cache:'no-cache'})
    const data=await pulseJson(response,180000)
    if(!data||typeof data!=='object'||Array.isArray(data)||!Object.keys(data).length||signal.aborted)throw Error('Empty shard')
    cache.delete(path)
    if(cache.size>=24)cache.delete(cache.keys().next().value!)
    cache.set(path,{readAt:Date.now(),data})
    return data
  }catch{return cached?.data}
}

export function useCardImages(rows:readonly RecentCard[]){
  const [matched,setMatched]=useState<Map<string,IndexedCard|undefined>>(()=>new Map())
  useEffect(()=>{
    if(!rows.length)return
    const controller=new AbortController()
    const work=[...new Set(rows.map(row=>objektBucket(editionKey(row.editionId))))]
    let active=true
    const next=new Map<string,IndexedCard|undefined>()
    const timer=window.setTimeout(()=>controller.abort(),7000)
    async function lane(){
      while(work.length&&!controller.signal.aborted){
        const path=work.shift()!
        const data=await load(path,controller.signal)
        for(const row of rows)if(objektBucket(editionKey(row.editionId))===path){
          const hit=lookupCard(data,row)
          if(hit)next.set(row.id+'|'+row.editionId,hit)
        }
      }
    }
    void Promise.all(Array.from({length:Math.min(4,work.length)},lane)).then(()=>{
      window.clearTimeout(timer)
      if(active)setMatched(previous=>{
        for(const row of rows){
          const key=row.id+'|'+row.editionId
          const before=previous.get(key)
          if(!next.has(key))next.set(key,before)
        }
        return next
      })
    })
    return ()=>{active=false;window.clearTimeout(timer);controller.abort()}
  },[rows])
  return matched
}
