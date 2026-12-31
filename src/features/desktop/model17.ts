import type {Video} from '../../data/model'
export const videoId=(id:string)=>/^[\w-]{11}$/.test(id)
export type Cue17={key:string;name:string;ids:string[];at:number;main:string;title:string;offsets?:number[]}
export const number17=(n:unknown,lo=0,hi=86399)=>Number.isFinite(Number(n))?Math.max(lo,Math.min(hi,Number(n))):lo
export const clock17=(n:number)=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
export function link17(c:Cue17){
 const q=new URLSearchParams({video:c.main,cams:c.ids.join(','),at:String(c.at)})
 if(c.offsets?.length===c.ids.length)q.set('sync',c.offsets.map(offset17).join(','))
 return '#/home/replay?'+q
}
export function stages17(rows:Video[]){
 const groups=new Map<string,Video[]>()
 for(const v of rows){
  const b=v.broadcast
  if(!b?.show||!b.song||!v.date||v.unavailable||!videoId(v.id))continue
  const key=[v.date,b.show,b.song,b.edition].filter(Boolean).join(' · ')
  const set=groups.get(key)??[]
  if(!set.some(r=>r.id===v.id))set.push(v)
  groups.set(key,set)
 }
 const rank={stage:0,group:1,focus:2}
 return [...groups].sort(([a],[b])=>b.localeCompare(a)).map(([name,items])=>({
  name,items:items.sort((a,b)=>rank[a.broadcast!.cut]-rank[b.broadcast!.cut]||String(a.members[0]).localeCompare(String(b.members[0])))
 }))
}
export function firstCams(rows:Video[],preferred:string,ids:string[],favorites:string[]){
 const valid=(id:string|undefined):id is string=>!!id&&rows.some(v=>v.id===id)
 const choices=[...new Set(ids.filter(valid))].slice(0,4)
 if(choices.length)return choices
 const focus=rows.find(v=>v.broadcast?.cut==='focus'&&v.members.some(m=>favorites.includes(m)))||rows.find(v=>v.broadcast?.cut==='focus')
 return [...new Set([preferred,rows[0]?.id,focus?.id,rows[1]?.id].filter(valid))].slice(0,2)
}
export const offset17=(n:unknown)=>Math.round(number17(Number(n)||0,-120,120)*10)/10
export function playAt(base:number,offset:number){return number17(Math.round((base+offset)*10)/10)}
