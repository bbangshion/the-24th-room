import { useEffect, useState } from 'react'
import { asset } from '../../data/DataSyncService'
import type { MirroredMedia } from '../../data/archiveLive'
import type { LiveData, LiveQuery } from './readLiveArchive'

type Entry = { value:LiveData|null; retained:boolean; checked:number }
const empty: Entry = {value:null,retained:false,checked:0}
const entries = new Map<string,Entry>()
export function mirroredUrl(value: LiveData|null, id:string, slot:number, role:MirroredMedia['role']) {
  if (value?.kind!=='mirrors' || !value.mediaBase) return
  for (const {assets} of value.partitions) {
    const asset=assets.find(row=>row.postId===id && row.slot===slot && row.role===role && Date.parse(row.until)>Date.now())
    if (asset) return new URL(asset.key,value.mediaBase+'/').href
  }
}
function put(key:string, entry:Entry) {
  entries.delete(key)
  entries.set(key,entry)
  if (entries.size>8) {
    const oldest=entries.keys().next().value
    if (oldest) entries.delete(oldest)
  }
}

function run(query:LiveQuery, signal:AbortSignal) {
  const base=asset('./')
  let worker: Worker | undefined
  try { worker=new Worker(new URL('./archiveLive.worker.ts',import.meta.url),{type:'module'}) }
  catch { return import('./readLiveArchive').then(module=>module.readLiveArchive(new URL(base),query,signal)) }
  return new Promise<LiveData>((resolve,reject)=>{
    const stop=()=>finish(null)
    function finish(value:LiveData|null) {
      signal.removeEventListener('abort',stop)
      worker?.terminate()
      if (value) resolve(value)
      else reject(new Error('Archive feed not available'))
    }
    signal.addEventListener('abort',stop,{once:true})
    if (signal.aborted) { stop();return }
    worker!.onmessage=(event:MessageEvent<{value:LiveData|null}>)=>finish(event.data.value)
    worker!.onerror=stop
    worker!.postMessage({base,query})
  })
}

export function useLiveArchive(kind: 'home'|'objekt'|'mirrors', partitionKey = '') {
  const key=kind+(kind==='mirrors'?':'+partitionKey:'')
  const [result,setResult]=useState<{key:string;state:Entry}>(()=>({key,state:entries.get(key)??empty}))
  useEffect(()=>{
    if (kind==='mirrors' && !partitionKey) return
    let pending:AbortController|undefined
    let mounted=true
    const query: LiveQuery=kind==='mirrors'?{kind,months:partitionKey.split(',')}:{kind}
    function refresh(force=false) {
      const cached=entries.get(key)
      if (document.hidden || navigator.onLine===false || pending || !force && cached && Date.now()-cached.checked<50_000) return
      const request=new AbortController()
      pending=request
      const timer=window.setTimeout(()=>request.abort(),9500)
      run(query,request.signal).then(value=>{
        const previous=entries.get(key)?.value
        if (value.kind!=='mirrors' && previous?.kind===value.kind) {
          value={...value,activity:value.observationError?previous.activity:value.activity,
            observations:value.observationError?previous.observations:value.observations,
            appleCharts:value.appleCharts??previous.appleCharts,pulseBase:value.offline?previous.pulseBase:value.pulseBase}
        }
        return {value,retained:value.kind!=='mirrors'&&value.offline===true,checked:Date.now()}
      }).catch(()=>({value:entries.get(key)?.value??null,retained:true,checked:Date.now()})).then(state=>{
        if (mounted&&pending===request) { put(key,state);setResult({key,state}) }
      }).finally(()=>{ clearTimeout(timer);if(pending===request)pending=undefined })
    }
    let interval=0
    function resume(e?:Event){
      window.clearInterval(interval)
      if(document.hidden||navigator.onLine===false||e?.type==='pagehide'){
        pending?.abort()
        pending=undefined
        return
      }
      refresh(e?.type==='online'||e?.type==='visibilitychange'||entries.get(key)?.retained===true)
      interval=window.setInterval(()=>refresh(),60_000)
    }
    resume()
    document.addEventListener('visibilitychange',resume)
    for(const type of ['online','offline','pageshow','pagehide']) window.addEventListener(type,resume)
    return ()=>{
      mounted=false
      pending?.abort()
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange',resume)
      for(const type of ['online','offline','pageshow','pagehide']) window.removeEventListener(type,resume)
    }
  },[key,kind,partitionKey])
  return result.key===key?result.state:entries.get(key)??empty
}
