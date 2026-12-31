import {describe,it,expect} from 'vitest'
import {aggregate181,labels181,rank181,round181,isSnapshot181,newer181} from '../../src/features/gravity/tally181'
import {casts181,extend181,result181} from '../../src/features/gravity/chain181'
import {gravityAddress,word181,hex181,objektAddress,time181} from '../../src/features/live/base181'
import {proof181,slips181,validHash,validOwner} from '../../src/features/trade/proof181'
import {progress181} from '../../src/features/objekt/totals181'
import type {Objekt} from '../../src/data/model'
const block=77477004,at=time181(block)
const id=305,start=Date.parse('2026-12-31T02:00Z'),end=start+3600000
const key={id,start,end},stamp=(ms:number)=>new Date(ms).toISOString()
const raw={startDate:stamp(start),endDate:stamp(end),totalComoCount:24,totalVoteCount:6,revealedVoteCount:0,
 chartData:[{timestamp:stamp(start),voteCount:4,totalTokenAmount:16},{timestamp:stamp(start+1800000),voteCount:2,totalTokenAmount:8}],
 topUsers:[{name:'not published'}],topVotes:[{address:'excluded'}]}
const seed=aggregate181(raw,key,at)!
const event={address:gravityAddress,topics:['0x0f066129e5902e103e22209fff5d12a79f07dc9ef7c78fe10ff64c741a20c8ec','0x'+word181(1),'0x'+word181(id)],
 blockHash:'0x'+'c'.repeat(64),data:'0x'+word181(0)+word181(5)+word181(0),removed:false,blockNumber:hex181(block),logIndex:'0x2',blockTimestampMs:hex181(at)}
describe('public Gravity',()=>{
 it('requires a COSMO poll id on the Base timeline',()=>{
  expect(round181({id:'cosmo-poll-305',start:stamp(start),end:stamp(end),choices:[]})).toEqual(key)
  expect(round181({id:'cosmo-305',start:stamp(start),end:stamp(end),choices:[]})).toBeUndefined()
  expect(round181({id:'cosmo-poll-305',start:'2025-01-01',end:'2025-01-02',choices:[]})).toBeUndefined()
 })
 it('keeps counts and half-hour bins only',()=>{
  expect(seed.como).toBe(24)
  expect(JSON.stringify(seed)).not.toMatch(/excluded|not published|topVotes|topUsers/)
  expect(isSnapshot181(seed,key,at)).toBe(true)
 })
 it('rejects windows, inconsistent values, impossible reveals and future data',()=>{
  expect(aggregate181({...raw,totalComoCount:23},key,at)).toBeUndefined()
  expect(aggregate181({...raw,revealedVoteCount:10},key,at)).toBeUndefined()
  expect(aggregate181({...raw,endDate:stamp(at)},key,at)).toBeUndefined()
  expect(isSnapshot181({...seed,at:at+120000},key,at)).toBe(false)
  expect(isSnapshot181(seed,{...key,id:304},at)).toBe(false)
 })
 it('counts the unindexed suffix exactly once across an overlapping block',()=>{
  const votes=casts181([event,{...event,logIndex:'0x1'}],key,block-10,block)
  expect(votes.map(v=>v.index)).toEqual([1,2])
  expect(extend181(seed,votes,7)).toMatchObject({como:29,bars:[{n:4,c:16},{n:3,c:13}]})
  expect(extend181(seed,votes,6).como).toBe(24)
  expect(()=>extend181(seed,votes,10)).toThrow()
 })
 it('refuses removed, duplicate, wrong-chain-contract or wrong-round events',()=>{
  for(const bad of [event,{...event,removed:true},{...event,address:objektAddress},{...event,topics:event.topics.slice(0,2)},{...event,blockTimestampMs:'0x0'}]){
   expect(()=>casts181([event,bad],key,block-1,block)).toThrow()
  }
 })
 it('relates ranked choices by id, including ties and changed display order',()=>{
  const encode=(x:string)=>word181(x.length)+Buffer.from(x).toString('hex').padEnd(64,'0')
  const a=[32,2,64,128].map(word181).join('')+encode('one')+encode('two')
  expect(result181(a,[32,2,60,90].map(word181).join(''),[{chainId:'two',title:'B'},{chainId:'one',title:'A'}])).toEqual([{name:'A',amount:60},{name:'B',amount:90}])
  expect(rank181([{name:'B',amount:60},{name:'C',amount:20},{name:'A',amount:60}]).map(v=>v.rank)).toEqual([1,1,3])
  expect(()=>labels181(['ABC','abc'],[])).toThrow()
  expect(()=>result181(a,'',[])).toThrow()
 })
 it('refuses regressions after the result is public',()=>{
  const n={...seed,block,complete:true,revealed:6}
  expect(newer181({...n,block:block-1},n)).toBe(false)
  expect(newer181({...n,complete:false},n)).toBe(false)
  expect(newer181({...n,como:18},n)).toBe(false)
 })
})
describe('Objekt',()=>{
 it('counts unit cards once overall, includes both members and separates extras',()=>{
  const list:Pick<Objekt,'id'|'members'|'season'|'klass'>[]=[{id:'a',members:['S01','S02'],season:'A',klass:'Double'},{id:'b',members:['S01'],season:'B',klass:'Double'}]
  const w={owned:{a:'2026-12-01'},wish:{b:'2026-11-01',a:'2026-10-01'},copies:{a:3}}
  const stat=progress181(list,w,'member')
  expect(stat.all).toMatchObject({total:2,owned:1,copies:3,over:2,wish:1})
  expect(stat.rows.map(x=>x.total)).toEqual([2,1])
  expect(progress181(list,w,'season').rows).toHaveLength(2)
  expect(progress181(list,w,'klass').rows).toHaveLength(1)
 })
 it('separates addresses and tx hashes and sanitizes private journal records',()=>{
  expect(validOwner('0x'+'f'.repeat(40))).toBe(true);expect(validOwner('0x'+'0'.repeat(40))).toBe(false)
  expect(validHash('0x'+'f'.repeat(40))).toBe(false)
  expect(slips181([{at,give:[],take:[],hash:'bad',note:'',done:true},null])).toEqual([])
 })
 it('requires successful confirmed Objekt transfers, excluding mints and duplicates',()=>{
  const hash='0x'+'a'.repeat(64)
  const ev={address:objektAddress,removed:false,transactionHash:hash,blockNumber:hex181(block),logIndex:'0x4',topics:['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef','0x'+word181(12),'0x'+word181(18),'0x'+word181(25)]}
  const receipt={status:'0x1',logs:[ev],transactionHash:hash,blockNumber:hex181(block)}
  expect(proof181(receipt,hash,block).moves[0].token).toBe('25')
  expect(()=>proof181(receipt,hash,block-1)).toThrow()
  for(const bad of [{...receipt,status:'0x0'},{...receipt,logs:[ev,ev]},{...receipt,logs:[{...ev,address:gravityAddress}]},{...receipt,logs:[{...ev,topics:[ev.topics[0],'0x'+word181(0),...ev.topics.slice(2)]}]}])expect(()=>proof181(bad,hash,block)).toThrow()
 })
})

import {dates181,estimate181} from '../../src/features/objekt/drops181'
it('a short February, leap day, and various dates per copy never imply an actual payout',()=>{
 const items=[{id:'one',klass:'Special'},{id:'two',klass:'Premier'},{id:'hhh',klass:'First'}]
 const w={owned:{one:'2026-11-30',two:'2026-11-01',hhh:'2026-11-05'},copies:{one:3}}
 const data=dates181({one:[1,31,0],two:[29],hhh:[15],zzz:[32]})
 expect(data.zzz).toBeUndefined()
 expect(estimate181(items,w,data,2027,2)).toEqual({total:4,eligible:4,filled:3,days:[{day:1,amount:1,carried:0},{day:28,amount:3,carried:3}]})
 expect(estimate181(items,w,data,2028,2).days[1]).toEqual({day:29,amount:3,carried:1})
 expect(estimate181(items,{owned:{}},data,2028,2).total).toBe(0)
})
