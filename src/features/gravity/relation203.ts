import type {GravityRecord,GravityPoll} from '../../data/competitions.ts'
import type {MemberId} from '../../data/model.ts'
import {count181,key181,record181,round181,same181,rank181,type Reading181} from './tally181.ts'
import {gravityAddress,unit181,uint181} from '../live/base181.ts'

// Editorial links require a published statement. A similar title never authorizes a merge.
export const award203={
 title:'Future Content Master',
 notice:'https://www.sina.cn/news/detail/5382570615507627.html',
 rounds:[{event:'cosmo-265',poll:306},{event:'cosmo-266',poll:307}],
}
export const related203=(id:string)=>award203.rounds.some(r=>r.event===id)
const roster203:Record<string,string>={S02:'hyerin',S04:'chaeyeon',S06:'soomin',S08:'yubin',S09:'kaede',S10:'dahyun',S11:'kotone',S12:'yeonji',S13:'nien',S15:'xinyu',S16:'mayu',S17:'lynn',S18:'joobin',S20:'shion',S22:'sullin',S23:'seoah'}
export function awardPolls203(rows:GravityRecord[]){
 const pairs:GravityPoll[]=[]
 for(const ref of award203.rounds){
  const list=rows.flatMap(r=>r.polls.filter(p=>p.id==='cosmo-poll-'+ref.poll).map(p=>({p,id:r.id})))
  if(list.length!==1||list[0].id!==ref.event)return
  const p=list[0].p
  if(!round181(p)||!p.choices.length)return
  const seen=new Set<string>()
  for(const c of p.choices){
   const m=c.members[0]
   if(c.members.length!==1||seen.has(m)||!c.chainId||typeof c.chainId!=='string'||key181(c.chainId)!==roster203[m]||(ref.poll===306&&m==='S20'))return
   seen.add(m)
  }
  if(seen.size!==(ref.poll===306?15:16))return
  pairs.push(p)
 }
 if(Date.parse(pairs[0].end!)!==Date.parse(pairs[1].end!)||Date.parse(pairs[0].start!)>=Date.parse(pairs[1].start!))return
 return pairs
}
export type AwardTotal203={total:number;parts:number[];at?:number;rank?:ReturnType<typeof rank181>}
export function awardTotal203(rows:GravityRecord[],reads:Reading181[],now:number):AwardTotal203|undefined{
 const polls=awardPolls203(rows)
 if(!polls)return
 const windows=polls.map(p=>round181(p)!)
 const ended=windows.every(w=>now>=w.end)
 const checked=ended&&polls.every(p=>count181(p.tallyBlock)&&p.tallyBlock>0&&count181(p.tallyVotes)&&p.tallyVotes>0&&count181(p.totalComo))
 if(!checked&&windows.some(w=>now<w.start||reads.filter(r=>same181(r,w)).length!==1))return
 const selected=windows.map(w=>reads.find(r=>same181(r,w)))
 const amounts=new Map<MemberId,number>()
 const parts:number[]=[]
 let at:number|undefined
 for(const [i,p]of polls.entries()){
  const data=selected[i],w=windows[i]
  if(!checked&&(!data||!data.block||!count181(data.como)||data.at>now+15000||data.at<w.start||data.block!==selected[0]?.block||data.at!==selected[0]?.at))return
  const total=checked?p.totalComo!:data!.como!
  if(!checked)at=data!.at
  parts.push(total)
  if(!ended||!checked&&(!data?.complete||data.at<w.end||!data.votes||data.revealed!==data.votes))continue
  const result=data?.results||[]
  const byKey=new Map(result.map(x=>[key181(x.name),x.amount]))
  if(!checked&&(result.length!==p.choices.length||byKey.size!==result.length))return
  let sum=0
  for(const c of p.choices){
   const n=checked?c.como:byKey.get(key181(c.chainId!))
   if(!count181(n)||c.como!=null&&c.como!==n)return
   const id=c.members[0]
   amounts.set(id,(amounts.get(id)||0)+n);sum+=n
  }
  if(sum!==total||p.totalComo!=null&&p.totalComo!==total)return
 }
 const total=parts[0]+parts[1]
 if(!count181(total))return
 const reveal=ended&&(checked||selected.every((r,i)=>r?.complete&&r.at>=windows[i].end&&r.votes>0&&r.revealed===r.votes))
 return {parts,total,at,rank:reveal?rank181([...amounts].map(([name,amount])=>({name,amount}))):undefined}
}

export type Tag203={title:string;members:MemberId[]}
type Delta={before:string;after:string}
export type Event203={pollId:string;at:string;added:Tag203[];removed:Tag203[];start?:Delta;end?:Delta}
const stamp=(v:unknown)=>typeof v==='string'&&Number.isFinite(Date.parse(v))
const validTag=(v:unknown)=>record181(v)&&typeof v.title==='string'&&v.title.length<=300&&Array.isArray(v.members)&&v.members.every(m=>/^S(0[1-9]|1\d|2[0-4])$/.test(m))
const span=(v:unknown)=>v===undefined||record181(v)&&stamp(v.before)&&stamp(v.after)
export function changes203(row:GravityRecord){
 const data=(row as GravityRecord&{changes203?:unknown}).changes203
 if(!Array.isArray(data))return []
 return data.slice(0,12).filter((c):c is Event203=>record181(c)&&row.polls.some(p=>p.id===c.pollId)&&stamp(c.at)&&
  [c.added,c.removed].every(a=>Array.isArray(a)&&a.length<=256&&a.every(validTag))&&span(c.start)&&span(c.end))
}
export function quality203(rows:GravityRecord[]){
 const polls=rows.flatMap(r=>r.polls)
 const held=polls.filter(p=>p.totalComo==null)
 const partial=polls.filter(p=>p.totalComo!=null&&(!p.choices.length||p.choices.some(c=>c.como==null)||p.choices.reduce((n,c)=>n+(c.como||0),0)!==p.totalComo))
 const missing=rows.filter(r=>!r.result&&!r.polls.some(p=>p.choices.some(c=>c.selected)))
 return {polls,held,partial,missing,ok:polls.length-held.length-partial.length}
}

// Only keep the public poll number of confirmed tripleS activity, never voters.
export const eventTopic203='0x0f066129e5902e103e22209fff5d12a79f07dc9ef7c78fe10ff64c741a20c8ec'
export function activeIds203(data:unknown,lo:number,hi:number,token:string){
 if(!Array.isArray(data)||data.length>4800)throw Error('Unavailable')
 const ids=new Set<number>()
 for(const ev of data){
  if(!record181(ev)||ev.address!==gravityAddress||ev.removed!==false||!Array.isArray(ev.topics)||ev.topics.length!==3||ev.topics[0]!==eventTopic203||ev.topics[1]!==token||
    typeof ev.topics[2]!=='string'||!/^0x[a-f0-9]{64}$/i.test(ev.topics[2])||typeof ev.data!=='string'||!/^0x[a-f0-9]{192}$/i.test(ev.data))continue
  const block=uint181(ev.blockNumber),id=unit181(ev.topics[2].slice(2))
  if(block>=lo&&block<=hi&&id>0&&id<100000000)ids.add(id)
 }
 return [...ids]
}
