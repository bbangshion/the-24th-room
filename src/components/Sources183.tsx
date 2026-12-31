import {createContext,useContext,useEffect,useState,useSyncExternalStore,type ReactNode} from 'react'
import {lazy,Suspense} from 'react'
import {wording} from '../i18n/wording.js'
const Links=lazy(()=>import('./CreditLinks183'))

export type Ref183={url:string;label:string;group:string}
function collect(){
 const refs=new Set<Ref183>(),listeners=new Set<()=>void>()
 let current:Ref183[]=[]
 let queued=false
 function update(){
  if(queued)return
  queued=true
  queueMicrotask(()=>{
   queued=false
   current=Array.from(new Map(Array.from(refs,r=>[r.url,r])).values())
   listeners.forEach(f=>f())
  })
 }
 return {
  add(r:Ref183){refs.add(r);update();return ()=>{refs.delete(r);update()}},
  read:()=>current,
  listen(f:()=>void){listeners.add(f);return ()=>{listeners.delete(f)}}
 }
}
const page=collect()
const Shelf=createContext(page)
export function Source183({url,label,group}:{url?:string;label:string;group:string}){
 const shelf=useContext(Shelf)
 useEffect(()=>{
  if(!url||!/^https?:\/\//i.test(url)||url.length>2048)return
  try{
   const parsed=new URL(url)
   if(parsed.username||parsed.password)return
   return shelf.add({url:parsed.href,label:wording(label),group})
  }catch{return}
 },[shelf,url,label,group])
 return null
}

export function Credits183({bottom=false,always=false}:{bottom?:boolean;always?:boolean}){
 const shelf=useContext(Shelf)
 const refs=useSyncExternalStore(shelf.listen,shelf.read,shelf.read)
 if(!refs.length&&!always)return null
 return <Suspense fallback={null}><Links bottom={bottom} always={always} refs={refs}/></Suspense>
}

// Modal and HAUS sheets sit above an inert page. Keep the links reachable at their own bottom.
export function SourceArea183({children,always=false}:{children:ReactNode;always?:boolean}){
 const [shelf]=useState(collect)
 return <Shelf.Provider value={shelf}>{children}<Credits183 always={always}/></Shelf.Provider>
}
