import {useSyncExternalStore} from 'react'
export type Copy164={title:string;order:string[];page:number;bound:boolean;opened:boolean;touched:number}
export type Cabinet=Record<string,Copy164>
export const shelfKey='wav16.monthly.shelf.1'
export const copyPattern=/^20\d\d-(0[1-9]|1[0-2])\.S(0[1-9]|1\d|2[0-4])$/
const validId=(s:string)=>typeof s==='string'&&/^[\w-]{1,155}$/.test(s)
export function readCabinet(x:Cabinet):Cabinet{
  if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length>1800)throw Error('Shelf')
  const out:Cabinet={}
  for(const [key,row] of Object.entries(x)){
    if(!copyPattern.test(key)||!row||typeof row.title!=='string'||row.title.length>36||
      !Array.isArray(row.order)||row.order.length>16||!row.order.every(validId)||new Set(row.order).size!==row.order.length||
      !Number.isInteger(row.page)||row.page<0||row.page>=16||typeof row.opened!=='boolean'||typeof row.bound!=='boolean'||
      !Number.isSafeInteger(row.touched)||row.touched<0)throw Error('Issue')
    const {title,order,page,bound,opened,touched}=row
    out[key]={title,order,page,bound,opened,touched}
  }
  return out
}
export function mergeShelf(a:Cabinet,b:Cabinet){
  const out={...a}
  for(const [key,row] of Object.entries(b)){
    const cur=out[key]
    out[key]=cur?{...(cur.touched>=row.touched?cur:row),bound:cur.bound||row.bound,opened:cur.opened||row.opened}:row
  }
  return out
}
let cache:Cabinet|undefined
let failed=false
export function cabinet(){
  if(!cache){
    try{cache=readCabinet(JSON.parse(localStorage.getItem(shelfKey)||'{}'))}catch{cache={}}
  }
  return cache
}
const changes=new Set<()=>void>()
function reload(e:StorageEvent){if(e.key===null||e.key===shelfKey){cache=undefined;failed=false;changes.forEach(f=>f())}}
function subscribe(f:()=>void){
  if(!changes.size){window.addEventListener('storage',reload);if(!failed)cache=undefined}
  changes.add(f)
  return ()=>{changes.delete(f);if(!changes.size)window.removeEventListener('storage',reload)}
}
export function useCabinet(){return useSyncExternalStore(subscribe,cabinet,cabinet)}
export const temporaryCopy=()=>failed
export function annotate(key:string,patch:Partial<Copy164>){
  if(!copyPattern.test(key))return false
  const prev=cabinet()
  const row=prev[key]??{page:0,bound:false,opened:false,order:[],title:'',touched:0}
  const next={...prev,[key]:{...row,...patch,touched:Date.now()}}
  try{cache=readCabinet(next)}catch{return false}
  try{localStorage.setItem(shelfKey,JSON.stringify(cache));failed=false}catch{failed=true}
  changes.forEach(f=>f())
  return !failed
}
