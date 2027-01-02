import type {GravityRecord,GravityPoll} from '../../data/competitions.ts'
import type {MemberId} from '../../data/model.ts'
import {count181,key181,record181,round181,same181,rank181,type Reading181} from './tally181.ts'
import {gravityAddress,time181,unit181,uint181} from '../live/base181.ts'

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
export type Hold204='notStarted'|'missing'|'duplicate'|'window'|'invalid'|'identity'|'sum'|'asOf'|'roster'
export interface Round204 {
 id:number
 listed:Set<MemberId>
 block?:number
 at?:number
 total?:number
 votes?:number
 revealed?:number
 amounts?:Map<MemberId,number>
 hold?:Hold204
}
export interface Check204 {
 rounds:Round204[]
 hold?:Hold204
 record?:AwardTotal203
}
function inspect204(p:GravityPoll,reads:Reading181[],archived:boolean,now:number):Round204{
 const w=round181(p)!
 const row:Round204={id:w.id,listed:new Set(p.choices.map(c=>c.members[0]))}
 const fail=(hold:Hold204)=>({...row,hold})
 if(now<w.start)return fail('notStarted')
 let result:Reading181['results']
 if(archived){
  // Historical final proofs are independent. Never substitute the close time for the reading.
  row.block=p.tallyBlock!
  const at=time181(row.block)
  if(at>=w.end&&at<=now+15000)row.at=at
  row.total=p.totalComo!
  row.votes=row.revealed=p.tallyVotes!
  if(row.total<row.votes)return fail('sum')
 }else{
  const entries=reads.filter(r=>r.id===w.id)
  if(!entries.length)return fail('missing')
  if(entries.length>1)return fail('duplicate')
  const r=entries[0]
  if(!same181(r,w))return fail('window')
  if(!count181(r.at)||r.at<w.start||r.at>now+15000||!count181(r.block)||r.block===0||
    !count181(r.votes)||!count181(r.revealed)||r.revealed>r.votes||!count181(r.como)||r.como<r.votes||(!r.votes&&r.como!==0)||
    (r.at<w.end&&r.revealed!==0)||typeof r.complete!=='boolean'||
    r.complete&&(!r.votes||r.revealed!==r.votes||r.at<w.end))return fail('invalid')
  row.at=r.at;row.block=r.block;row.total=r.como;row.votes=r.votes;row.revealed=r.revealed
  if(now<w.end||!r.complete)return row
  result=r.results
  if(!Array.isArray(result)||result.length!==p.choices.length||result.some(x=>!x||typeof x.name!=='string'))return fail('identity')
 }
 const byKey=new Map(result?.map(x=>[key181(x.name),x.amount]))
 if(!archived&&byKey.size!==p.choices.length)return fail('identity')
 const amounts=new Map<MemberId,number>()
 let sum=0
 for(const c of p.choices){
  const key=key181(c.chainId!)
  if(!archived&&!byKey.has(key))return fail('identity')
  const n=archived?c.como:byKey.get(key)
  if(!count181(n)||c.como!=null&&c.como!==n)return fail('sum')
  amounts.set(c.members[0],n);sum+=n
 }
 if(sum!==row.total||p.totalComo!=null&&p.totalComo!==row.total)return fail('sum')
 row.amounts=amounts
 return row
}
export function audit204(rows:GravityRecord[],reads:Reading181[],now:number):Check204{
 const polls=awardPolls203(rows)
 if(!polls||!count181(now))return {rounds:[],hold:'roster'}
 const archived=polls.every(p=>now>=Date.parse(p.end!)&&count181(p.tallyBlock)&&p.tallyBlock>0&&count181(p.tallyVotes)&&p.tallyVotes>0&&count181(p.totalComo))
 const rounds=polls.map(p=>inspect204(p,reads,archived,now))
 const hold=rounds.find(r=>r.hold)?.hold
 if(hold)return {rounds,hold}
 if(!archived&&(rounds[0].at!==rounds[1].at||rounds[0].block!==rounds[1].block))return {rounds,hold:'asOf'}
 const parts=rounds.map(r=>r.total!),total=parts[0]+parts[1]
 if(!count181(total))return {rounds,hold:'sum'}
 const amounts=new Map<MemberId,number>()
 for(const r of rounds)for(const [m,value]of r.amounts??[])amounts.set(m,(amounts.get(m)??0)+value)
 const rank=rounds.every(r=>r.amounts)?rank181([...amounts].map(([name,amount])=>({name,amount}))):undefined
 return {rounds,record:{parts,total,at:archived?undefined:rounds[0].at,rank}}
}
export function awardTotal203(rows:GravityRecord[],reads:Reading181[],now:number):AwardTotal203|undefined{
 return audit204(rows,reads,now).record
}
export function memberAmount204(r:Round204,id:MemberId){
 return !r.listed.has(id)?'unlisted':r.amounts?.get(id)??'pending'
}
// A new, conflicting observation must not silently fall back to an older valid pair.
// Never combine individual rounds across two separate requests.
export function select204(rows:GravityRecord[],saved:Reading181[],fresh:Reading181[],now:number):Check204{
 const latest=(xs:Reading181[])=>Math.max(0,...xs.filter(x=>x.id===306||x.id===307).map(x=>count181(x.at)?x.at:0))
 const live=latest(fresh),cached=latest(saved)
 return audit204(rows,live&&live>=cached?fresh:saved,now)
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
