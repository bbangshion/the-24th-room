import type {Photo} from '../../data/model'
import {fromFeed} from '../../data/feedValidation'
import {useSyncExternalStore} from 'react'

const key='wav.os.9.photographs.1'
let cache:string[]=[]
let local:Photo[]=[]
function restore(raw:unknown){
 if(!Array.isArray(raw))return []
 return raw.flatMap(row=>{
   try{return fromFeed('archive',{schema:1,photos:[row],objekts:[]}).photos}catch{return []}
 })
}
let volatile=false
const listeners=new Set<()=>void>()
function refresh(){
 if(!volatile)try{
  const raw=JSON.parse(localStorage.getItem(key)??'[]')
  const entries=Array.isArray(raw)?raw:raw?.ids
  local=restore(raw?.local)
  if(Array.isArray(entries))cache=[...new Set(entries.filter((id):id is string=>typeof id==='string'&&id.length<220))]
 }catch{/* no persistent storage */}
 listeners.forEach(fn=>fn())
}
function onChange(event:StorageEvent){if(!event.key||event.key===key)refresh()}
function subscribe(fn:()=>void){
 if(!listeners.size){refresh();window.addEventListener('storage',onChange)}
 listeners.add(fn)
 return ()=>{listeners.delete(fn);if(!listeners.size)window.removeEventListener('storage',onChange)}
}
export function useRoll(){
 const ids=useSyncExternalStore(subscribe,()=>cache)
 return {ids,volatile,local}
}
export function keepPhoto(photo:Photo){
 const id=photo.sameAs||photo.id
 refresh()
 local=local.filter(r=>r.id!==id)
 if(!cache.includes(id)&&(photo.origin==='instagram-post'||photo.origin==='room-exhibit'||id.startsWith('blog187-')||/^\d+-\d+$/.test(id)))local.push(photo)
 cache=cache.includes(id)?cache.filter(x=>x!==id):[id,...cache]
 try{localStorage.setItem(key,JSON.stringify({ids:cache,local}));volatile=false}catch{volatile=true}
 listeners.forEach(fn=>fn())
}
