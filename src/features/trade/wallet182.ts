import {hex181,objektAddress,read181,rpc181,time181,uint181,unit181} from '../live/base181.ts'
import {validOwner,validHash,type Account181} from './proof181.ts'

const event='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const spin='0xd3d5f29881ad87bb10c1100e2c709c9596de345f'
const zero='0x'+'0'.repeat(40)
const recent=36000 // Two hours at the block cadence checked in base181.
export const token182=(s:string)=>/^[1-9][0-9]{0,17}$/.test(s)
export type Flow182='mint'|'in'|'out'|'spin'|'burn'|'return'
export type Move182={block:number;index:number;token:string;hash:string;kind:Flow182;incoming:boolean}
export type History182={owner:string;first:number;last:number;before:number;after:number;events:Move182[]}
function account(input:unknown){
 if(typeof input!=='string'||!/^0x0{24}[0-9a-f]{40}$/i.test(input))throw Error('Address')
 return '0x'+input.slice(-40).toLowerCase()
}
export function page182(owner:string,first:number,last:number,initial:number,total:number,raw:unknown[]){
 if(!validOwner(owner)||owner!==owner.toLowerCase()||!Number.isSafeInteger(first)||first<67373256||
 !Number.isSafeInteger(last)||last<first||last-first>=recent||!Number.isSafeInteger(initial)||initial<0||
 !Number.isSafeInteger(total)||total<0||raw.length!==2)throw Error('Window')
 const seen=new Set<string>(),blocks=new Map<number,string>(),events:Move182[]=[]
 for(const [side,logs] of raw.entries()){
  if(!Array.isArray(logs)||logs.length>=4800)throw Error('Incomplete')
  for(const log of logs){
   const block=uint181(log?.blockNumber),index=uint181(log?.logIndex),id=block+'-'+index
   if(log.removed!==false||typeof log.address!=='string'||log.address.toLowerCase()!==objektAddress||
    block<first||block>last||typeof log.blockHash!=='string'||!validHash(log.blockHash)||
    blocks.has(block)&&blocks.get(block)!==log.blockHash||!Array.isArray(log.topics)||log.topics.length!==4||
    log.topics[0]!==event||typeof log.topics[3]!=='string'||!validHash(log.topics[3])||
    typeof log.transactionHash!=='string'||!validHash(log.transactionHash)||log.data!=='0x'||
    log.blockTimestampMs!=null&&uint181(log.blockTimestampMs)!==time181(block)||
    log.blockTimestamp!=null&&uint181(log.blockTimestamp)!==Math.floor(time181(block)/1000))throw Error('Event')
   const from=account(log.topics[1]),to=account(log.topics[2]),token=BigInt(log.topics[3]).toString()
   blocks.set(block,log.blockHash)
   if((side?from:to)!==owner||!token182(token))throw Error('Owner')
   if(from===to)continue
   if(seen.has(id))throw Error('Duplicate')
   seen.add(id)
   const kind=side===0?(from===zero?'mint':from===spin?'return':'in'):(to===zero?'burn':to===spin?'spin':'out')
   events.push({block,index,token,hash:log.transactionHash,kind,incoming:!side})
  }
 }
 const tokens=new Map<string,boolean>()
 let n=initial
 for(const row of events.sort((a,b)=>a.block-b.block||a.index-b.index)){
  n+=row.incoming?1:-1
  if(n<0||tokens.get(row.token)===row.incoming)throw Error('Order')
  tokens.set(row.token,row.incoming)
 }
 if(n!==total)throw Error('Balance delta')
 return {owner,first,last,before:initial,after:total,events:events.reverse()}
}
export function join182(newer:History182|undefined,older:History182){
 if(!newer)return older
 if(newer.owner!==older.owner||newer.first!==older.last+1||older.after!==newer.before)throw Error('History gap')
 const events=[...newer.events,...older.events]
 known182({...newer,events})
 return {...newer,events,before:older.before,first:older.first}
}
export function known182(data:History182){
 const seen=new Map<string,boolean>(),held=new Set<string>()
 for(const e of data.events){
  if(seen.get(e.token)===e.incoming)throw Error('Unpaired transfer')
  if(!seen.has(e.token)&&e.incoming)held.add(e.token)
  seen.set(e.token,e.incoming)
 }
 if(held.size>data.after)throw Error('Excess')
 return held
}
export async function history182(account:Account181,prior:History182|undefined,signal:AbortSignal,older=false){
 const {owner,block,total}=account,last=prior?prior.first-1:block,first=Math.max(67373256,last-recent+1)
 if(!validOwner(owner)||first>last||prior&&(prior.owner!==owner||prior.last!==block||prior.after!==total)||!older&&block-first>=recent*12)throw Error('Invalid window')
 const w=owner.slice(2).padStart(64,'0')
 const logs=(topics:(string|null)[])=>rpc181('eth_getLogs',[{address:objektAddress,fromBlock:hex181(first),toBlock:hex181(last),topics}],signal,4800000)
 const [start,inc,out]=await Promise.all([read181(objektAddress,'0x70a08231'+w,first-1,signal),logs([event,null,'0x'+w]),logs([event,'0x'+w])])
 const part=page182(owner,first,last,unit181(start),prior?prior.before:total,[inc,out])
 known182(part)
 return join182(prior,part)
}

export async function holds182(account181:Account181,token:string,signal:AbortSignal){
 if(!token182(token)||!validOwner(account181.owner))throw Error('Invalid')
 const id=BigInt(token).toString(16).padStart(64,'0')
 const value=account('0x'+await read181(objektAddress,'0x6352211e'+id,account181.block,signal))
 if(!validOwner(value))throw Error('Missing')
 return value===account181.owner
}
