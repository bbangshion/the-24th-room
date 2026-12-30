import { fromFeed } from './feedValidation'
import type { Dataset, Datasets } from './model'

// Use inside workers only. Hosts may transparently decompress gzip responses.
export async function readCatalog<K extends Dataset>(key:K,url:string,signal?:AbortSignal):Promise<Datasets[K]>{
  const load=async(path:string)=>{
    const r=await fetch(path,{cache:'no-cache',signal})
    if(!r.ok)throw Error('Catalog unavailable')
    return r
  }
  if(import.meta.env.PROD && key!=='latest' && typeof DecompressionStream!=='undefined'){
    try{
      const response=await load(url+'.gz')
      if(Number(response.headers.get('content-length'))>24_000_000)throw Error('Oversized catalog')
      // Stream gzip into the parser on hosts that serve it as a file.
      // Decoded .gz URLs on other hosts still use the magic-byte check below.
      if(response.body && !response.headers.get('content-encoding') &&
         /^application\/(x-)?gzip\b/i.test(response.headers.get('content-type')??'')){
        return fromFeed(key,await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json())
      }
      const bytes=new Uint8Array(await response.arrayBuffer())
      const raw=bytes[0]===31&&bytes[1]===139?
        new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(bytes)
      return fromFeed(key,await raw.json())
    }catch(error){
      if(signal?.aborted)throw error
    }
  }
  return fromFeed(key,await (await load(url)).json())
}
