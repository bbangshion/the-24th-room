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

export function useInstagramHistory(enabled:boolean, month:string) {
  const index=useHistoryFile(enabled?'data/instagram-history/index.json':undefined,parseInstagramHistory,64_000)
  const period=useHistoryFile(enabled && validInstagramMonth(month)?`data/instagram-history/${month}.json`:undefined,parseInstagramMonth,8_000_000)
  const snapshot=period?.value?.month===month?period.value:null
  return {index:index?.value,period:snapshot,loading:enabled && validInstagramMonth(month) && !period,unavailable:!!period && !snapshot}
}
