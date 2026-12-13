import { useEffect, useState } from 'react'
import { asset } from '../../data/DataSyncService'
import { workerTask } from '../../app/workerTask'
import type { MarketQuery, Snapshot } from './rolling'

type Tick={key:string;value?:Snapshot;error:boolean}
const recent=new Map<string,Snapshot>()
export function useMarket(edition?:string) {
  const key=edition??''
  const [state,set]=useState<Tick>(()=>({key,value:recent.get(key),error:false}))
  useEffect(()=>{
    let stopped=false,active:AbortController|undefined
    async function poll(){
      if(stopped||active||document.hidden)return
      const controller=new AbortController()
      active=controller
      try{
        const result=await workerTask<{base:string;query:MarketQuery},{value:Snapshot|null}>(
          new Worker(new URL('../live/archiveLive.worker.ts',import.meta.url),{type:'module'}),
          {base:asset('./'),query:{kind:'market',edition}},controller.signal,9500)
        if(stopped||active!==controller)return
        const prior=recent.get(key)
        const value=result.value
        if(!value||prior&&value.through<prior.through)throw Error('Old reading')
        recent.delete(key)
        if(recent.size>=16)recent.delete(recent.keys().next().value!)
        recent.set(key,value)
        set({key,value,error:false})
      }catch{if(!stopped&&active===controller)set({key,value:recent.get(key),error:true})}
      finally{if(active===controller)active=undefined}
    }
    const wake=()=>{if(document.hidden){active?.abort();active=undefined}else void poll()}
    wake()
    const timer=window.setInterval(wake,60000)
    document.addEventListener('visibilitychange',wake)
    window.addEventListener('online',wake)
    return ()=>{stopped=true;active?.abort();clearInterval(timer);document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake)}
  },[key,edition])
  return state.key===key?state:{key,error:false}
}

