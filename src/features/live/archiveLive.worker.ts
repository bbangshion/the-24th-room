import { readLiveArchive } from './readLiveArchive'
import type { LiveQuery } from './readLiveArchive'
import type { MarketQuery } from '../market/rolling'

async function resolve(base:string,query:MarketQuery|LiveQuery,signal:AbortSignal) {
  if(query.kind!=='market')return readLiveArchive(new URL(base),query,signal)
  const [{marketSnapshot},{v8Request}]=await Promise.all([import('../market/rolling'),import('../../data/v8Api')])
  const filter=query.edition?'&edition='+encodeURIComponent(query.edition):''
  return marketSnapshot(await v8Request(base,'?view=market'+filter,signal),query.edition)
}
self.addEventListener('message',(message:MessageEvent<{base:string;query:LiveQuery|MarketQuery}>)=>{
  const {base,query}=message.data
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),8000)
  resolve(base,query,controller.signal).then(value=>self.postMessage({value}),()=>self.postMessage({value:null}))
    .finally(()=>clearTimeout(timer))
},{once:true})

