import core from '../../data/core.json'
import { fromFeed } from '../../data/feedValidation'
import type { Core, Dataset, Datasets } from '../../data/model'
import type { BadgeIndex, GravityIndex } from '../../data/competitions'
import { makeSearchIndex, rankSearch } from './rank'

type Request = { id:number; base:string; query:string; semantic:boolean }
let cached: { at:number; index:ReturnType<typeof makeSearchIndex>; partial:boolean } | undefined
let pending: Promise<NonNullable<typeof cached>> | undefined
const refreshAfter=300_000
async function download(base:string,name:string) {
  const request=new AbortController()
  const deadline=setTimeout(()=>request.abort(),6500)
  try {
    const response=await fetch(new URL(`data/${name}.json`,base),{cache:'no-cache',signal:request.signal})
    if (!response.ok) throw new Error(name)
    return await response.json()
  } finally { clearTimeout(deadline) }
}
async function feed<K extends Dataset>(base:string,name:K):Promise<[Datasets[K],boolean]> {
  try { return [fromFeed(name,await download(base,name)),false] }
  catch { return [(await import('../../data/fallback.json')).default[name] as unknown as Datasets[K],true] }
}
async function competitions(base:string) {
  const gravity=download(base,'gravity').then((data:GravityIndex)=>{
    if(data.schema!==1 || !data.items?.length || !data.items.every(item=>Array.isArray(item.polls)&&Array.isArray(item.targets))) throw new Error('gravity')
    return data
  }).catch(async()=> (await import('../../../content/competitions/gravity.json')).default as unknown as GravityIndex)
  const badges=download(base,'badge-war').then((data:BadgeIndex)=>{
    if(data.schema!==1 || !data.seasons?.length || !data.seasons.every(item=>Array.isArray(item.episodes))) throw new Error('badge-war')
    return data
  }).catch(async()=> (await import('../../../content/competitions/badge-war.json')).default as unknown as BadgeIndex)
  return Promise.all([gravity,badges])
}
async function load(base:string) {
  const [archive,videos,latest,[gravity,badges]]=await Promise.all([feed(base,'archive'),feed(base,'videos'),feed(base,'latest'),competitions(base)])
  return { at:Date.now(),partial:archive[1]||videos[1]||latest[1],
    index:makeSearchIndex({core:core as Core,archive:archive[0],videos:videos[0],latest:latest[0],gravity,badges}) }
}
self.addEventListener('message',async (event:MessageEvent<Request>)=>{
  const {id,base,query,semantic}=event.data
  try {
    if (!cached || Date.now()-cached.at>refreshAfter) {
      pending ??= load(base).finally(()=>{pending=undefined})
      cached=await pending
    }
    self.postMessage({id,partial:cached.partial,results:rankSearch(query,cached.index,semantic)})
  } catch {
    self.postMessage({id,failed:true})
  }
})
