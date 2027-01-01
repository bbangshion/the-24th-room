import type {Activity} from '../../data/model.ts'
import {publicUrl,object} from '../../data/feedValidation.ts'

// Keep original calendar UIDs through time-derived ID changes. The feed has
// no separate venue field, so the unlocalized notice includes venue/check-in.
export type Plan203 = Activity & {uid:string; published:number; fromFeed:boolean; closes:string}
export type Day203 = {id:string; prior?:Plan203; current?:Plan203; changed:boolean}
export function readPlans203(value:unknown):Plan203[]{
 if(!Array.isArray(value))return []
 return value.filter((v):v is Plan203=>object(v)&&publicUrl(v.source)&&Number.isFinite(v.published)&&typeof v.fromFeed==='boolean'&&
  ['id','date','title','type','status','uid','closes'].every(k=>typeof v[k]==='string')&&
  ['time','endTime','detail'].every(k=>v[k]==null||typeof v[k]==='string')&&
  ['announced','confirmed','cancelled','postponed'].includes(String(v.status))&&
  Array.isArray(v.members)&&v.members.length<=24&&v.members.every((s:unknown)=>typeof s==='string'&&/^S(?:0[1-9]|1\d|2[0-4])$/.test(s)))
}

export function schedule203(rows:Activity[],raw:Activity[],published:number):Map<string,Plan203>{
 const feed=new Map(raw.map(v=>[v.id,v]))
 const deadlines=new Map<string,string[]>()
 for(const generated of rows){
  const event=feed.get(generated.id)??generated
  if(!/^entry-.*1$/.test(event.id)||['cancelled','postponed'].includes(event.status))continue
  const stamp=[event.date,event.time].filter(Boolean).join(' ')
  const values=deadlines.get(event.source)||[]
  if(!values.includes(stamp))values.push(stamp)
  deadlines.set(event.source,values)
 }
 const plans=new Map<string,Plan203>()
 for(const event of rows){
  const rawEvent=feed.get(event.id)
  // The session catalogue can supply translated descriptions or defaults.
  // For feed-backed records keep the published notice as our comparison base.
  const x=rawEvent??event
  const {id,date,title,time,endTime,localDate,source,detail,type,status}=x
  const closes=id.startsWith('entry-')?'':(deadlines.get(source)||[]).sort().join(' / ')
  plans.set(id,{id,date,title,time,endTime,source,type,status,detail:detail?.replace(/\s+/g,' ').trim(),
   members:[...new Set(x.members)].sort(),localDate:!!localDate,uid:id,fromFeed:!!rawEvent,published,closes})
 }
 return plans
}

function sameNotice(a:Plan203,b:Plan203){
 if(a.type==='birthday'||a.id.startsWith('anniversary-')||!publicUrl(a.source))return false
 if(a.title!==b.title||a.type!==b.type||a.source!==b.source||a.fromFeed!==b.fromFeed)return false
 if(a.id.startsWith('entry-')!==b.id.startsWith('entry-'))return false
 // A general profile, channel or home page isn't a stable notice.
 const url=new URL(a.source)
 if(url.pathname==='/'||/^\/(?:@|channel\/|profile\/)/i.test(url.pathname))return false
 return Math.abs(Date.parse(a.date)-Date.parse(b.date))<=45*86400000
}

export function different203(a:Plan203,b:Plan203){
 return a.date!==b.date||a.time!==b.time||a.endTime!==b.endTime||a.localDate!==b.localDate||
  a.title!==b.title||a.detail!==b.detail||a.status!==b.status||a.source!==b.source||
  a.members.join()!==b.members.join()||a.closes!==b.closes
}

export function reconcile203(ids:string[],prior:Plan203[],rows:Map<string,Plan203>,fresh:boolean):Day203[]{
 const saved=new Map(prior.map(v=>[v.id,v]))
 const exact=new Set(ids)
 const used=new Map<string,number>()
 const entries=ids.map(id=>{
  const before=saved.get(id)
  let item=rows.get(id)
  if(before?.fromFeed&&item&&!item.fromFeed)item=undefined
  if(!item&&before&&fresh){
   const matches=[...rows.values()].filter(v=>sameNotice(before,v))
   if(matches.length===1&&!exact.has(matches[0].id))item=matches[0]
  }
  // A missing notice, older snapshot or fallback row cannot cancel or
  // supersede a published entry. Wait until an unambiguous record returns.
  if(!fresh||before&&item&&item.published<before.published)item=undefined
  if(item)used.set(item.id,(used.get(item.id)??0)+1)
  return {id,prior:before,current:item?{...item,uid:before?.uid||id}:undefined}
 })
 return entries.map(row=>{
  const current=row.current&&used.get(row.current.id)===1?row.current:undefined
  return {...row,current,changed:!!(row.prior&&current&&different203(row.prior,current))}
 })
}
