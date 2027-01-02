import type {MemberId,Photo,Video,Objekt} from '../../data/model'
import {memberIndex,members} from '../../data/catalog'
import {albumPortrait,focusPoint} from '../members/portraitSet205'

export const key214='wav214.lookbook'
export const vocabulary={
 white:['화이트 룩','White outfit','白い衣装'],brown:['브라운 헤어','Brown hair','ブラウンヘア'],long:['긴 머리','Long hair','ロングヘア'],
 blonde:['금발','Blonde','金髪'],braids:['양 갈래 땋은 머리','Twin braids','三つ編みツイン'],
 black:['흑발','Black hair','黒髪'],bangs:['풀뱅','Full bangs','ぱっつん前髪'],waves:['웨이브','Waves','ウェーブ'],
 pink:['핑크 헤어','Pink hair','ピンクヘア'],red:['레드 헤어','Red hair','赤髪'],pony:['포니테일','Ponytail','ポニーテール'],
 rosy:['로지 메이크업','Rosy makeup','ローズメイク'],gloss:['글로시 립','Glossy lips','ツヤリップ'],
 airport:['공항','Airport','空港'],selfie:['셀카','Selfie','セルカ'],stage:['무대','Stage','ステージ'],pick:['내가 고른 컷','My pick','選んだカット']
} satisfies Record<string,[string,string,string]>
export type Scene={video:string;at:number}
export type Edit={tags:string[];note:string;scene?:Scene}
export type Filter={member:string;tags:string[]}
export type Book={schema:1;edits:Record<string,Edit>;combos:Filter[]}
export type Cut={key:string;member:MemberId;image?:string;backup?:string;movie?:string;position:string;tags:string[];caption:string;roll?:boolean}
export const emptyBook=():Book=>({schema:1,edits:{},combos:[]})
const validMember=(id:unknown):id is MemberId=>typeof id==='string'&&memberIndex.has(id as MemberId)
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const validTags=(v:unknown)=>Array.isArray(v)&&v.length<=24&&new Set(v).size===v.length&&v.every(tag=>typeof tag==='string'&&(Object.hasOwn(vocabulary,tag)||/^#[^\x00-\x1F]{1,28}$/u.test(tag)))
export const parseTime=(value:string)=>{
 if(!/^(?:\d{1,5}|\d{1,4}:[0-5]\d|\d{1,2}:[0-5]\d:[0-5]\d)$/.test(value))return null
 const n=value.split(':').reduce((acc,num)=>acc*60+Number(num),0)
 return n<86400?n:null
}
export const displayTime=(at:number)=>[Math.floor(at/60),at%60].map(n=>String(n).padStart(2,'0')).join(':')
export const validVideo=(id:unknown):id is string=>typeof id==='string'&&/^[\w-]{11}$/.test(id)
export const validKey=(key:string)=>/^S(?:0[1-9]|1\d|2[0-4])\/(?:photo|movie|objekt)\/[\w:.@-]{1,220}$/.test(key)
export function decodeBook(raw:string|null):Book|null{
 if(raw===null)return emptyBook()
 try{
  if(raw.length>3000000)return null
  const b:unknown=JSON.parse(raw)
  if(!obj(b)||b.schema!==1||!obj(b.edits)||Object.keys(b.edits).length>1800||!Array.isArray(b.combos)||b.combos.length>150)return null
  for(const [key,e] of Object.entries(b.edits)){
   if(!validKey(key)||!obj(e)||!validTags(e.tags)||typeof e.note!=='string'||e.note.length>320)return null
   const s=e.scene
   if(s!==undefined&&(!obj(s)||!validVideo(s.video)||!Number.isSafeInteger(s.at)||Number(s.at)<0||Number(s.at)>=86400))return null
  }
  if(!b.combos.every(x=>obj(x)&&(x.member===''||x.member==='four'||validMember(x.member))&&validTags(x.tags)&&Array.isArray(x.tags)&&x.tags.length))return null
  return b as Book
 }catch{return null}
}
export const sameCombo=(a:Filter,b:Filter)=>a.member===b.member&&a.tags.length===b.tags.length&&a.tags.every(x=>b.tags.includes(x))
export const flip=(items:string[],id:string)=>items.includes(id)?items.filter(v=>v!==id):[...items,id]
export const matching=(cut:Cut,filter:Filter,picks:MemberId[])=>{
 const scope=filter.member
 return (!scope||(scope==='four'?picks.includes(cut.member):cut.member===scope))&&filter.tags.every(t=>cut.tags.includes(t))
}
export const keyFor=(id:MemberId,n:number)=>id+'/photo/andless-reference-'+id.toLowerCase()+(n===1?'':'-'+n)

const hair:Partial<Record<MemberId,string[]>>={
 S01:['bangs'],S02:['black','long'],S03:['brown','long'],S04:['black','waves'],S05:['black','bangs'],S06:['brown','long'],
 S07:['red','long'],S08:['bangs'],S09:['black'],S10:['black','waves'],S11:['blonde','long'],S12:['black','bangs'],
 S13:['brown','long'],S14:['black','long'],S15:['long'],S16:['black'],S17:['black','bangs'],S18:['black','long'],
 S19:['bangs'],S20:['blonde','braids'],S21:['black','long'],S22:['black','pony'],S23:['brown','long'],S24:['black','long']
}
const focus:Record<string,string>={
 'S02-1':'50% 14%','S04-2':'50% 8%','S04-1':'50% 8%','S05-1':'50% 0%',
 'S08-3':'50% 0%','S14-2':'50% 8%','S15-2':'50% 18%','S16-2':'50% 18%',
 'S17-3':'50% 14%','S18-2':'50% 2%','S19-2':'45% 0%','S20-1':'50% 10%',
 'S21-3':'14% 30%','S21-1':'50% 0%','S22-1':'50% 10%','S23-2':'63% 45%','S20-2':'50% 20%','S12-2':'61% 50%','S10-2':'48% 50%'}
export const concept:Cut[]=members.flatMap(m=>[2,3,1].map(n=>({
 key:keyFor(m.id,n),member:m.id,image:albumPortrait(m,n,true),backup:albumPortrait(m,n),
 position:focus[m.id+'-'+n]??focusPoint(m,n)+' 40%',tags:[...hair[m.id]??[],'white'],caption:'Andless  0'+n
})))
export function archiveCuts(photos:Photo[],cards:Objekt[],videos:Video[],ids:string[],legacy:Record<string,string>,book:Book){
 const extras=new Map<string,Cut>()
 const demand=new Set([...Object.keys(legacy),...Object.keys(book.edits)])
 for(const c of concept)demand.delete(c.key)
 const keep=new Set(ids)
 const add=(row:Photo|Video|Objekt,kind:string)=>{
  if(row.unavailable)return
  const saved=kind==='photo'&&keep.has(row.id)
  if(!saved&&!demand.size)return
  const owner=saved&&row.members.length!==1?undefined:row.members[0]
  for(const member of row.members){
   const key=member+'/'+kind+'/'+row.id
   if(!validKey(key)||!validMember(member)||(!(saved&&member===owner)&&!demand.has(key)))continue
   demand.delete(key)
   if(extras.has(key))continue
   extras.set(key,{key,member,position:'center',caption:row.title,tags:[],roll:saved,
    ...(row.kind==='photo'||row.kind==='objekt'?{image:row.image,backup:row.high||row.original}:{movie:row.id})})
  }
 }
 if(keep.size||demand.size)for(const p of photos)add(p,'photo')
 if(demand.size)for(const c of cards)add(c,'objekt')
 if(demand.size)for(const v of videos)add(v,'movie')
 return extras
}
export function combineCuts(legacy:Record<string,string>,book:Book,extras:Map<string,Cut>){
 const entries=new Map(extras)
 for(const c of concept)entries.set(c.key,{...c,roll:extras.get(c.key)?.roll})
 return [...entries.values()].map(c=>{
  const previous=legacy[c.key]
  return {...c,tags:[...new Set([...(book.edits[c.key]?.tags??c.tags),...(previous?[previous]:[])])]}
 })
}
