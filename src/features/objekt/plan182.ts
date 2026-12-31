import type {Objekt} from '../../data/model'
import type {WavState} from '../../app/wavState'

export type PlanMode='line'|'solo'
export type Stock=Pick<WavState,'owned'|'wish'|'copies'>
export type Goal182={key:string;season:string;klass:string;label:string;cards:Objekt[];missing:Objekt[];copies:number;wishes:number}
export function group182(items:readonly Objekt[],w:Stock,mode:PlanMode,member:string,season:string) {
 const groups=new Map<string,Goal182>()
 for(const c of items){
  if(!c.serial||!c.season||!c.klass||season&&season!==c.season)continue
  if(mode==='solo'&&c.members.length!==1)continue
  const label=mode==='solo'?c.members[0]:c.serial
  const key=JSON.stringify([mode,c.season,c.klass,label])
  let row=groups.get(key)
  if(!row){row={key,season:c.season,klass:c.klass,label,cards:[],missing:[],copies:0,wishes:0};groups.set(key,row)}
  row.cards.push(c)
  if(w.owned[c.id])row.copies+=w.copies?.[c.id]||1
  else{row.missing.push(c);if(w.wish[c.id])row.wishes++}
 }
 // Filter whole sets. Filtering the cards before grouping would create false completions.
 const rows=[...groups.values()].filter(g=>g.cards.length>=2&&(!member||g.cards.some(c=>c.members.some(m=>m===member))))
 const state=(g:Goal182)=>g.missing.length===0?2:g.missing.length<g.cards.length?0:1
 return rows.sort(compare)
 function compare(a:Goal182,b:Goal182){
  return state(a)-state(b)||(state(a)===1?b.wishes-a.wishes:0)||a.missing.length-b.missing.length||
   b.wishes-a.wishes||b.cards.length-a.cards.length||a.key.localeCompare(b.key)
 }
}
export function picks182(g:Goal182,all:readonly Objekt[],w:Stock){
 const wants=[...g.missing].sort((a,b)=>Number(!!w.wish[b.id])-Number(!!w.wish[a.id])||a.id.localeCompare(b.id))
 const extras=all.filter(c=>w.owned[c.id]&&(w.copies?.[c.id]||1)>1)
 const priority=(c:Objekt)=>Number(g.season===c.season)*2+Number(g.klass===c.klass)
 extras.sort((a,b)=>priority(b)-priority(a)||(w.copies![b.id]-w.copies![a.id])||a.id.localeCompare(b.id))
 return {wants,extras}
}
// A draft is opt-in and never updates recorded quantities or the wish list.
export function draft182(ids:string[],others:string[],g:Goal182,all:readonly Objekt[],w:Stock){
 const {wants,extras}=picks182(g,all,w)
 const active=(pool:Objekt[],choice:string[])=>pool.filter(c=>choice.includes(c.id)).map(c=>c.id)
 const owned=active(extras,others),wish=active(wants,ids)
 if(!wish.length||owned.length>24||wish.length>24||owned.length!==others.length||wish.length!==ids.length)throw Error('Update picks')
 return {owned,wish}
}
