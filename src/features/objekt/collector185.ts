import type {Objekt} from '../../data/model'
import {validOwner,type Account181} from '../trade/proof181.ts'
import {objektAddress,read181,unit181} from '../live/base181.ts'
import {candidates184,confirm184,request185,type Copy184} from './holdings184.ts'
import {match183} from './account183.ts'
import {token182} from '../trade/wallet182.ts'

export type Profile185={nickname:string;address:string;photo?:string}
export type Bag185=ReturnType<typeof match183>
export type Entry185=Bag185['cards'][number]
export const clean185=(s:string)=>s.normalize('NFC').trim().replace(/^@/,'')
export const nickname185=(s:string)=>/^[\p{L}\p{M}\p{N}_.-][\p{L}\p{M}\p{N}_ .-]{0,49}$/u.test(clean185(s))&&!/^0x[a-f0-9]{8,}/i.test(clean185(s))
export const masked185=(s:string)=>s.slice(0,6)+'…'+s.slice(-4)
export function recent185(value:unknown,add?:string){
 const list:string[]=[],keys=new Set<string>()
 for(const raw of [add,...(Array.isArray(value)?value.slice(0,8):[])]){
  if(typeof raw!=='string'||!nickname185(raw))continue
  const s=clean185(raw)
  if(!keys.has(s.toLowerCase()))list.push(s)
  keys.add(s.toLowerCase())
 }
 return list.slice(0,6)
}
export async function lookup185(base:string,name:string,signal:AbortSignal):Promise<Profile185>{
 if(!nickname185(name))throw Error('nickname')
 const nickname=clean185(name)
 const result=await request185(base,{nickname},signal)
 const p=result.profile
 if(result.ambiguous===true)throw Error('ambiguous')
 if(p===null)throw Error('absent')
 if(!p||typeof p!=='object'||!('nickname'in p)||typeof p.nickname!=='string'||
    p.nickname.normalize('NFC').toLowerCase()!==nickname.toLowerCase()||
    !('address'in p)||typeof p.address!=='string'||!validOwner(p.address))throw Error('service')
 const photo='photo'in p&&typeof p.photo==='string'&&/^https:\/\/(?:resources|static|cdn)\.cosmo\.fans\/images\/[^?#\\\s]{1,720}$/.test(p.photo)?p.photo:undefined
 return {nickname:p.nickname,address:p.address.toLowerCase(),photo}
}
export const bag185=(items:Objekt[],rows:Copy184[])=>match183(items,rows.map(r=>r.id),new Map(rows.flatMap(r=>r.slug?[[r.id,r.slug] as const]:[])))
export const count185=(list:Entry185[])=>list.reduce((total,e)=>total+e.tokens.length,0)
export function diff185(past:Copy184[],now:Copy184[]){
 const a=new Set(past.map(c=>c.id)),b=new Set(now.map(c=>c.id))
 return {added:now.filter(c=>!a.has(c.id)),removed:past.filter(c=>!b.has(c.id))}
}
export function historyAt185(day:string,today:string){
 const at=day+'T14:59:59.999Z'
 if(!/^\d{4}-\d\d-\d\d$/.test(day)||day>=today||day<'2022-01-01'||!Number.isFinite(Date.parse(at))||new Date(at).toISOString()!==at)throw Error('day')
 return at
}
export function matches185(a:Bag185,b:Bag185,own:Map<string,Copy184>,peer:Map<string,Copy184>,mine:Set<string>,theirs:Set<string>,wish:Record<string,string>){
 const left=new Set(a.cards.map(c=>c.item.id)),right=new Set(b.cards.map(c=>c.item.id))
 const only=a.cards.filter(c=>!right.has(c.item.id)),missing=b.cards.filter(c=>!left.has(c.item.id))
 const shared=a.cards.filter(c=>right.has(c.item.id))
 const spare=(cards:Entry185[],info:Map<string,Copy184>,locked:Set<string>)=>cards.flatMap(c=>{
  if(c.tokens.length<2)return []
  const tokens=c.tokens.filter(t=>info.get(t)?.transferable===true&&!locked.has(t)).slice(0,c.tokens.length-1)
  return tokens.length?[{item:c.item,tokens}]:[]
 })
 const give=spare(only,own,mine)
 const take=spare(missing,peer,theirs).sort((x,y)=>Number(!!wish[y.item.id])-Number(!!wish[x.item.id]))
 return {shared,only,missing,give,take}
}
async function locks185(base:string,address:string,signal:AbortSignal){
 const result=await request185(base,{address,locks:true},signal,1300000)
 if(result.address!==address||!Array.isArray(result.locked)||result.locked.length>25000||
   !result.locked.every(s=>typeof s==='string'&&token182(s)))throw Error('locks')
 return new Set<string>(result.locked)
}
export async function peer185(base:string,q:string,items:Objekt[],main:Account181,signal:AbortSignal,step:(done:number,total:number)=>void){
 const other:Profile185=validOwner(q.trim())?{nickname:masked185(q.trim()),address:q.trim().toLowerCase()}:await lookup185(base,q,signal)
 const address=other.address
 if(address===main.owner)throw Error('self')
 const [total,rows]=await Promise.all([
  read181(objektAddress,'0x70a08231'+address.slice(2).padStart(64,'0'),main.block,signal).then(unit181),
  candidates184(base,address,signal)])
 const account={owner:address,block:main.block,at:main.at,total,como:0}
 const {confirmed}=await confirm184(account,rows,signal,(held)=>step(held.length,total))
 const bag=bag185(items,confirmed)
 if(confirmed.length!==total||bag.unmatched.length)throw Error('partial')
 const copies=new Map(confirmed.map(c=>[c.id,c]))
 const locks=await Promise.all([locks185(base,main.owner,signal),locks185(base,address,signal)]).catch(()=>null)
 return {other,bag,copies,locks}
}

// Locally saved catalog metadata can be used again as hints only, never as current proof.
export function exported185(rows:Copy184[],items:Objekt[],at:number){
 const dict=new Map(items.map(c=>[c.id,c.title]))
 const byId=bag185(items,rows).cards
 const names=new Map(byId.flatMap(c=>c.tokens.map(id=>[id,dict.get(c.item.id)] as const)))
 return {savedAt:new Date(at).toISOString(),objekts:rows.map(r=>({id:r.id,slug:r.slug,
   collectionId:names.get(r.id),artist:r.slug==='other'?'other':r.slug?'triples':undefined,
   serial:r.serial,receivedAt:r.received?new Date(r.received).toISOString():undefined}))}
}
