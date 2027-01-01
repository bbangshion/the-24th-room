// Public aggregates only. The browser never imports voter profiles or individual rankings.
export const slotMs=1_800_000
export const baseSince=Date.parse('2026-12-07T01:42:45Z')
export type Round={id:string;start?:string;end?:string;choices:readonly {title:string;chainId?:string}[]}
export type Window181={id:number;start:number;end:number}
export type Slot181={n:number;c:number}
export type Snapshot181=Window181 & {at:number;votes:number;como:number;revealed:number;bars:Slot181[];clockStart?:number}
export type Reading181=Window181 & {at:number;votes:number;revealed:number;block:number;como?:number;bars?:Slot181[];results?:{name:string;amount:number}[];complete:boolean}
export function count181(n:unknown):n is number{return typeof n==='number'&&Number.isSafeInteger(n)&&n>=0}
export function round181(p:Round):Window181|undefined{
 const id=Number(/^cosmo-poll-([1-9]\d{0,7})$/.exec(p.id)?.[1]),start=Date.parse(p.start||''),end=Date.parse(p.end||'')
 if(id&&start>=baseSince&&end>start&&end-start<=31*86400000)return {id,start,end}
}
export function same181(v:Window181,w:Window181){return v.id===w.id&&v.start===w.start&&v.end===w.end}
export const record181=(x:unknown):x is Record<string,unknown>=>typeof x==='object'&&x!==null&&!Array.isArray(x)
export function isSnapshot181(x:unknown,k:Window181,now:number):x is Snapshot181{
 if(!record181(x)||x.id!==k.id||k.start!==x.start||k.end!==x.end||!count181(x.at)||x.at<k.start||x.at>now+30000||
  !count181(x.votes)||!count181(x.como)||x.votes>x.como||!count181(x.revealed)||x.revealed>x.votes||
  !Array.isArray(x.bars))return false
 // Some public charts use UTC :00/:30 boundaries even when the poll opens at :20.
 // Those bins can corroborate totals but cannot seed an elapsed-time Base series.
 const clock=x.clockStart
 if(clock!==undefined&&(!count181(clock)||clock!==Math.floor(k.start/slotMs)*slotMs||
    clock>=k.start||'block' in x||x.at<k.end&&x.revealed>0))return false
 if(x.bars.length!==Math.ceil((k.end-(clock??k.start))/slotMs))return false
 let votes=0,como=0,index=0
 for(const b of x.bars){
  if(!record181(b)||!count181(b.n)||!count181(b.c)||b.n>b.c||(!b.n&&b.c!==0))return false
  if(clock!==undefined&&b.n&&clock+index*slotMs>x.at)return false
  votes+=b.n;como+=b.c;index++
 }
 return votes===x.votes&&como===x.como
}
export function aggregate181(raw:unknown,k:Window181,at:number):Snapshot181|undefined{
 if(!record181(raw)||typeof raw.startDate!=='string'||typeof raw.endDate!=='string'||Date.parse(raw.startDate)!==k.start||Date.parse(raw.endDate)!==k.end||
 !Array.isArray(raw.chartData)||!raw.chartData.length||raw.chartData.length>1489)return
 const first=raw.chartData[0]
 if(!record181(first)||typeof first.timestamp!=='string')return
 const origin=Date.parse(first.timestamp)
 if(origin!==k.start&&origin!==Math.floor(k.start/slotMs)*slotMs)return
 const bars=raw.chartData.map((b,i)=>record181(b)&&typeof b.timestamp==='string'&&Date.parse(b.timestamp)===origin+i*slotMs?
   {n:b.voteCount,c:b.totalTokenAmount}:null)
 const s={id:k.id,start:k.start,end:k.end,at,votes:raw.totalVoteCount,como:raw.totalComoCount,revealed:raw.revealedVoteCount,bars,...(origin===k.start?{}:{clockStart:origin})}
 return isSnapshot181(s,k,at)?s:undefined
}
export function newer181(next:Reading181,old?:Reading181){
 return !old||!same181(next,old)||(next.block>=old.block&&next.at>=old.at&&next.votes>=old.votes&&next.revealed>=old.revealed&&
  (old.como===undefined||next.como===undefined||next.como>=old.como)&&(!old.complete||next.complete))
}
export const key181=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')
export function labels181(names:string[],choices:Round['choices']){
 // List order in a final COSMO result is often rank order. Only join candidates by a unique ID.
 const keys=names.map(key181)
 if(!keys.length||keys.some(x=>!x)||new Set(keys).size!==keys.length)throw Error('Invalid choice keys')
 const byKey=new Map<string,string|null>()
 for(const c of choices){
  const k=key181(c.chainId||c.title)
  byKey.set(k,byKey.has(k)?null:c.title)
 }
 return names.map((x,i)=>byKey.get(keys[i])||x)
}
export function rank181(rows:{name:string;amount:number}[]){
 const sorted=rows.slice().sort((a,b)=>b.amount-a.amount)
 let rank=0
 return sorted.map((r,i)=>{if(!i||r.amount!==sorted[i-1].amount)rank=i+1;return {...r,rank}})
}
