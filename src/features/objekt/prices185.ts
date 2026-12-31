import {request185} from './holdings184.ts'
export const windows185=['7d','30d','90d'] as const
export type Window185=typeof windows185[number]
export type Tick185={date:string;floorUsd:number;medianUsd:number;listingCount:number}
const valid=(v:unknown):v is number=>typeof v==='number'&&v>=0&&Number.isFinite(v)
const count=(v:unknown):v is number=>valid(v)&&Number.isSafeInteger(v)
const dict=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
export function prices185(x:unknown,slug:string,range:Window185){
 if(!dict(x)||x.slug!==slug||x.range!==range||!dict(x.current)||!count(x.current.total)||!count(x.current.sellers)||
   typeof x.at!=='string'||!Number.isFinite(Date.parse(x.at))||!Array.isArray(x.points)||x.points.length>400)throw Error('market')
 const current=x.current
 const byDate=new Map<string,Tick185>()
 const end=Date.parse(x.at.slice(0,10)+'T00:00:00Z')
 for(const p of x.points){
  if(!dict(p)||typeof p.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(p.date)||
   !Number.isFinite(Date.parse(p.date))||!new Date(p.date).toISOString().startsWith(p.date)||
   !valid(p.floorUsd)||!valid(p.medianUsd)||!count(p.listingCount)||!p.listingCount||p.medianUsd<p.floorUsd)continue
  const t=Date.parse(p.date)
  if(t>end||t<=end-parseInt(range,10)*86400000)continue
  byDate.set(p.date,{date:p.date,floorUsd:p.floorUsd,medianUsd:p.medianUsd,listingCount:p.listingCount})
 }
 const points=[...byDate.values()].sort((a,b)=>a.date.localeCompare(b.date))
 return {at:x.at,points,total:x.current.total,sellers:x.current.sellers,
   floor:x.current.total&&valid(current.floorPrice)?current.floorPrice:null,
   median:x.current.total&&valid(current.medianPrice)?current.medianPrice:null}
}
export async function market185(base:string,slug:string,range:Window185,signal:AbortSignal){
 if(!/^[a-z0-9][a-z0-9-]{0,143}$/.test(slug)||!windows185.includes(range))throw Error('edition')
 return prices185(await request185(base,{slug,range},signal,128000),slug,range)
}
