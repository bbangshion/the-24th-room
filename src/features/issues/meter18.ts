import {useEffect,useSyncExternalStore} from 'react'
import {kstDay} from '../../app/dates'
export const meterKey='wav18.time',optKey='wav18.count'
export type Field18='song'|'video'|'haus'
export type Log18=Record<string,Record<Field18,number>>
export const blankTime=()=>({song:0,video:0,haus:0})
export function parseTime(v:unknown):Log18{
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length>120)throw Error('Invalid time log')
 const result:Log18={}
 for(const [period,m] of Object.entries(v)){
  if(!/^20\d\d-(0[1-9]|1[012])$/.test(period)||!m||typeof m!=='object')throw Error('Invalid date')
  const row=blankTime()
  for(const k of Object.keys(row) as Field18[]){
   if(!Number.isSafeInteger(m[k])||m[k]<0||m[k]>Number.MAX_SAFE_INTEGER/1000)throw Error('Duration')
   row[k]=m[k]
  }
  result[period]=row
 }
 return result
}
export function readTime(){
 try{return parseTime(JSON.parse(localStorage.getItem(meterKey)||'{}'))}catch{return {} as Log18}
}
export function sumTime(store:Log18,period:string){
 let present=false
 const total=blankTime()
 for(const [date,row] of Object.entries(store))if(date.startsWith(period)){
  present=true
  for(const k of Object.keys(total) as Field18[])total[k]+=row[k]
 }
 return present?total:undefined
}
const enabled=()=>{try{return localStorage.getItem(optKey)==='1'}catch{return false}}
function subscribe(fn:()=>void){
 window.addEventListener('storage',fn);window.addEventListener('wav:meter',fn)
 return ()=>{window.removeEventListener('storage',fn);window.removeEventListener('wav:meter',fn)}
}
export function useEnabled(){return useSyncExternalStore(subscribe,enabled,()=>false)}
export function toggleTime(on:boolean){
 try{
  window.dispatchEvent(new Event('wav:flush'))
  localStorage.setItem(optKey,on?'1':'0');window.dispatchEvent(new Event('wav:meter'));return true
 }catch{return false}
}
// One clock per visible surface, independent of the number of camera iframes.
export function useMeter(field:Field18,active:boolean){
 const on=useEnabled()
 useEffect(()=>{
  if(!on||!active)return
  let start=document.hidden?null:performance.now()
  let period=kstDay().slice(0,7)
  function flush(){
   const at=performance.now(),ms=start===null?0:Math.round(at-start)
   start=document.hidden?null:at
   if(ms>0&&ms<90000){
    try{
     const log=parseTime(JSON.parse(localStorage.getItem(meterKey)||'{}'))
     const m=log[period]??=blankTime()
     m[field]+=ms
     localStorage.setItem(meterKey,JSON.stringify(log))
    }catch{/* Do not overwrite an unreadable log. */}
   }
   period=kstDay().slice(0,7)
  }
  const timer=window.setInterval(flush,15000)
  const hide=()=>{flush();start=null}
  document.addEventListener('visibilitychange',flush)
  window.addEventListener('wav:flush',flush);window.addEventListener('pagehide',hide);window.addEventListener('pageshow',flush)
  return ()=>{flush();clearInterval(timer);document.removeEventListener('visibilitychange',flush);window.removeEventListener('wav:flush',flush);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',flush)}
 },[on,active,field])
}
