import {gravityAddress,hex181,read181,rpc181,safe181,time181,uint181,unit181,word181} from '../live/base181.ts'
import {count181,labels181,record181,same181,slotMs,type Reading181,type Round,type Slot181,type Snapshot181,type Window181} from './tally181.ts'

// Public Base Gravity ABI, tripleS COMO token 1. No wallet RPC or signing.
const voted='0x0f066129e5902e103e22209fff5d12a79f07dc9ef7c78fe10ff64c741a20c8ec'
const total='0xf65f9a7d',remaining='0xe25afda5',amounts='0x28833187',candidates='0x7de14242'
const query=(selector:string,id:number,block:number,signal:AbortSignal)=>read181(gravityAddress,selector+word181(1)+word181(id),block,signal)
const topics=(id:number)=>[voted,'0x'+word181(1),'0x'+word181(id)]
const word=(s:string,n:number)=>unit181(s.slice(64*n,64*n+64))
function lengthOf(s:string){
 const n=word(s,1)
 if(word(s,0)!==32||!n||n>256||s.length<64*(n+2))throw Error('Invalid poll list')
 return n
}
export function result181(a:string,b:string,choices:Round['choices']){
 const count=lengthOf(a)
 if(count!==lengthOf(b)||b.length!==64*(count+2))throw Error('Different choices')
 const names=Array.from({length:count},(_,i)=>{
  const offset=word(a,i+2)/32+2
  if(!Number.isInteger(offset)||offset<count+2)throw Error('Invalid offset')
  const size=word(a,offset)
  if(!size||size>180||a.length<64*(offset+1)+size*2)throw Error('Bad label')
  const raw=a.slice((offset+1)*64,(offset+1)*64+2*size)
  const name=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw.match(/../g)!,v=>parseInt(v,16)))
  if(/[\u0000-\u001f]/.test(name))throw Error('Bad label')
  return name
 })
 return labels181(names,choices).map((name,i)=>({name,amount:word(b,i+2)}))
}
export type Cast181={block:number;index:number;amount:number}
export function casts181(input:unknown,k:Window181,lo:number,hi:number){
 if(!Array.isArray(input)||input.length>4800)throw Error('Too many events')
 const ids=new Set<string>(),expected=topics(k.id),hashes=new Map<number,string>()
 return input.map((ev):Cast181=>{
  if(!record181(ev)||typeof ev.address!=='string'||ev.address.toLowerCase()!==gravityAddress||ev.removed!==false||
    !Array.isArray(ev.topics)||ev.topics.length!==3||ev.topics.some((v,i)=>v!==expected[i])||
    typeof ev.data!=='string'||!/^0x[a-f\d]{192}$/i.test(ev.data)||typeof ev.blockHash!=='string'||!/^0x[a-f\d]{64}$/i.test(ev.blockHash))throw Error('Bad event')
  const block=uint181(ev.blockNumber),index=uint181(ev.logIndex),amount=unit181(ev.data.slice(66,130)),at=time181(block),id=block+'-'+index
  if(block<lo||block>hi||!amount||ids.has(id)||at<k.start||at>=k.end||hashes.has(block)&&hashes.get(block)!==ev.blockHash||
    ev.blockTimestampMs!=null&&uint181(ev.blockTimestampMs)!==at||ev.blockTimestamp!=null&&uint181(ev.blockTimestamp)!==Math.floor(at/1000))throw Error('Unverified event')
  hashes.set(block,ev.blockHash);ids.add(id)
  return {block,index,amount}
 }).sort((a,b)=>a.block-b.block||a.index-b.index)
}
type Anchor=Pick<Reading181,'votes'|'bars'|'como'|'at'|'start'|'end'|'id'>
function empty(k:Window181):Anchor{return {...k,at:k.start,votes:0,como:0,bars:Array.from({length:Math.ceil((k.end-k.start)/slotMs)},()=>({n:0,c:0}))}}
export function extend181(anchor:Anchor,events:Cast181[],votes:number){
 if('clockStart' in anchor)throw Error('Clock-aligned bins cannot anchor a relative series')
 if(!anchor.bars||anchor.como==null||!count181(votes)||votes<anchor.votes||votes-anchor.votes>events.length)throw Error('Missing votes')
 const bars:Slot181[]=anchor.bars.map(x=>({...x}))
 let como=anchor.como
 // A server reading can end partway through a block. Append by ordinal, never by wall time.
 for(const e of events.slice(events.length-(votes-anchor.votes))){
  const b=bars[Math.floor((time181(e.block)-anchor.start)/slotMs)]
  if(!b||!count181(e.amount)||!e.amount)throw Error('Bad slot')
  b.n++;b.c+=e.amount;como+=e.amount
 }
 if(!count181(como)||bars.reduce((s,x)=>s+x.n,0)!==votes||bars.reduce((s,x)=>s+x.c,0)!==como)throw Error('Unbalanced sums')
 return {bars,como}
}
async function totals(k:Window181,votes:number,at:number,signal:AbortSignal,anchor:Anchor){
 if(anchor.votes===votes)return extend181(anchor,[],votes)
 if(votes-anchor.votes>4800)throw Error('Awaiting a fresher snapshot')
 const blockAt=(ms:number)=>Math.ceil((ms-time181(0))/200)
 const first=blockAt(k.start)
 let hi=Math.min(blockAt(at),blockAt(k.end)-1),events:Cast181[]=[]
 for(let part=0;hi>=first&&part<4;part++){
  // After the first reconciliation, only read blocks beyond the cached safe head.
  // A published aggregate has no block number. Overlap its timestamp to cover feed latency.
  const known=part===0&&'block' in anchor&&count181(anchor.block)&&anchor.block<hi?anchor.block:undefined
  const near=part===0&&anchor.votes>0?Math.min(hi-1500,blockAt(anchor.at-180000)):first
  const lo=Math.max(first,hi-39999,known!==undefined?known+1:near)
  const raw=await rpc181('eth_getLogs',[{address:gravityAddress,topics:topics(k.id),fromBlock:hex181(lo),toBlock:hex181(hi)}],signal,4900000)
  events=casts181(raw,k,lo,hi).concat(events)
  if(events.length>=votes-anchor.votes){
   const prefix=lo===first?0:known===lo-1?anchor.votes:unit181(await query(total,k.id,lo-1,signal))
   if(prefix+events.length!==votes)throw Error('Incomplete log range')
   return extend181(anchor,events,votes)
  }
  hi=lo-1
 }
 throw Error('Snapshot too old')
}
export async function poll181(k:Window181,options:Round['choices'],signal:AbortSignal,seed?:Snapshot181,previous?:Reading181,now=Date.now(),head?:{at:number;block:number}){
 const {at,block}=head??await safe181(signal,now)
 if(at<k.start)throw Error('Safe block predates start')
 const [n,left]=await Promise.all([query(total,k.id,block,signal),at>=k.end?query(remaining,k.id,block,signal):undefined])
 const votes=unit181(n),revealed=left===undefined?0:votes-unit181(left)
 if(!count181(revealed))throw Error('Bad count')
 const response:Reading181={...k,at,block,votes,revealed,complete:false}
 const anchor=[previous,seed].filter((x):x is Reading181|Snapshot181=>!!x&&!('clockStart' in x)&&same181(x,k)&&x.votes<=votes&&x.como!=null&&!!x.bars).sort((a,b)=>b.votes-a.votes)[0]||empty(k)
 if(revealed>0){
  const [a,b]=await Promise.all([query(candidates,k.id,block,signal),query(amounts,k.id,block,signal)])
  const results=result181(a,b,options),visible=results.reduce((acc,x)=>acc+x.amount,0)
  if(!count181(visible)||visible<revealed)throw Error('Invalid reveal')
  response.results=results
  if(revealed===votes){
   if(anchor.votes===votes&&anchor.como!==visible)throw Error('Conflicting totals')
   response.complete=true;response.como=visible
  }
 }
 if(!response.complete||anchor.votes===votes){
  try{
   const extension=await totals(k,votes,at,signal,anchor)
   if((response.results?.reduce((s,r)=>s+r.amount,0)??0)>extension.como)throw Error('Mismatched totals')
   Object.assign(response,extension)
  }catch{if(signal.aborted)throw signal.reason}
 }
 return response
}
