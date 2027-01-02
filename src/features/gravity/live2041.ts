import type {GravityRecord} from '../../data/competitions.ts'
import type {Event203} from './relation203.ts'
import {count181,round181,slotMs,type Reading181,type Snapshot181} from './tally181.ts'

// The existing query covers 450 blocks, or 90 seconds. No voter information is retained.
export const blocks2041=450
type Gap={from:number;to:number}
export type Scan2041={ids:number[];at:number;gap?:Gap;failed?:boolean;paused?:boolean}
export const empty2041=():Scan2041=>({at:0,ids:[]})
export function scanned2041(prev:Scan2041,at:number,ids:number[]):Scan2041{
 if(!count181(at)||!at||prev.at>at)return {...prev,failed:true}
 const from=prev.at+200,to=at-(blocks2041-1)*200
 const gap=prev.at&&from<to?{from,to}:prev.gap
 return {ids:[...new Set(ids)],at,gap}
}
export function classify2041(rows:GravityRecord[],scan:Scan2041,now:number){
 const delayed=!!scan.failed||!!scan.paused||!!scan.at&&now-scan.at>120000
 const ids=new Set(delayed||!scan.at?[]:scan.ids)
 const windows=rows.flatMap(row=>row.polls.flatMap(p=>{
  const k=round181(p)
  if(!k)return []
  const observed=ids.has(k.id)&&scan.at>=k.start
  ids.delete(k.id)
  if(k.end<=now||k.start>now||k.end-k.start>3600000)return []
  return [{row,p,k,observed}]
 }))
 return {delayed,windows,unknown:[...ids]}
}

// The observation timestamp is when a change was noticed. The actual effective
// time is not known. A date-only revision does not close a roster interval.
export function history2041(current:Event203,events:Event203[]){
 if(!current.added.length&&!current.removed.length)return
 const start=Date.parse(current.at)
 const next=events.filter(c=>c.pollId===current.pollId&&(c.added.length||c.removed.length))
  .map(c=>Date.parse(c.at)).filter(n=>n>start).sort((a,b)=>a-b)[0]
 return {start,next}
}

export function trend2041(data:Snapshot181|Reading181){
 const origin='clockStart' in data&&data.clockStart!==undefined?data.clockStart:data.start
 const cut=Math.min(data.end,data.at)
 const rows=data.bars
 if(!rows?.length||!count181(cut)||!count181(origin)||cut<data.start||origin>data.start||
    origin!==data.start&&origin!==Math.floor(data.start/slotMs)*slotMs||
    rows.length!==Math.ceil((data.end-origin)/slotMs))return
 let votes=0,como=0
 for(const [i,row]of rows.entries()){
  if(!row||!count181(row.n)||!count181(row.c)||row.c<row.n||(!row.n&&row.c>0)||
      row.n>0&&origin+i*slotMs>cut)return
  votes+=row.n;como+=row.c
 }
 if(votes!==data.votes||como!==data.como||!count181(votes)||!count181(como))return
 const last=Math.min(rows.length-1,Math.floor((cut-origin)/slotMs))
 return {external:origin!==data.start,origin,cut,last,rows:rows.slice(0,last+1)}
}

export function total2041(tick?:Reading181,seed?:Snapshot181){
 // Preserve an independently observed total even if the direct vote count
 // could not be extended to a COMO reading. Never combine two timestamps.
 if(!tick)return seed
 if(!seed||tick.complete||seed.id!==tick.id||seed.start!==tick.start||seed.end!==tick.end)return tick
 if(seed.votes===tick.votes&&tick.como==null&&seed.revealed===tick.revealed)return seed
 if(seed.at>tick.at&&seed.votes>=tick.votes&&seed.revealed>=tick.revealed&&
   (tick.como==null||seed.como>=tick.como))return seed
 return tick
}
