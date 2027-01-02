import {useEffect,useState} from 'react'
import {asset} from '../../data/DataSyncService'
import {memberIndex} from '../../data/catalog'
import type {MemberId} from '../../data/model'
import {validDay} from '../../app/dates'

export const playlist223='PLNvNnMPXeHEDrG9RFLGoyNcDnXBsqLS2V'
export const source223='https://www.youtube.com/playlist?list='+playlist223
export type Episode223={id:string;title:string;day:string;label:string;publishedAt:string;hosts:MemberId[];guests:MemberId[];voices:MemberId[];joined?:MemberId[]}
export const cast223=(ep:Episode223)=>[...ep.hosts,...ep.guests,...ep.voices]

function valid(x:unknown):x is Episode223{
 if(!x||typeof x!=='object')return false
 const e=x as Episode223
 if(typeof e.id!=='string'||!/^[A-Za-z0-9_-]{11}$/.test(e.id)||typeof e.title!=='string'||!e.title.trim()||e.title.length>300||
    typeof e.label!=='string'||e.label.length>170||!(e.day===''||validDay(e.day))||
    typeof e.publishedAt!=='string'||!Number.isFinite(Date.parse(e.publishedAt))||!validDay(e.publishedAt.slice(0,10)))return false
 if(![e.hosts,e.guests,e.voices].every(g=>Array.isArray(g)&&g.length<=24&&g.every(id=>memberIndex.has(id))))return false
 if(e.joined!==undefined&&(!Array.isArray(e.joined)||e.joined.length>24||!e.joined.every(id=>e.guests.includes(id))))return false
 const ids=cast223(e)
 return ids.length>0&&new Set(ids).size===ids.length
}
export function readReplays223(data:unknown){
 const f=data as {schema:number;playlist:string;items:unknown[]}
 if(f?.schema!==1||f.playlist!==playlist223||!Array.isArray(f.items)||f.items.length>50)throw Error('Invalid playlist')
 const unique=new Map<string,Episode223>()
 for(const e of f.items)if(valid(e)&&!unique.has(e.id))unique.set(e.id,e)
 if(f.items.length&&!unique.size)throw Error('No verified participants')
 return [...unique.values()].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt))
}

type View={items:Episode223[];error:boolean;busy:boolean}
let saved:Episode223[]=[]
let next=0
let pending:Promise<Episode223[]>|undefined
async function latest(){
 if(!pending){
  const abort=new AbortController()
  const cancel=window.setTimeout(()=>abort.abort(),9000)
  pending=fetch(asset('data/cosmo-replay223.json'),{signal:abort.signal,cache:'no-store',credentials:'omit',redirect:'error'})
    .then(async res=>{
      if(!res.ok)throw Error('Replay data unavailable')
      saved=readReplays223(await res.json())
      next=Date.now()+3*60000
      return saved
    }).finally(()=>{window.clearTimeout(cancel);pending=undefined})
 }
 return pending
}
export function useReplays223(){
 const [view,set]=useState<View>(()=>({items:saved,busy:!saved.length,error:false}))
 const [version,tick]=useState(0)
 useEffect(()=>{
  let active=true
  const load=async()=>{
   if(document.hidden||!active)return
   if(Date.now()<next){set({items:saved,busy:false,error:false});return}
   set(prev=>({...prev,busy:true}))
   try{const items=await latest();if(active)set({items,busy:false,error:false})}
   catch{if(active)set({items:saved,busy:false,error:true})}
  }
  const timer=window.setInterval(load,3*60000)
  document.addEventListener('visibilitychange',load)
  void load()
  return ()=>{active=false;window.clearInterval(timer);document.removeEventListener('visibilitychange',load)}
 },[version])
 return {...view,retry:()=>{next=0;tick(v=>v+1)}}
}
