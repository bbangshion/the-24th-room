import type {MemberId,Activity} from '../../data/model'
import type {GravityRecord} from '../../data/competitions'
import {memberIndex} from '../../data/catalog'
import {kstDay,validDay} from '../../app/dates'
import {rank181,round181,same181,type Reading181} from '../gravity/tally181'

export const channels=['photo','video','objekt','event','gravity','mv'] as const
export type Channel=typeof channels[number]
export type Note={kind:Channel;id:string;date:string;title:string;ids:MemberId[];at:number;added?:number;
 parent?:string;time?:string;status?:string;detail?:string;count?:number;ranks?:[string,number][];result?:string}
export type Letter=Note&{unread?:number;change?:'added'|'updated';prior?:number;before?:[string,number][];oldWhen?:string;opened?:number}
export type Inbox={schema:1;rows:Letter[];ready:Channel[];visited:number;last:number}
export const freshInbox=():Inbox=>({schema:1,rows:[],ready:[],visited:0,last:0})
const defined=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const n=(v:unknown)=>Number.isSafeInteger(v)&&Number(v)>=0
const text=(s:unknown,max:number)=>typeof s==='string'&&s.length<=max
const ranks=(a:unknown)=>a===undefined||(Array.isArray(a)&&a.length<=150&&a.every(r=>Array.isArray(r)&&text(r[0],280)&&n(r[1])))
function validRow(row:unknown):row is Letter{
 if(!defined(row))return false
 return channels.includes(row.kind as Channel)&&text(row.id,180)&&!!row.id&&text(row.title,400)&&!!row.title&&validDay(row.date)
  &&(!['video','mv'].includes(String(row.kind))||/^[\w-]{11}$/.test(String(row.id)))
  &&Array.isArray(row.ids)&&row.ids.length<=24&&row.ids.every(id=>memberIndex.has(id))&&new Set(row.ids).size===row.ids.length
  &&n(row.at)&&Number(row.at)<8640000000000000&&['unread','prior','count','added','opened'].every(k=>row[k]===undefined||n(row[k]))
  &&['detail','result','time','status','parent','oldWhen'].every(k=>row[k]===undefined||text(row[k],700))&&ranks(row.ranks)&&ranks(row.before)
}
export const token=(row:Note)=>row.kind+':'+row.id
export function decodeInbox(raw:string|null):Inbox{
 try{
  const a=JSON.parse(raw||'null')
  if(a?.schema===1&&Array.isArray(a.rows)&&a.rows.length<=2200&&a.rows.every(validRow)&&
   Array.isArray(a.ready)&&a.ready.every((v:Channel)=>channels.includes(v))&&n(a.last)&&n(a.visited))return a
 }catch{/* Ignore incomplete private storage. */}
 return freshInbox()
}
export function indexRows(raw:unknown,now:number):Note[]|null{
 if(!defined(raw)||raw.schema!==1||!Array.isArray(raw.rows)||raw.rows.length>1200)return null
 const today=kstDay(new Date(now)),seen=new Set<string>(),list:Note[]=[]
 for(const x of raw.rows){
  if(!validRow(x)||!['photo','video','objekt'].includes(x.kind))return null
  if(x.date>today||x.at>now||seen.has(token(x)))continue
  seen.add(token(x))
  const {kind,id,title,date,at,ids,added}=x
  list.push({kind,id,title,date,at,ids,added})
 }
 return ['photo','video','objekt'].every(k=>list.some(x=>x.kind===k))?list:null
}
const fingerprint=(r:Note)=>r.kind==='mv'?String(r.count):JSON.stringify([r.title,r.date,r.time,r.status,r.detail,r.result,r.ranks,r.count,r.ids])
const when=(r:Note)=>[r.date,r.time].filter(Boolean).join(' ')
export function reconcile(box:Inbox,updates:Note[],now:number){
 const clean=new Map<string,Note>()
 for(const row of updates){
  if(!validRow(row)||row.kind==='mv'&&row.at>now)continue
  const key=token(row),prev=clean.get(key)
  if(!prev||prev.at<row.at)clean.set(key,row)
 }
 const kinds=[...new Set([...clean.values()].map(r=>r.kind))]
 if(!kinds.length)return box
 const existing=new Map(box.rows.map(r=>[token(r),r]))
 const rows=box.rows.filter(x=>!kinds.includes(x.kind))
 for(const item of clean.values()){
  const old=existing.get(token(item))
  if(old&&(item.kind==='mv'||item.kind==='gravity')&&old.at>item.at&&!(item.kind==='gravity'&&item.result)){rows.push(old);continue}
  if(!old){
   // Seed each source separately. A late first sync cannot create a wall of false alerts.
   rows.push(box.ready.includes(item.kind)?{...item,unread:now,change:'added'}:item)
   continue
  }
  if(fingerprint(old)===fingerprint(item)){
   rows.push({...old,at:item.at,date:item.date})
   continue
  }
  const change=old.unread&&old.change==='added'?'added':'updated'
  rows.push({...item,unread:now,change,prior:old.unread?old.prior??old.count:old.count,
   before:old.unread?old.before??old.ranks:old.ranks,
   oldWhen:item.kind==='event'&&when(old)!==when(item)?old.oldWhen||when(old):old.unread?old.oldWhen:undefined})
 }
 // A partial live sample must not remove other MVs or their comparison values.
 for(const row of box.rows){
  if(kinds.includes(row.kind)&&!clean.has(token(row))&&
    (row.kind==='mv'||(row.unread&&['video','photo','objekt'].includes(row.kind)&&now-row.unread<30*86400000)))rows.push(row)
 }
 if(rows.length>2100)rows.sort((a,b)=>(b.unread||0)-(a.unread||0)||b.date.localeCompare(a.date)).length=2100
 return {...box,ready:[...new Set([...box.ready,...kinds])],rows,last:now}
}
export function acknowledge(box:Inbox,letters:Letter[],now:number){
 const selected=new Map(letters.map(r=>[token(r),r]))
 return {...box,rows:box.rows.map(row=>{
  const shown=selected.get(token(row))
  if(!shown||shown.unread!==row.unread||fingerprint(shown)!==fingerprint(row))return row
  const {unread,change,prior,before,oldWhen,...item}=row
  return {...item,opened:now}
 })}
}
export function events212(items:Activity[]):Note[]{
 return items.map(e=>({kind:'event',id:e.id,date:e.date,time:e.time,title:e.title,status:e.status,at:0,
  detail:JSON.stringify([e.detail,e.endTime,e.localDate,e.source]).slice(0,700),ids:[...new Set(e.members)]}))
}
export function polls212(items:GravityRecord[],readings:Reading181[],now:number):Note[]{
 const result:Note[]=[]
 for(const row of items.slice(0,16)){
  const at=Date.parse(row.start)
  if(!Number.isFinite(at)||at>now)continue
  const polls=row.polls.length?row.polls:[undefined]
  for(const poll of polls){
   const w=poll&&round181(poll)
   if(w&&w.start>now)continue
   const live=w?readings.find(rd=>same181(rd,w)&&rd.at<=now&&rd.complete):undefined
   const choices=poll?.choices||[]
   const ranks=choices.length&&choices.every(c=>c.como!=null)?rank181(choices.map(c=>({name:c.title,amount:c.como!}))):
    live?.results?.length&&live.revealed>0?rank181(live.results):[]
   const selected=choices.filter(c=>c.selected)
   const labels=selected.map(c=>c.title).join(', ')||row.result
   const names=new Set([...row.members,...selected.flatMap(c=>c.members)])
   result.push({kind:'gravity',id:poll?.id||row.id,parent:row.id,date:kstDay(new Date(at)),at:live?.at||at,ids:[...names],
    title:poll?.title||row.title,status:labels?'result':ranks.length?'published':'sealed',
    detail:JSON.stringify([row.end,poll?.end,choices.map(c=>c.chainId||c.title)]).slice(0,700),
    ranks:ranks.map(r=>[r.name,r.rank]),result:labels?.slice(0,600)})
  }
 }
 return result
}
