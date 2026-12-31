import {baseSince,count181,key181,isSnapshot181,record181,slotMs,type Slot181,type Window181,type Reading181} from './tally181.ts'
import {time181,unit181,word181} from '../live/base181.ts'
export type BaseReading=Reading181&{como:number;bars:Slot181[]}
export type Direct182=Window181&{title:string;created:number;reading?:BaseReading}

export function baseTable182(raw:unknown,now=Date.now()):Direct182[]{
 if(!record181(raw)||raw.schema!==1||!Array.isArray(raw.items)||raw.items.length>16)return []
 const ids=new Set<number>()
 const fresh=raw.items.filter((x):x is Direct182=>{
  if(!record181(x)||!count181(x.id)||!x.id||x.id>99999999||ids.has(x.id)||
    !count181(x.created)||!count181(x.start)||!count181(x.end)||x.start<baseSince||time181(x.created)>x.start||
    x.end<=x.start||x.end>x.start+31*86400000||typeof x.title!=='string'||!x.title.trim()||x.title.length>200||/[\u0000-\u001f<>]/.test(x.title))return false
  ids.add(x.id)
  const s=x.reading
  if(s===undefined)return true
  if(!record181(s)||!count181(s.block)||s.block<x.created||s.at!==time181(s.block)||typeof s.complete!=='boolean')return false
  const {complete,results}=s
  if(!isSnapshot181(s,{id:x.id,start:x.start,end:x.end},now))return false
  if((s.at<x.end&&s.revealed!==0)||complete!==(s.at>=x.end&&s.revealed===s.votes&&s.votes>0)||
    s.bars.some((b,i)=>b.n>0&&(b.c<b.n||s.start+i*slotMs>s.at)))return false
  if(!s.revealed)return results===undefined
  if(!Array.isArray(results)||!results.length||results.length>256||
    results.some(r=>!record181(r)||!count181(r.amount)||typeof r.name!=='string'||!r.name.trim()||r.name.length>180||/[\u0000-\u001f<>]/.test(r.name)))return false
  const names=results.map(row=>key181(row.name))
  if(names.some(n=>!n)||new Set(names).size!==names.length)return false
  const sum=results.reduce((v,r)=>v+r.amount,0)
  return sum>=s.revealed&&sum<=s.como&&(!complete||sum===s.como)
 })
 return fresh.sort((a,b)=>b.start-a.start)
}

// Verify the encoded createPoll input against the candidate array returned by the contract
// at the first block where this tripleS poll exists. The transaction may be a batch.
export function creation182(input:string,id:number,created:number,expected:string):Direct182|undefined{
 if(!count181(id)||!id||!count181(created)||!/^0x[0-9a-f]+$/i.test(input)||input.length>750000||
   !/^[a-f0-9]+$/i.test(expected)||expected.length<192||expected.slice(0,64)!==word181(32))return
 const prefix='9612e586'+word181(1)+word181(id)
 const at=input.toLowerCase().indexOf(prefix)
 if(at<2||at%2!==0)return
 const data=input.slice(at+8).toLowerCase()
 if(data.length<640)return
 try{
  const n=(i:number)=>unit181(data.slice(i*64,i*64+64))
  const start=n(4)*1000,end=n(5)*1000,len=n(8)
  if(n(2)!==256||len<1||len>500||n(3)!==288+32*Math.ceil(len/32)||
    data.slice(n(3)*2,n(3)*2+expected.length-64)!==expected.slice(64).toLowerCase())return
  const name=data.slice(576,576+len*2).match(/../g)!
  const title=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(name,b=>parseInt(b,16))).replace(/\s+/g,' ').trim()
  return baseTable182({schema:1,items:[{id,created,start,end,title}]})[0]
 }catch{return}
}

type Sample=Pick<BaseReading,'id'|'at'|'start'|'end'|'bars'>
export function comparison182(a:Sample,b:Sample){
 if(a.id===b.id)return
 const length=Math.floor(Math.min(a.at-a.start,b.at-b.start,a.end-a.start,b.end-b.start,a.bars.length*slotMs,b.bars.length*slotMs)/slotMs)
 if(length<1)return
 const summarize=(s:Sample)=>{
  let votes=0,como=0,peak=0
  const values=s.bars.slice(0,length).map(({c,n},i)=>{
   if(c>s.bars[peak].c)peak=i
   votes+=n;como+=c
   return como
  })
  return {votes,como,peak,values}
 }
 return {a:summarize(a),b:summarize(b),length}
}
