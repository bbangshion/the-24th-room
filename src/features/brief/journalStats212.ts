import type {MemberId,Video} from '../../data/model'
import {kstDay,validDay} from '../../app/dates'
import type {ActionLog} from '../../app/record15'
import {visibleVideo} from '../archive/activity186'
import type {Play212} from './journalPlay212'

const person=(v:unknown):v is MemberId=>typeof v==='string'&&/^S(0[1-9]|1\d|2[0-4])$/.test(v)
export const cast212=(v:Video|undefined)=>!v||v.members.length>=24||v.memberBasis==='title'||v.descriptionState==='roster'
 ?[]:[...new Set(v.members.filter(person))]
type Entry={day:string,at?:number,video?:Video,id:string,kind:'favorite'|'unfavorite'|'play'|'watched'|'saved'}
export type Visit212=Entry&{kind:'play'|'watched'}
export function index212(videos:Video[]){
 const byId=new Map(videos.map(v=>[v.id,v]))
 for(const video of videos)for(const id of video.alternateIds??[])if(!byId.has(id))byId.set(id,video)
 return byId
}
export function visits212(videos:Map<string,Video>,plays:Play212[],watched:Record<string,string>,
 saved:Record<string,string>,actions:ActionLog[],today:string){
 const all:Entry[]=[],events:Visit212[]=[]
 for(const {id,at} of plays){
  const day=kstDay(new Date(at)),video=videos.get(id)
  if(day<=today)events.push({kind:'play',day,at,id:video?.id??id,video})
 }
 for(const [kind,source] of [['watched',watched],['saved',saved]] as const){
  const once=new Set<string>()
  for(const [key,day] of Object.entries(source).sort((a,b)=>a[1].localeCompare(b[1]))){
   if(!validDay(day)||day>today)continue
   const video=videos.get(key),id=video?.id??key
   if(once.has(id))continue
   once.add(id)
   if(kind==='saved')all.push({kind,day,id,video})
   else events.push({kind,day,id,video})
  }
 }
 for(const {action,member,occurred_at} of actions){
  if((action!=='favorite'&&action!=='unfavorite')||!person(member))continue
  const at=Date.parse(occurred_at)
  if(!Number.isFinite(at))continue
  const day=kstDay(new Date(at))
  if(day<=today)all.push({kind:action,day,at,id:member})
 }
 all.push(...events)
 all.sort((a,b)=>b.day.localeCompare(a.day)||(b.at??0)-(a.at??0))
 return {events,all}
}

export function interest212(rows:Visit212[],kind:Visit212['kind'],period:string){
 const ranks=new Map<MemberId,number>(),movies=new Map<string,{row:Visit212,count:number}>()
 const months=new Map<string,Map<MemberId,number>>(),first=new Map<string,Visit212>()
 let total=0,credits=0
 for(const r of rows){
  if(r.kind!==kind)continue
  const old=first.get(r.id)
  if(!old||r.day<old.day||(r.day===old.day&&(r.at??0)<(old.at??0)))first.set(r.id,r)
  const key=r.day.slice(0,7),ids=cast212(r.video)
  let scores=months.get(key)
  if(!scores)months.set(key,scores=new Map())
  for(const id of ids)scores.set(id,(scores.get(id)??0)+1)
  if(!r.day.startsWith(period))continue
  total++
  movies.set(r.id,{row:r,count:(movies.get(r.id)?.count??0)+1})
  for(const id of ids){
   credits++
   ranks.set(id,(ranks.get(id)??0)+1)
  }
 }
 return {
  total,credits,monthly:months,
  ranked:[...ranks].sort(([id,n],[other,m])=>m-n||id.localeCompare(other)),
  repeat:[...movies.values()].filter(x=>x.count>1).sort((a,b)=>b.count-a.count),
  first:[...first.values()].filter(r=>r.day.startsWith(period.slice(0,4))).sort((a,b)=>a.day.localeCompare(b.day)||(a.at??0)-(b.at??0))
 }
}
export function sixMonths212(anchor:string){
 const [y,m]=anchor.split('-').map(Number)
 return Array.from({length:6},(_,i)=>new Date(Date.UTC(y,m+i-6,1)).toISOString().slice(0,7))
}
export function pickUnseen212(videos:Video[],rows:Visit212[],ids:MemberId[],stamp:string){
 const seen=new Set(rows.map(r=>r.id))
 const roster=new Set(ids)
 const available=videos.filter(v=>visibleVideo(v,stamp)&&cast212(v).some(id=>roster.has(id)))
  .sort((a,b)=>b.date!.localeCompare(a.date!))
 const chosen:{id:MemberId;video:Video}[]=[]
 for(const id of ids){
  const video=available.find(v=>v.members.includes(id)&&!seen.has(v.id)&&!v.alternateIds?.some(k=>seen.has(k)))
  if(!video)continue
  seen.add(video.id)
  video.alternateIds?.forEach(k=>seen.add(k))
  chosen.push({id,video})
 }
 return chosen
}
