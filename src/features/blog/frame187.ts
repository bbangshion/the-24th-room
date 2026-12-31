import {useSyncExternalStore} from 'react'
import {blogImage} from '../../data/officialBlog'
export interface Mark {post:string;at:number;url:string;title:string;key?:string}
const prefix='wav.os.9.blog187.'
const changed='blog187:change'
export function validMark(value:unknown):value is Mark{
  const m=value as Mark
  return !!m&&typeof m.post==='string'&&/^\d{1,16}$/.test(m.post)&&Number.isSafeInteger(m.at)&&m.at>=1&&m.at<=2000&&
    (m.key===undefined||typeof m.key==='string'&&/^[\w.-]{1,180}$/.test(m.key))&&
    typeof m.title==='string'&&m.title.length<=400&&blogImage(m.url)
}
export function sameImage(a:string,b:string){return a.split('?')[0]===b.split('?')[0]}
export function isMark(a:Mark|undefined,b:Mark){
  return !!a&&a.post===b.post&&sameImage(a.url,b.url)
}
function subscribe(fn:()=>void){
  const refresh=(e:StorageEvent)=>{if(!e.key||e.key.startsWith(prefix))fn()}
  window.addEventListener('storage',refresh)
  window.addEventListener(changed,fn)
  return ()=>{window.removeEventListener('storage',refresh);window.removeEventListener(changed,fn)}
}
function raw(key:string){
  try{return localStorage.getItem(prefix+key)||''}catch{return ''}
}
function read(value:string):Mark[]{
  try{
    const entries=JSON.parse(value)
    return Array.isArray(entries)?entries.filter(validMark):[]
  }catch{return []}
}
type Slot='frame'|'picks'|'history'
export function useMarks(key:Slot){
  const text=useSyncExternalStore(subscribe,()=>raw(key))
  return read(text)
}
export function saveMark(key:Slot,m:Mark){
  if(!validMark(m))return false
  const current=read(raw(key))
  const found=current.some(x=>isMark(x,m))
  let next:Mark[]
  if(key==='history')next=[m,...current.filter(x=>x.post!==m.post)].slice(0,200)
  else if(key==='frame')next=found?[]:[m]
  else next=found?current.filter(x=>!isMark(x,m)):[m,...current]
  try{
    const value=JSON.stringify(next)
    if(raw(key)!==value){
      localStorage.setItem(prefix+key,value)
      window.dispatchEvent(new Event(changed))
    }
    return true
  }catch{return false}
}
