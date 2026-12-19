import { useEffect, useState } from 'react'
import {activeTranslations,useLanguageError,useLocale} from '../../i18n/locale'
import { asset } from '../../data/DataSyncService'
import type { SearchFilters, SearchReply, SearchRequest } from './rank'

let worker:Worker|undefined
let sequence=0
let idle:number|undefined
let clients=0
let sent:Record<string,string>|undefined
function open(){
  if(!worker){
    worker=new Worker(new URL('./search.worker.ts',import.meta.url),{type:'module'})
    sent=undefined
  }
  const copy=activeTranslations()
  if(copy!==sent){
    // Transfer the selected language once. The index survives locale changes.
    worker.postMessage({translations:copy})
    sent=copy
  }
  return worker
}
export function useSearch(input:string,semantic=true,filters?:SearchFilters){
  const [batch,setBatch]=useState<(SearchReply&{key:string})>()
  const locale=useLocale()
  const failed=useLanguageError()
  const key=JSON.stringify({query:input.trim(),semantic,filters,locale,failed})
  useEffect(()=>{
    clients++
    clearTimeout(idle)
    try{open()}catch{ /* React shows a localized failure when the first request fails. */ }
    return ()=>{
      if(--clients===0)idle=window.setTimeout(()=>{worker?.terminate();worker=undefined},90000)
    }
  },[])
  useEffect(()=>{
    const request:Omit<SearchRequest,'id'|'base'>=JSON.parse(key)
    if(!request.query&&!request.filters){
      // Warm only when the palette opens. Skip the result scan until the user types.
      try{open().postMessage({...request,id:++sequence,base:asset('./')} satisfies SearchRequest)}catch{ /* The next request retries. */ }
      return
    }
    const id=++sequence
    const fail=()=>setBatch({key,id,failed:true})
    let remove:(()=>void)|undefined
    const timer=window.setTimeout(()=>{
      try{
        const task=open()
        const reset=()=>{remove?.();if(worker===task){task.terminate();worker=undefined}fail()}
        const deadline=window.setTimeout(reset,14000)
        const receive=(event:MessageEvent<SearchReply>)=>{
          if(event.data.id!==id)return
          remove?.()
          setBatch({...event.data,key})
        }
        remove=()=>{
          clearTimeout(deadline)
          task.removeEventListener('message',receive)
          task.removeEventListener('error',reset)
          task.removeEventListener('messageerror',reset)
        }
        task.addEventListener('message',receive)
        task.addEventListener('error',reset)
        task.addEventListener('messageerror',reset)
        task.postMessage({...request,id,base:asset('./')} satisfies SearchRequest)
      }catch{remove?.();fail()}
    },request.query?32:0)
    return ()=>{clearTimeout(timer);remove?.()}
  },[key])
  return {response:batch?.key===key?batch:undefined,years:batch?.years??[],eras:batch?.eras??[]}
}

