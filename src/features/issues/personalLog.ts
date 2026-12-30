import { useSyncExternalStore } from 'react'
import { kstDay } from '../../app/dates'

export const logKey='wav16.months.device'
export type Counts=Record<string,number>
export type Month={photos:Counts;videos:Counts;people:Counts;rooms:Counts;note:string}
export type Volume={months:Record<string,Month>;notes:Record<string,string>;looks?:Record<string,string>}
export const emptyMonth=():Month=>({photos:{},videos:{},people:{},rooms:{},note:''})
export const emptyVolume=():Volume=>({months:{},notes:{}})
export const knownPeriod=(s:string)=>/^(?:20\d\d)(?:-(?:0[1-9]|1[012]))?$/.test(s)
const idPattern=/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/
function obj(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v)}
const cleanNote=(s:unknown)=>{if(typeof s!=='string'||s.length>180)throw Error('Note');return s}
const fields=['photos','videos','people','rooms'] as const
const cap={photos:640,videos:640,people:24,rooms:15}
function allowed(field:typeof fields[number],key:string){
  if(field==='people')return /^S(?:0[1-9]|1[0-9]|2[0-4])$/.test(key)
  if(field==='videos')return /^[\w-]{11}$/.test(key)
  return idPattern.test(key)&&!Object.hasOwn(Object.prototype,key)
}
export function validateVolume(o:unknown):Volume{
  if(!obj(o)||!obj(o.months)||!obj(o.notes)||Object.keys(o.months).length>60||Object.keys(o.notes).length>100)throw Error('Volume')
  const out=emptyVolume()
  for(const [period,content] of Object.entries(o.months)){
    if(!knownPeriod(period)||period.length!==7||!obj(content))throw Error('Period')
    const data=emptyMonth()
    data.note=cleanNote(content.note)
    for(const field of fields){
      const list=content[field]
      if(!obj(list)||Object.keys(list).length>cap[field])throw Error('Count')
      for(const [key,n] of Object.entries(list)){
        if(!allowed(field,key)||typeof n!=='number'||!Number.isSafeInteger(n)||n<1||n>1000000)throw Error('Entry')
        data[field][key]=n
      }
    }
    out.months[period]=data
  }
  for(const [p,s] of Object.entries(o.notes)){
    if(!knownPeriod(p)||p.length!==4)throw Error('Year')
    out.notes[p]=cleanNote(s)
  }
  if(o.looks!==undefined){
    if(!obj(o.looks)||Object.keys(o.looks).length>4500)throw Error('Looks')
    out.looks={}
    for(const [key,v] of Object.entries(o.looks)){
      if(!/^S(?:0[1-9]|1\d|2[0-4])\/(?:photo|objekt|movie)\/[\w:.@-]{1,200}$/.test(key)||
        typeof v!=='string'||!/^(pink|red|black|blonde|bangs|airport|selfie|stage|pick)$/.test(v))throw Error('Style')
      out.looks[key]=v
    }
  }
  return out
}
export function setLook(id:string,look:string){
  const prev=readVolume(),looks={...prev.looks}
  if(look)looks[id]=look
  else delete looks[id]
  try{return write(validateVolume({...prev,looks}))}catch{return false}
}
export function mergeVolumes(existing:Volume,other:Volume):Volume{
  const next=validateVolume(existing)
  for(const [p,v] of Object.entries(other.months)){
    const dst=next.months[p]??=emptyMonth()
    dst.note||=v.note
    for(const field of fields){
      for(const [id,value] of Object.entries(v[field]))dst[field][id]=Math.max(dst[field][id]||0,value)
    }
  }
  next.notes={...other.notes,...existing.notes}
  next.looks={...other.looks,...existing.looks}
  return validateVolume(next)
}
export function combine(volume:Volume,period:string){
  const sum=emptyMonth()
  for(const [month,v] of Object.entries(volume.months)){
    if(!month.startsWith(period))continue
    for(const field of fields)
      for(const [key,n] of Object.entries(v[field]))sum[field][key]=(sum[field][key]||0)+n
  }
  sum.note=period.length===4?volume.notes[period]||'':volume.months[period]?.note||''
  return sum
}
let cache=emptyVolume(),last:string|null|undefined
const listeners=new Set<()=>void>()
export function readVolume(){
  try{
    const raw=localStorage.getItem(logKey)
    if(raw!==last){cache=raw?validateVolume(JSON.parse(raw)):emptyVolume();last=raw}
  }catch{/* No activity is transmitted or recorded when storage is unavailable. */}
  return cache
}
function subscribe(fn:()=>void){
  listeners.add(fn)
  const notify=(e:StorageEvent)=>{if(!e.key||e.key===logKey)fn()}
  window.addEventListener('storage',notify)
  return ()=>{listeners.delete(fn);window.removeEventListener('storage',notify)}
}
export const useVolume=()=>useSyncExternalStore(subscribe,readVolume,readVolume)
function write(volume:Volume){
  try{
    const text=JSON.stringify(volume)
    localStorage.setItem(logKey,text)
    last=text;cache=volume
    listeners.forEach(fn=>fn())
    return true
  }catch{return false}
}
function editMonth(period:string,fn:(m:Month)=>void){
  const old=readVolume()
  const m=old.months[period]||emptyMonth()
  const data={...m,photos:{...m.photos},videos:{...m.videos},people:{...m.people},rooms:{...m.rooms}}
  fn(data)
  const months={...old.months,[period]:data}
  if(Object.keys(months).length>60)return false
  return write({...old,months})
}
export function saveLine(period:string,text:string){
  if(!knownPeriod(period)||text.length>180)return false
  const old=readVolume()
  return period.length===4?write({...old,notes:{...old.notes,[period]:text}}):editMonth(period,m=>{m.note=text})
}
let prior='',at=0
export function remember(field:'photos'|'videos'|'rooms',id:string,cast:readonly string[]=[]){
  const now=Date.now()
  if(!allowed(field,id)||prior===field+id&&now-at<1800)return
  prior=field+id;at=now
  editMonth(kstDay().slice(0,7),m=>{
    function bump(k:typeof fields[number],x:string){
      const list=m[k]
      if(!Object.hasOwn(list,x)&&Object.keys(list).length>=cap[k])return
      list[x]=Math.min(1000000,(list[x]||0)+1)
    }
    bump(field,id)
    if(cast.length===1&&allowed('people',cast[0]))bump('people',cast[0])
  })
}
