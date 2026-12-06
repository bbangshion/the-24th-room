import { useEffect, useRef, useState } from 'react'
import type { UnitRequest,UnitReply } from './dimension.worker'
import type { UnitInput } from './model'
import type { MemberId } from '../../data/model'

export function useUnitAnalysis(input:UnitInput,members:MemberId[],today:string){
  const worker=useRef<Worker|null>(null)
  const revision=useRef(0)
  const [answer,setAnswer]=useState<{ input:UnitInput;revision:number;reply:UnitReply }>()
  const [unavailable,setUnavailable]=useState<UnitInput>()
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    let local:Worker|undefined
    try{
      local=new Worker(new URL('./dimension.worker.ts',import.meta.url),{type:'module'})
      worker.current=local
      local.onmessage=(event:MessageEvent<UnitReply>)=>{
        if(event.data.id===revision.current)setAnswer({input,revision:event.data.id,reply:event.data})
      }
      local.onerror=local.onmessageerror=()=>{
        local?.terminate()
        worker.current=null
        setUnavailable(input)
      }
      local.postMessage({kind:'init',input} satisfies UnitRequest)
      setUnavailable(undefined)
    }catch{
      local?.terminate()
      worker.current=null
      setUnavailable(input)
    }
    return()=>{local?.terminate();worker.current=null}
  },[input,attempt])
  const requestKey=members.join('/')
  const [requested,setRequested]=useState('')
  useEffect(()=>{
    revision.current++
    setRequested(requestKey+'/'+today)
    if(members.length>=2)worker.current?.postMessage({kind:'analyze',id:revision.current,members,today} satisfies UnitRequest)
  },[input,members,requestKey,today,attempt])
  const reply=answer?.input===input && answer.revision===revision.current && requested===requestKey+'/'+today?answer.reply:undefined
  return {result:reply && 'result' in reply?reply.result:undefined,
    failed:unavailable===input || Boolean(reply && 'failed' in reply), retry:()=>setAttempt(value=>value+1)}
}
