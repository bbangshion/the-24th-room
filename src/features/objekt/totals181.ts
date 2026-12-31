import type {Objekt} from '../../data/model'
import type {WavState} from '../../app/wavState'

export type Axis181='member'|'season'|'klass'
export type Summary181={label:string;total:number;owned:number;copies:number;wish:number;over:number}
const summary=(label:string):Summary181=>({label,total:0,owned:0,copies:0,wish:0,over:0})
export function progress181(items:readonly Pick<Objekt,'id'|'members'|'season'|'klass'>[],w:Pick<WavState,'owned'|'wish'|'copies'>,axis:Axis181){
 const all=summary('all'),groups=new Map<string,Summary181>()
 for(const card of items){
  const n=Object.hasOwn(w.owned,card.id)?w.copies?.[card.id]??1:0
  const add=(g:Summary181)=>{
   g.total++
   if(n){g.owned++;g.copies+=n;g.over+=n-1}
   else if(w.wish[card.id])g.wish++
  }
  add(all)
  const keys=axis==='member'?card.members:[card[axis]]
  for(const label of new Set(keys)){
   let g=groups.get(label)
   if(!g){g=summary(label);groups.set(label,g)}
   add(g)
  }
 }
 const rows=Array.from(groups.values())
 if(axis==='member')rows.sort((a,b)=>a.label.localeCompare(b.label))
 return {all,rows}
}
