import { useEffect, useState } from 'react'
import { asset } from '../../data/DataSyncService'
import { parseInstagramHistory, parseInstagramMonth, validInstagramMonth } from '../../data/instagramSchema.mjs'

type Result<T> = {path:string;value:T|null}

function useHistoryFile<T>(path:string|undefined, parse:(record:unknown)=>T|null, limit:number) {
  const [result,setResult]=useState<Result<T>>()
  useEffect(()=>{
    if (!path) return
    const controller=new AbortController()
    const timeout=window.setTimeout(()=>controller.abort(),10_000)
    let active=true
    fetch(asset(path),{signal:controller.signal,cache:'no-cache'}).then(async response=>{
      if (!response.ok || Number(response.headers.get('content-length'))>limit) throw new Error('Instagram archive request')
      const value=parse(await response.json())
      if (!value) throw new Error('Instagram archive data')
      if (active) setResult({path,value})
    }).catch(()=>{
      if (active) setResult({path,value:null})
    }).finally(()=>clearTimeout(timeout))
    return ()=>{
      active=false
      controller.abort()
      clearTimeout(timeout)
    }
  },[limit,parse,path])
  return result?.path===path?result:undefined
}

export function useInstagramHistory(enabled:boolean, month:string) {
  const index=useHistoryFile(enabled?'data/instagram-history/index.json':undefined,parseInstagramHistory,64_000)
  const period=useHistoryFile(enabled && validInstagramMonth(month)?`data/instagram-history/${month}.json`:undefined,parseInstagramMonth,8_000_000)
  const snapshot=period?.value?.month===month?period.value:null
  return {index:index?.value,period:snapshot,loading:enabled && validInstagramMonth(month) && !period,unavailable:!!period && !snapshot}
}
