import { searchText } from '../../data/search'
import core from '../../data/core.json'
import { readCatalog } from '../../data/readCatalog'
import type { Core, Dataset, Datasets } from '../../data/model'
import type { BadgeIndex, GravityIndex } from '../../data/competitions'
import { makeSearchIndex, searchPage } from './rank'

import type { SearchRequest, SearchReply } from './rank'
let cached: { at:number; index:ReturnType<typeof makeSearchIndex>; partial:boolean; retained?:boolean } | undefined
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
  const request=new AbortController()
  const deadline=setTimeout(()=>request.abort(),8500)
  try { return [await readCatalog(name,new URL('data/'+name+'.json',base).href,request.signal),false] }
  catch { return [(await import('../../data/fallback.json')).default[name] as unknown as Datasets[K],true] }
  finally {clearTimeout(deadline)}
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
const latestByView=new Map<boolean,number>()
let translations:Map<string,string>|undefined
self.addEventListener('message',async(event:MessageEvent<SearchRequest|{translations?:Record<string,string>}>)=>{
  if(!('id' in event.data)){
    translations=event.data.translations?new Map(Object.entries(event.data.translations).map(([k,v])=>[k,searchText(v)])):undefined
    return
  }
  const {id,base,query,semantic,filters}=event.data
  latestByView.set(!!filters,id)
  try{
    if(!cached||Date.now()-cached.at>refreshAfter){
      pending??=load(base).finally(()=>{pending=undefined})
      const next=await pending.catch((err:unknown)=>{
        if(!cached)throw err
        return {...cached,partial:true,retained:true,at:Date.now()-refreshAfter+30000}
      })
      if(!cached||!next.partial||cached.partial&&!cached.retained)cached=next
      else cached={...cached,partial:true,retained:true,at:Date.now()-refreshAfter+30000}
    }
    if(latestByView.get(!!filters)!==id||!query&&!filters)return
    self.postMessage({id,partial:cached.partial,...searchPage(query,cached.index,semantic,filters,translations)} satisfies SearchReply)
  }catch{self.postMessage({id,failed:true} satisfies SearchReply)}
})
