import { useEffect, useRef, useState } from 'react'
import { href } from '../../app/routes'
import { maxShareUrlLength } from './shareModel'
import type { SharedWav } from './shareModel'
import type { ShareRequest, ShareResponse } from './workerProtocol'

type View =
  | {status:'idle'|'loading'|'invalid'}
  | {status:'ready';state:SharedWav}
type Creation =
  | {status:'idle'|'working'|'error'|'file'}
  | {status:'ready';url:string}

function runShare(request: ShareRequest, signal: AbortSignal) {
  return new Promise<ShareResponse>((resolve,reject)=>{
    if (signal.aborted) { reject(new DOMException('Aborted','AbortError')); return }
    const worker = new Worker(new URL('./share.worker.ts',import.meta.url),{type:'module'})
    const timeout=window.setTimeout(()=>settle(()=>reject(new Error('Share calculation timed out'))),4500)
    function settle(finish:()=>void) {
      window.clearTimeout(timeout)
      signal.removeEventListener('abort',abort)
      worker.terminate()
      finish()
    }
    function abort() { settle(()=>reject(new DOMException('Aborted','AbortError'))) }
    signal.addEventListener('abort',abort,{once:true})
    worker.onmessage=(event:MessageEvent<ShareResponse>)=>settle(()=>resolve(event.data))
    worker.onerror=()=>settle(()=>reject(new Error('Share worker unavailable')))
    worker.onmessageerror=()=>settle(()=>reject(new Error('Share worker reply unavailable')))
    try { worker.postMessage(request) }
    catch (error) { settle(()=>reject(error)) }
  })
}

function shareUrl(token: string) {
  const url = new URL(window.location.pathname,window.location.origin)
  url.hash=href('my','shared',{share:token})
  return url.href
}

export function useShareableState(token?: string | null) {
  const [loaded,setLoaded]=useState<{token:string;view:View}>()
  const [creation,setCreation]=useState<Creation>({status:'idle'})
  const encode=useRef<AbortController|null>(null)

  useEffect(()=>()=>{
    encode.current?.abort()
    encode.current=null
  },[])
  useEffect(()=>{
    if (!token) return
    if (token.length>maxShareUrlLength) return
    const scope=new AbortController()
    void runShare({mode:'decode',token},scope.signal).then(reply=>{
      if (scope.signal.aborted) return
      setLoaded({token,view:'state' in reply?{status:'ready',state:reply.state}:{status:'invalid'}})
    }).catch(()=>{
      if (!scope.signal.aborted) setLoaded({token,view:{status:'invalid'}})
    })
    return ()=>scope.abort()
  },[token])

  async function create(state: SharedWav) {
    encode.current?.abort()
    const scope=new AbortController()
    encode.current=scope
    setCreation({status:'working'})
    try {
      const result=await runShare({mode:'encode',state},scope.signal)
      if (scope.signal.aborted) return
      if ('token' in result) {
        const url=shareUrl(result.token)
        setCreation(url.length<=maxShareUrlLength?{status:'ready',url}:{status:'file'})
      } else {
        setCreation('error' in result && result.error==='long'?{status:'file'}:{status:'error'})
      }
    } catch {
      if (!scope.signal.aborted) setCreation({status:'file'})
    }
  }
  function clear() {
    encode.current?.abort()
    setCreation({status:'idle'})
  }
  const view: View = !token?{status:'idle'}:token.length>maxShareUrlLength?{status:'invalid'}:
    loaded?.token===token?loaded.view:{status:'loading'}
  return { view,creation,create,clear }
}
