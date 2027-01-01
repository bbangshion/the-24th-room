// Standalone tripleS public ledger. No user profile, wallet, vote choices or API keys in the file.
import {syncFinals191} from './lib/finals191.mjs'
import { readFile, rename, writeFile, appendFile } from 'node:fs/promises'
import { gravityAddress, hex181, word181, time181, unit181, safe181, rpc181, read181 } from '../src/features/live/base181.ts'
import { pulseJson } from '../src/data/pulseSources.ts'
import { casts181, result181 } from '../src/features/gravity/chain181.ts'
import { baseTable182, creation182 } from '../src/features/gravity/direct182.ts'
import { slotMs } from '../src/features/gravity/tally181.ts'

const path='public/data/gravity-base.json',day=86400000,firstBlock=67373256
const voted='0x0f066129e5902e103e22209fff5d12a79f07dc9ef7c78fe10ff64c741a20c8ec'
const topic=[voted,'0x'+word181(1)]
const blockAt=at=>Math.ceil((at-time181(0))/200)
const run=AbortSignal.timeout(220000)
const limit=()=>AbortSignal.any([run,AbortSignal.timeout(16000)])
const call=(fn,id,block)=>read181(gravityAddress,fn+word181(1)+word181(id),block,limit())
const headCount=async(id,block)=>unit181(await call('0xf65f9a7d',id,block))
const logs=(lo,hi,topics)=>rpc181('eth_getLogs',[{address:gravityAddress,topics,fromBlock:hex181(lo),toBlock:hex181(hi)}],limit(),4800000)
const ensure=q=>{if(!q)throw Error('Unverified Base data')}

async function candidates(id,block){
 // Only this explicit contract response is evidence that a poll did not exist.
 const params=[{to:gravityAddress,data:'0x7de14242'+word181(1)+word181(id)},hex181(block)]
 const raw=await pulseJson(await fetch('https://base-rpc.publicnode.com',{method:'POST',signal:limit(),redirect:'error',
  headers:{'content-type':'application/json'},body:JSON.stringify({id:1,jsonrpc:'2.0',method:'eth_call',params})}),190000)
 ensure(raw?.id===1&&raw.jsonrpc==='2.0')
 if(raw.error?.code===3&&/GravityV1: poll not exists/i.test(raw.error.message))return
 ensure(!raw.error&&typeof raw.result==='string'&&/^0x[a-f0-9]{192,}$/i.test(raw.result))
 return raw.result.slice(2)
}
async function locate(id,head,known){
 let hi=known||head,lo=known?hi-1:Math.max(firstBlock,head-432000*45)
 const [names,older]=await Promise.all([candidates(id,hi),candidates(id,lo)])
 ensure(names&&!older)
 while(hi-lo>1){
  const mid=Math.floor((hi+lo)/2),present=await candidates(id,mid)
  if(present){ensure(present===names);hi=mid}else lo=mid
 }
 const b=await rpc181('eth_getBlockByNumber',[hex181(hi),true],limit(),8400000)
 ensure(b?.number===hex181(hi)&&Array.isArray(b.transactions))
 const matches=b.transactions.flatMap(t=>{
  if(t.blockHash!==b.hash||typeof t.input!=='string'||!(t.to===gravityAddress||t.input.includes(gravityAddress.slice(2))))return []
  const x=creation182(t.input,id,hi,names)
  return x?[x]:[]
 })
 ensure(matches.length===1)
 return matches[0]
}
async function discover(head){
 // Observe confirmed votes. Do not publish future or privately staged polls.
 const hi=head,lo=Math.max(firstBlock,hi-10799)
 let events
 try{events=await logs(lo,hi,topic)}catch{events=await logs(hi-1499,hi,topic)}
 ensure(Array.isArray(events))
 const found=new Set()
 for(const ev of events){
  if(ev.removed!==false||ev.address!==gravityAddress||ev.topics?.length!==3||ev.topics[0]!==voted||ev.topics[1]!==topic[1])continue
  const id=unit181(ev.topics[2].slice(2))
  if(id>0&&id<100000000)found.add(id)
 }
 return [...found].reverse().slice(0,6)
}
async function tally(k,head){
 const {id,start,end,reading:old}=k
 const at=time181(head)
 const [votes,pending]=await Promise.all([headCount(id,head),at>=end?call('0xe25afda5',id,head).then(unit181):null])
 const revealed=pending===null?0:votes-pending
 ensure(at>=start&&votes>=(old?.votes||0)&&revealed>=(old?.revealed||0)&&head>(old?.block||0))
 const bars=old?old.bars.map(b=>({...b})):Array.from({length:Math.ceil((end-start)/slotMs)},()=>({n:0,c:0}))
 let como=old?.como||0,count=old?.votes||0
 const first=old?old.block+1:blockAt(start),last=Math.min(head,blockAt(end)-1)
 const ranges=[]
 if(count!==votes)for(let n=first;n<=last;n+=40000)ranges.push([n,Math.min(n+39999,last)])
 ensure(ranges.length<150)
 async function slice([lo,hi],depth=0){
  let raw
  try{
   raw=await logs(lo,hi,[...topic,'0x'+word181(id)])
   if(Array.isArray(raw)&&raw.length>4800)throw Error('Data limit')
  }
  catch(e){
   if(depth>=4||hi<=lo||run.aborted||!String(e).includes('limit'))throw e
   const mid=Math.floor((hi+lo)/2)
   await slice([lo,mid],depth+1)
   return slice([mid+1,hi],depth+1)
  }
  for(const ev of casts181(raw,k,lo,hi)){
   const b=bars[Math.floor((time181(ev.block)-start)/slotMs)]
   b.n++;b.c+=ev.amount;count++;como+=ev.amount
  }
 }
 for(let i=0;i<ranges.length;i+=3)await Promise.all(ranges.slice(i,i+3).map(r=>slice(r)))
 ensure(count===votes)
 const complete=!!votes&&revealed===votes
 let results
 if(revealed>0){
  const [a,b]=await Promise.all([call('0x7de14242',id,head),call('0x28833187',id,head)])
  results=result181(a,b,[])
  const total=results.reduce((s,r)=>s+r.amount,0)
  ensure(total<=como&&(!complete||total===como))
 }
 const reading={id,start,end,at,block:head,votes,como,revealed,bars,complete,...(results?{results}:{})}
 ensure(baseTable182({schema:1,items:[{...k,reading}]}).length===1)
 return reading
}
async function refresh(){
 const now=Date.now()
 const file=await readFile(path,'utf8').catch(e=>{if(e.code!=='ENOENT')throw e;return ''})
 const old=file?JSON.parse(file):{schema:1,items:[]}
 const list=baseTable182(old,now)
 ensure(old.schema===1&&list.length===old.items.length)
 const {block}=await safe181(limit(),now)
 const recent=list.filter(s=>s.end>=now-14*day)
 const keys=new Map(recent.map(s=>[s.id,s]))
 // Historic block coordinates are public starting points, never stored results.
 const bootstrap=[[305,77115856],[304,76813622]].filter(([id,h])=>block-h<432000*17&&block>=h)
 let ids=[]
 try{ids=await discover(block)}catch{console.warn('New round scan delayed')}
 for(const id of [...new Set([...ids,...bootstrap.map(x=>x[0])])]){
  if(keys.has(id)||run.aborted)continue
  try{
   const meta=await locate(id,block,bootstrap.find(x=>x[0]===id)?.[1])
   if(meta.start<=time181(block)&&meta.end>now-14*day)keys.set(id,meta)
  }catch{console.warn('Round metadata unavailable',id)}
 }
 const sorted=[...keys.values()].sort((a,b)=>b.start-a.start).slice(0,12)
 for(const k of sorted){
  const old=k.reading
  const crossed=old&&old.at<k.end&&time181(block)>=k.end
  if(run.aborted||old?.complete||old&&!crossed&&time181(block)-old.at<720000)continue
  try{
   const r=await tally(k,block)
   if(!old||old.votes!==r.votes||old.revealed!==r.revealed||old.at<k.end&&r.at>=k.end)k.reading=r
  }catch{console.warn('Retaining last checked round',k.id)}
 }
 const items=sorted.filter(k=>k.reading)
 if(!items.length)return false
 const next=JSON.stringify({schema:1,items})+'\n'
 console.log('Base public totals',items.map(k=>[k.id,k.reading.votes,k.reading.como,k.reading.complete]))
 if(next===file)return false
 await writeFile(path+'.next',next)
 await rename(path+'.next',path)
 return true
}
const refreshed=await refresh().catch(()=>{console.warn('Base unavailable · retaining previous file');return false})
const changed=await syncFinals191()||refreshed
console.log('changed='+changed)
if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,'changed='+changed+'\n')
