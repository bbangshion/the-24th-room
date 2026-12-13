import { liveRoot, supabaseOrigin, validManifest } from './archiveLive'
import { pulseJson } from './pulseSources'

export async function v8Request(base:string, query:string, signal:AbortSignal, payload?:object) {
  const read=(url:URL,limit:number,body?:object)=>fetch(url,{
    signal,redirect:'error',credentials:'omit',cache:body?'no-store':'no-cache',
    ...(body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})
  }).then(response=>pulseJson(response,limit))
  const current=await read(new URL(liveRoot+'current.json',base),96000)
  if(!validManifest(current)||!supabaseOrigin(current.pulseBase))throw Error('Archive server unavailable')
  return read(new URL('/functions/v1/super-task'+query,current.pulseBase),query.startsWith('?view=market')?128000:8000,payload)
}

