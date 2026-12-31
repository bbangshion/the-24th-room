import {comoAddress,objektAddress,read181,rpc181,safe181,uint181,unit181,word181,time181} from '../live/base181.ts'

export const validHash=(v:string)=>/^0x[0-9a-f]{64}$/i.test(v)
export const validOwner=(v:string)=>/^0x(?!0{40}$)[a-f0-9]{40}$/i.test(v)
const transfer='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const spin='0xd3d5f29881ad87bb10c1100e2c709c9596de345f'
const addr=(v:unknown)=>{
 if(typeof v!=='string'||!/^0x0{24}[a-f0-9]{40}$/i.test(v))throw Error('Bad transfer')
 return ('0x'+v.slice(-40)).toLowerCase()
}
export type Move181={from:string;to:string;token:string}
export type Proof181={hash:string;block:number;at:number;moves:Move181[]}
export type Account181={owner:string;block:number;at:number;como:number;total:number}
export function proof181(input:unknown,hash:string,safe:number):Proof181{
 if(!validHash(hash)||!input||typeof input!=='object'||!('transactionHash' in input)||input.transactionHash!==hash.toLowerCase()||
   !('status' in input)||input.status!=='0x1'||!('blockNumber' in input)||!('logs' in input)||!Array.isArray(input.logs))throw Error('Missing receipt')
 const block=uint181(input.blockNumber)
 if(block>safe||block<67_373_256)throw Error('Outside confirmed Base history')
 const moves:Move181[]=[],seen=new Set<number>()
 for(const ev of input.logs){
  if(ev?.address?.toLowerCase()!==objektAddress||ev.topics?.[0]!==transfer)continue
  if(!Array.isArray(ev.topics)||ev.topics.length!==4||ev.removed!==false||ev.transactionHash!==input.transactionHash||
   uint181(ev.blockNumber)!==block||seen.has(uint181(ev.logIndex))||!validHash(ev.topics[3]))throw Error('Invalid transfer')
  seen.add(uint181(ev.logIndex))
  const from=addr(ev.topics[1]),to=addr(ev.topics[2])
  if(from===to||!validOwner(from)||!validOwner(to)||from===spin||to===spin)continue
  moves.push({from,to,token:BigInt(ev.topics[3]).toString()})
 }
 if(!moves.length)throw Error('No transfers')
 return {hash:input.transactionHash,at:time181(block),block,moves}
}
export async function checkProof181(text:string,signal:AbortSignal):Promise<Account181|Proof181>{
 const q=text.trim().toLowerCase()
 if(!validHash(q)&&!validOwner(q))throw Error('Invalid input')
 const {block,at}=await safe181(signal)
 if(validHash(q)){
  const raw=await rpc181('eth_getTransactionReceipt',[q],signal,2400000)
  return proof181(raw,q,block)
 }
 const encoded=q.slice(2).padStart(64,'0')
 const [a,b]=await Promise.all([
  read181(comoAddress,'0x00fdd58e'+encoded+word181(1),block,signal),
  read181(objektAddress,'0x70a08231'+encoded,block,signal)])
 return {owner:q,block,at,como:unit181(a),total:unit181(b)}
}
export type Slip181={at:number;give:string[];take:string[];hash:string;note:string;done:boolean}
export function slips181(x:unknown):Slip181[]{
 const ids=(v:unknown)=>Array.isArray(v)&&v.length<=24&&v.every(s=>typeof s==='string'&&/^[\w:-]{1,145}$/.test(s))
 return Array.isArray(x)?x.slice(0,40).filter(s=>s&&Number.isSafeInteger(s.at)&&s.at>0&&s.at<8640000000000000&&
  ids(s.give)&&ids(s.take)&&typeof s.hash==='string'&&(!s.hash||validHash(s.hash))&&typeof s.note==='string'&&s.note.length<=140&&typeof s.done==='boolean'):[]
}
