import type {Video} from '../../data/model'
import {validCue213} from './deckClock213'

export const points=['intro','first','second','last'] as const
type Point=typeof points[number]
export type Pair={a:string;b:string;point:Point}
type Mark={id:string;song:string;point:Point;at:number}
export type Studio={last?:Pair;pairs:Pair[];marks:Mark[]}
export const emptyStudio:Studio={pairs:[],marks:[]}
export type Cut=Video & {broadcast:NonNullable<Video['broadcast']>}
const priority=['DFx9isenQx8','bscJoTwnLQI','Jr_9d314mAQ','Tx8nqRHhX1c','WdACQIMdWjU','nJ_X8I-9QwM','3_wW0kBNKkI']
const rank=(id:string)=>priority.includes(id)?priority.indexOf(id):100
// Preview lead-ins inferred from sparse stills, never confirmed or used for A/B switching.
export function preview(v:Cut,point:Point){
 if(v.broadcast.song!=='Baby Flower')return
 const r=rank(v.id)
 if(r>2)return
 return (r===0?[0,22,76,132]:[8,30,84,140])[points.indexOf(point)]
}
export function catalogue(rows:Video[],today:string){
 const groups=new Map<string,Cut[]>(),seen=new Set<string>()
 for(const v of rows){
  const song=v.broadcast?.song
  if(!song||v.unavailable||v.broadcast?.edition==='encore'||v.date&&v.date>today||!/^[-\w]{11}$/.test(v.id))continue
  const ids=[v.id,...v.alternateIds||[]]
  if(ids.some(id=>seen.has(id)))continue
  ids.forEach(id=>seen.add(id))
  if(!groups.has(song))groups.set(song,[])
  groups.get(song)!.push(v as Cut)
 }
 const videos=new Map<string,Cut>()
 for(const [song,list] of groups){
  if(list.length<2){groups.delete(song);continue}
  list.sort((a,b)=>rank(a.id)-rank(b.id))
  for(const v of list)videos.set(v.id,v)
 }
 return {groups,videos}
}
function validPoint(p:Point){return points.includes(p)}
export function normalize(data:Studio|null,videos:Map<string,Cut>):Studio{
 function valid(p?:Pair):p is Pair{
  return !!p&&p.a!==p.b&&videos.has(p.a)&&videos.get(p.a)?.broadcast.song===videos.get(p.b)?.broadcast.song&&validPoint(p.point)
 }
 const pairs=Array.isArray(data?.pairs)?data.pairs.filter(valid).slice(0,60):[]
 const marks=Array.isArray(data?.marks)?data.marks.filter(m=>m&&typeof m.song==='string'&&videos.get(m.id)?.broadcast.song===m.song&&validPoint(m.point)&&validCue213(m.at)).slice(0,600):[]
 return {pairs,marks,last:valid(data?.last)?data.last:undefined}
}
export function startPair({groups,videos}:ReturnType<typeof catalogue>,requested:string|null,last?:Pair):Pair|null{
 const direct=requested&&videos.get(requested)
 if(!direct&&last)return last
 const a=direct||groups.get('Baby Flower')?.[0]||videos.values().next().value
 if(!a)return null
 const b=groups.get(a.broadcast.song)!.find(v=>v.id!==a.id)!
 return {a:a.id,b:b.id,point:'first'}
}
export const identical=(l:Pair,r:Pair)=>l.point===r.point&&l.a===r.a&&l.b===r.b
export function cue(s:Studio,v:Cut,p:Point){return s.marks.find(m=>m.id===v.id&&m.point===p&&m.song===v.broadcast.song)?.at}
export function mark(s:Studio,v:Cut,point:Point,at?:number){
 if(at!==undefined&&!validCue213(at))return s
 const marks=s.marks.filter(m=>m.id!==v.id||m.point!==point)
 if(at!==undefined)marks.unshift({id:v.id,song:v.broadcast.song,point,at})
 return {...s,marks:marks.slice(0,600)}
}
export function clock(n:number){
 const d=Math.floor(n*10)
 return String(Math.floor(d/600)).padStart(2,'0')+':'+String(Math.floor(d%600/10)).padStart(2,'0')+'.'+(d%10)
}
