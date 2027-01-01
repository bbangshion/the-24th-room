import { useEffect, useState } from 'react'
import { asset } from '../../data/DataSyncService'
import { parseInstagramHistory, parseInstagramMonth, validInstagramMonth } from '../../data/instagramSchema.mjs'

type Result<T> = {path:string;value:T|null}

export function useHistoryFile<T>(path:string|undefined, parse:(record:unknown)=>T|null, limit:number) {
  const [result,setResult]=useState<Result<T>>()
  useEffect(()=>{
    if (!path) return
    let pending:AbortController|undefined
    let active=true
    let checked=0
    let timeout:number|undefined
    function refresh(){
      if (!path || pending || document.hidden || Date.now()-checked<60_000) return
      const request=new AbortController()
      pending=request
      timeout=window.setTimeout(()=>request.abort(),12_000)
      fetch(asset(path),{signal:request.signal,cache:'no-cache'}).then(async response=>{
        if (!response.ok || Number(response.headers.get('content-length'))>limit) throw new Error('Instagram archive request')
        const value=parse(await response.json())
        if (!value || typeof value==='object' && 'month' in value && !path.endsWith('/'+value.month+'.json')) throw new Error('Instagram archive data')
        if (active) {checked=Date.now();setResult({path,value})}
      }).catch(()=>{
        if (active) setResult(last=>last?.path===path?last:{path,value:null})
      }).finally(()=>{clearTimeout(timeout);pending=undefined})
    }
    refresh()
    const period=window.setInterval(refresh,300_000)
    window.addEventListener('online',refresh)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      active=false
      pending?.abort()
      clearTimeout(timeout)
      clearInterval(period)
      document.removeEventListener('visibilitychange',refresh)
      window.removeEventListener('online',refresh)
    }
  },[limit,parse,path])
  return result?.path===path?result:undefined
}

export function useInstagramHistory(enabled:boolean, requested:string, latest=false, recentMonths?:ReadonlySet<string>) {
  const index=useHistoryFile(enabled?'data/instagram-history/index.json':undefined,parseInstagramHistory,64_000)
  const month=latest&&!requested?(index?.value?.months[0]?.month??''):requested
  const archived=enabled && validInstagramMonth(month) && (!recentMonths?.has(month)||!!index?.value?.months.some(m=>m.month===month))
  const period=useHistoryFile(archived?`data/instagram-history/${month}.json`:undefined,parseInstagramMonth,8_000_000)
  const snapshot=period?.value?.month===month?period.value:null
  return {index:index?.value,period:snapshot,loading:archived && !period,unavailable:!!period && !snapshot}
}

type HistoryIndex=NonNullable<ReturnType<typeof parseInstagramHistory>>
type Period=NonNullable<ReturnType<typeof parseInstagramMonth>>
type RangeState={key:string;periods:Map<string,Period>;failed:string[];loading:boolean}

// Only an explicit "all dates" selection may fetch multiple monthly files.
// Keep valid months on a partial failure. Reruns fetch only missing months.
export function useAllInstagram(index:HistoryIndex|null|undefined, enabled:boolean) {
  const [state,set]=useState<RangeState>()
  const [attempt,retry]=useState(0)
  const key=enabled && index ? JSON.stringify(index) : ''
  useEffect(()=>{
    if (!key) {set(undefined);return}
    const manifest:HistoryIndex=JSON.parse(key)
    const periods=state?.key===key?new Map(state.periods):new Map<string,Period>()
    const queue=manifest.months.filter(row=>!periods.has(row.month))
    const active=new Set<AbortController>()
    const failed:string[]=[]
    let cancelled=false
    const publish=(loading:boolean)=>set({key,periods:new Map(periods),failed:[...failed],loading})
    const run=async()=>{
      while (!cancelled && queue.length) {
        const entry=queue.shift()!
        const controller=new AbortController()
        active.add(controller)
        const timer=window.setTimeout(()=>controller.abort(),12_000)
        try {
          const response=await fetch(asset('data/instagram-history/'+entry.month+'.json'),{signal:controller.signal,cache:'no-cache'})
          if (!response.ok || Number(response.headers.get('content-length'))>8_000_000) throw new Error('Instagram month')
          const bytes=await response.arrayBuffer()
          if (cancelled) return
          if (bytes.byteLength>8_000_000) throw new Error('Instagram size')
          const month=parseInstagramMonth(JSON.parse(new TextDecoder().decode(bytes)))
          if (!month || month.month!==entry.month || month.items.length!==entry.count) throw new Error('Instagram manifest')
          periods.set(entry.month,month)
          if (periods.size===1 || periods.size%8===0) publish(true)
        } catch {if (!cancelled) failed.push(entry.month)}
        finally {window.clearTimeout(timer);active.delete(controller)}
      }
    }
    publish(true)
    void Promise.all([run(),run(),run()]).then(()=>{if (!cancelled) publish(false)})
    return ()=>{cancelled=true;for (const controller of active) controller.abort()}
    // State is the previous snapshot to resume, never a trigger for new requests.
  },[key,attempt])
  const current=key && state?.key===key?state:undefined
  return {periods:current?.periods,failed:current?.failed??[],loading:enabled&&(!current||current.loading),retry:()=>retry(n=>n+1)}
}
