import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type {Photo,Objekt,Video} from '../../data/model'

export type Pick17=Photo|Objekt|Video
export const wide=()=>matchMedia('(min-width: 1080px)').matches
export function side(item:Pick17,at=0,force=false){
 if(!wide()||(!force&&!document.documentElement.hasAttribute('data-side17')))return false
 window.dispatchEvent(new CustomEvent('wav:side17',{detail:{item,at}}))
 return true
}
export function toggleSide(){
 window.dispatchEvent(new CustomEvent('wav:side17',{detail:{toggle:true}}))
}
export function useSide(){
 const [on,update]=useState(()=>document.documentElement.hasAttribute('data-side17'))
 useEffect(()=>{
  const read=()=>update(document.documentElement.hasAttribute('data-side17'))
  window.addEventListener('wav:layout17',read)
  return ()=>window.removeEventListener('wav:layout17',read)
 },[])
 return on
}

// Persist only in the current browser history entry. New visits start clean.
export function restored<T>(key:string,initial:T):T{
 const saved=history.state?.wav17
 return saved?.url===location.href&&saved.key===key?saved.fields:initial
}
export function useReturn(key:string,fields:object,ready:boolean){
 const url=useRef(location.href)
 const snap=useRef(history.state?.wav17)
 const y=useRef<number>(snap.current?.key===key&&snap.current.url===url.current?snap.current.scroll||0:0)
 const data=useRef(fields)
 data.current=fields
 useLayoutEffect(()=>{
  let timer=0
  const write=()=>{
   if(location.href!==url.current)return
   try{history.replaceState({...history.state,wav17:{url:url.current,key,fields:data.current,scroll:y.current||scrollY}},'')}catch{/* Private window */}
  }
  const track=()=>{clearTimeout(timer);timer=window.setTimeout(write,125)}
  window.addEventListener('scroll',track,{passive:true})
  document.addEventListener('click',write,true)
  window.addEventListener('pagehide',write)
  return ()=>{clearTimeout(timer);window.removeEventListener('scroll',track);document.removeEventListener('click',write,true);window.removeEventListener('pagehide',write)}
 },[key])
 useLayoutEffect(()=>{
  if(location.href!==url.current)return
  if(ready&&y.current){
   const frame=requestAnimationFrame(()=>{window.scrollTo({top:y.current,behavior:'instant'});y.current=0})
   return ()=>cancelAnimationFrame(frame)
  }
  if(!ready&&y.current)return
  try{history.replaceState({...history.state,wav17:{url:url.current,key,fields,scroll:scrollY}},'')}catch{}
 },[key,JSON.stringify(fields),ready])
}
export const replayLink=(id='')=>'#/home/replay'+(id?'?video='+encodeURIComponent(id):'')
export type SavedQuery={url:string;label:string}
