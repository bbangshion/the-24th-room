import {isMemberId,type GravityRecord} from '../../data/competitions'
import {round181,isSnapshot181,type Window181,type Snapshot181} from '../gravity/tally181'
import {editionMap204} from '../media/editionMap204'
import {edition204} from '../media/edition204'
import {archiveMVIds} from '../../data/pulseSources'
import {musicIndex196} from '../../data/musicIndex196'
import {age204,type Kind204} from '../live/readingAge204'
import type {Release,Video} from '../../data/model'

export type State212='pending'|'fallback'|'retained'|'error'|'unknown'|'recent'|'delayed'|'partial'|'idle'
export function reading212(at:string|undefined,now:number,kind:Kind204,feed:string,held=false):State212{
 if(feed==='loading')return 'pending'
 if(feed==='unavailable')return 'error'
 if(feed==='fallback')return 'fallback'
 if(feed==='retained'||held)return 'retained'
 return age204(kind,at,now)
}
export const oldest212=(times:(string|undefined)[],now:number)=>{
 let at=Infinity
 for(const t of times){
  const n=Date.parse(t??'')
  if(Number.isFinite(n)&&n>0&&n<=now)at=Math.min(at,n)
 }
 return at===Infinity?undefined:new Date(at).toISOString()
}

export type Record212={id:string;title:string;members:string[];unavailable?:boolean}
export type Audit212=ReturnType<typeof audit212>
// A two-member Objekt is valid. Only use the canonical set to bind individual cover cards.
export function audit212(rows:Record212[],bindings?:ReadonlyMap<string,string>){
 const seen=new Set<string>(),duplicates:Record212[]=[],invalid:Record212[]=[],unavailable:Record212[]=[]
 for(const r of rows){
  if(seen.has(r.id))duplicates.push(r)
  seen.add(r.id)
  const id=bindings?.get(r.id)
  if((id&&(r.members.length!==1||r.members[0]!==id))||
     r.members.some((x,i)=>!isMemberId(x)||r.members.indexOf(x)!==i))invalid.push(r)
  if(r.unavailable)unavailable.push(r)
 }
 return {size:rows.length,duplicates,invalid,unavailable}
}

export function editions212(videos:Video[],albums:Release[]){
 const films=new Map(musicIndex196(videos,albums).map(f=>[f.id,f]))
 const totals=new Map<string,number>()
 for(const row of videos)totals.set(row.id,(totals.get(row.id)??0)+1)
 return archiveMVIds.map(id=>{
  const reference=editionMap204[id],film=films.get(id)
  const issue=(totals.get(id)??0)>1?'duplicate':!film?'unavailable':edition204(film,albums).issue
  return {id,reference,issue}
 })
}

// A scheduled Gravity file cannot attest to activity outside its own poll window.
// Only full matching rounds contribute, and the oldest active reading controls freshness.
export function active212(rows:GravityRecord[],now:number){
 const windows=new Map<number,Window181>()
 for(const row of rows)for(const p of row.polls){
  const k=round181(p)
  if(k&&k.start<=now&&now<k.end)windows.set(k.id,k)
 }
 return Array.from(windows.values())
}
export function gravity212(payload:unknown,windows:Window181[],now:number){
 const raw=payload as {schema?:unknown;items?:unknown}|null
 if(raw?.schema!==1||!Array.isArray(raw.items))return
 const items:unknown[]=raw.items
 const readings:Snapshot181[]=[]
 for(const k of windows){
  const matches=items.filter((r):r is Snapshot181=>isSnapshot181(r,k,now)&&r.at<=now)
  if(matches.length===1)readings.push(matches[0])
 }
 return readings
}
export function mergeGravity212(fresh:Snapshot181[],saved:Snapshot181[],windows:Window181[],now:number){
 const previous=gravity212({schema:1,items:saved},windows,now)??[]
 const next:Snapshot181[]=[]
 let retained=false
 for(const k of windows){
  const old=previous.find(r=>r.id===k.id),candidate=fresh.find(r=>r.id===k.id)
  if(old&&(!candidate||candidate.at<old.at||candidate.votes<old.votes||candidate.como<old.como)){
   next.push(old);retained=true
  }else if(candidate)next.push(candidate)
 }
 return {items:next,retained}
}
