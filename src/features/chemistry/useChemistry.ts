import { useEffect, useRef, useState } from 'react'
import { analyzeChemistry, buildChemistryIndex } from './model'
import type { ChemistryIndex, ChemistryInput, ChemistryResult, Pair } from './model'
import type { ChemistryMessage, ChemistryReply } from './protocol'

type Answer = { input: ChemistryInput; key: string; result?: ChemistryResult; failed?: boolean }

export function useChemistry(input: ChemistryInput, pair: Pair, today: string) {
  const [first,second] = pair
  const key = `${first}/${second}/${today}`
  const worker = useRef<Worker | null>(null)
  const fallback = useRef<ChemistryIndex | null>(null)
  const pending = useRef<{ id: number; key: string }>({ id:0,key:'' })
  const [answer,setAnswer] = useState<Answer>()

  useEffect(() => {
    let instance: Worker | undefined
    try {
      instance = new Worker(new URL('./chemistry.worker.ts', import.meta.url), { type:'module' })
      instance.onmessage = (event: MessageEvent<ChemistryReply>) => {
        const reply = event.data
        if (reply.id === pending.current.id) {
          setAnswer({ input,key:pending.current.key,...('result' in reply ? {result:reply.result}:{failed:true}) })
        }
      }
      instance.onerror = () => {
        const [left,right,date] = pending.current.key.split('/')
        instance?.terminate()
        worker.current=null
        try {
          fallback.current = buildChemistryIndex(input)
          if (left && right && left !== right) setAnswer({
            input,key:pending.current.key,result:analyzeChemistry(fallback.current,[left as Pair[0],right as Pair[1]],date),
          })
        } catch {
          setAnswer({ input,key:pending.current.key,failed:true })
        }
      }
      instance.postMessage({ type:'init',input } satisfies ChemistryMessage)
      worker.current=instance
    } catch {
      instance?.terminate()
      instance=undefined
      fallback.current=buildChemistryIndex(input)
    }
    return () => {
      instance?.terminate()
      worker.current=null
      fallback.current=null
    }
  }, [input])

  useEffect(() => {
    const id = pending.current.id + 1
    pending.current = { id,key }
    if (first === second) return
    const selection = [first,second] as const
    if (worker.current) {
      worker.current.postMessage({ type:'analyze',id,pair:selection,today } satisfies ChemistryMessage)
      return
    }
    const index=fallback.current
    if (index) {
      const timer=window.setTimeout(()=>{
        if (pending.current.id!==id) return
        try { setAnswer({ input,key,result:analyzeChemistry(index,selection,today) }) }
        catch { setAnswer({ input,key,failed:true }) }
      },0)
      return ()=>window.clearTimeout(timer)
    }
  }, [first,input,key,second,today])

  return answer?.key===key && answer.input===input ? answer : undefined
}
