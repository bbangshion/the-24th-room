import type {Video,Photo,Objekt,MemberId} from '../../data/model'
import type {WavState} from '../../app/wavState'
import {inHistory} from '../../components/Cards'

export type Entry=Video|Photo|Objekt
export const identity=(r:Entry)=>(r.kind==='photo'?'p':r.kind==='objekt'?'o':'v')+':'+r.id
type Ledger={known:string[],pending:string[],started:string}
export async function updateLedger(keys:string[],clear:string[]=[]){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('wav.discovery.v1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('catalog')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=req.onblocked=()=>reject()
 })
 try{
  return await new Promise<Ledger>((resolve,reject)=>{
   const tx=db.transaction('catalog','readwrite')
   const store=tx.objectStore('catalog'),req=store.get('ids')
   let next:Ledger
   req.onsuccess=()=>{
    const prev:Ledger|undefined=req.result
    const known=new Set(prev?.known),pending=new Set(prev?.pending)
    for(const key of keys){
     if(prev&&!known.has(key))pending.add(key)
     known.add(key)
    }
    for(const key of clear)pending.delete(key)
    next={known:[...known],pending:[...pending],started:prev?.started||new Date().toISOString()}
    if(!prev||known.size!==prev.known.length||clear.length)store.put(next,'ids')
   }
   tx.oncomplete=()=>resolve(next)
   tx.onabort=()=>reject()
  })
 }finally{db.close()}
}

export function rankVideos(videos:Video[],wav:WavState,added:Set<string>){
 const affinity=new Map<MemberId,number>()
 for(const v of videos){
  if(!v.members.length||v.members.length===24)continue
  const points=(Number(inHistory(v,wav.watched))+2*Number(inHistory(v,wav.saved)))/v.members.length
  if(points)for(const id of v.members)affinity.set(id,(affinity.get(id)||0)+points)
 }
 const ranked=videos.filter(v=>!v.unavailable&&!inHistory(v,wav.watched)).map(v=>{
  const favorites=v.members.filter(id=>wav.favorites.includes(id))
  const weight=v.members.reduce((s,id)=>s+(affinity.get(id)||0),0)/Math.max(1,v.members.length)
  const fresh=added.has(identity(v)),saved=inHistory(v,wav.saved)
  const score=(favorites.length?10+Math.min(3,favorites.length):0)+Math.min(5,Math.log2(1+weight))+Number(fresh)*2+Number(saved)*4
  return {v,score,favorites,weight,fresh,saved}
 }).sort((a,b)=>b.score-a.score)
 const seen=new Set<string>(),out:typeof ranked=[]
 for(const item of ranked){
  const ids=[item.v.id,...item.v.alternateIds||[]]
  if(ids.some(id=>seen.has(id)))continue
  ids.forEach(id=>seen.add(id));out.push(item)
  if(out.length===12)break
 }
 return out
}
