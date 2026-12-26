import {useEffect,useState} from 'react'

// Keep the current index while an input is being edited. A new feed, locale or
// tab invalidates it. Building a partial index must never produce partial hits.
export function useTextIndex<T>(rows:readonly T[], enabled:boolean, describe:(row:T)=>string, locale=''){
 type Result={rows:readonly T[],locale:string,describe:typeof describe,keys:string[]}
 const [ready,set]=useState<Result>()
 const current=ready?.rows===rows&&ready.locale===locale&&ready.describe===describe
 useEffect(()=>{
  if(!enabled||current)return
  const keys:string[]=[]
  let timer=0
  function step(){
   const end=performance.now()+5
   do{
    const stop=Math.min(rows.length,keys.length+32)
    while(keys.length<stop)keys.push(describe(rows[keys.length]))
   }while(keys.length<rows.length&&performance.now()<end)
   if(keys.length<rows.length)timer=window.setTimeout(step,0)
   else set({rows,locale,describe,keys})
  }
  timer=window.setTimeout(step,0)
  return ()=>window.clearTimeout(timer)
 },[rows,enabled,describe,locale,current])
 return current?ready.keys:undefined
}
