import {members,memberIndex} from '../../data/catalog'
import type {MemberId} from '../../data/model'

export type Sample221={at:number;ids:MemberId[]}
export type Session221={id:MemberId;seen:number;miss?:number;ended?:number}
export type LiveState221={at:number;rows:Session221[];failed:boolean}
export type Note221={id:MemberId;at:number;kind:'alert'|'observed'|'closed'}
export const emptyLive=():LiveState221=>({at:0,rows:[],failed:false})
export const maxAge=100_000
export const validId=(x:unknown):x is MemberId=>typeof x==='string'&&memberIndex.has(x as MemberId)
export function sample221(raw:unknown,now:number):Sample221|null{
 if(!raw||typeof raw!=='object')return null
 const obj=raw as Record<string,unknown>
 const list=obj.members
 if(obj.version!==1||obj.group!=='tripleS'||obj.complete!==true||typeof obj.checkedAt!=='string'||
   !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(obj.checkedAt)||
   !Array.isArray(list)||list.length>24||!list.every(validId)||new Set(list).size!==list.length)return null
 const at=Date.parse(obj.checkedAt)
 if(!Number.isFinite(at)||at-now>5000||now-at>maxAge||
    new Date(at).toISOString().slice(0,19)!==obj.checkedAt.slice(0,19))return null
 return {at,ids:list}
}
export function absorb221(prev:LiveState221,s:Sample221|null):LiveState221{
 // Reading the same local file repeatedly never counts as a second observation
 if(!s||s.at<prev.at)return {at:prev.at,failed:true,rows:prev.rows.map(r=>({...r,miss:undefined}))}
 if(s.at===prev.at)return prev
 const contiguous=!prev.failed&&s.at-prev.at<=maxAge
 const rows:Session221[]=s.ids.map(id=>({id,seen:s.at}))
 for(const r of prev.rows){
   if(s.ids.includes(r.id)||s.at-r.seen>86400000)continue
   if(r.ended){rows.push(r);continue}
   if(contiguous&&r.miss&&s.at-r.miss>=30000)rows.push({...r,ended:s.at})
   else rows.push({...r,miss:contiguous&&r.miss?r.miss:s.at})
 }
 return {rows,at:s.at,failed:false}
}
export function state221(row:Session221,s:LiveState221,now:number){
 if(row.ended)return 'ended'
 if(s.failed||now-s.at>maxAge||now<s.at-5000)return 'unknown'
 return row.miss?'pending':'live'
}
export function alertMember221(input:string){
 // Only keep an exact member identity, never the device's notification text
 const value=input.normalize('NFKC').trim().replace(/^Cosmo Live:\s*tripleS\s*/i,'')
 const name=value.match(/^([a-zA-Z가-힣]+?)(?:이|가)\s*WAV\s*여러분을\s*기다리고\s*있어요(?:\s*[\p{Extended_Pictographic}\uFE0F]*)?$/iu)?.[1]?.toLowerCase()
 return name?members.find(m=>[m.ko,m.en.toLowerCase()].includes(name))?.id:undefined
}
export function readNotes221(value:string|null,now:number):Note221[]{
 try{
  const a=JSON.parse(value||'[]')
  if(!Array.isArray(a))return []
  const seen=new Set<MemberId>(),out:Note221[]=[]
  for(const x of a){
   if(validId(x?.id)&&!seen.has(x.id)&&['alert','observed','closed'].includes(x.kind)&&
    Number.isSafeInteger(x.at)&&x.at<=now&&now-x.at<86400000){
    seen.add(x.id);out.push({id:x.id,at:x.at,kind:x.kind})
   }
  }
  return out
 }catch{return []}
}
