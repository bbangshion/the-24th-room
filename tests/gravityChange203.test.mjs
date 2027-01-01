import test from 'node:test'
import assert from 'node:assert/strict'
import {liveGravities,mergeGravities} from '../scripts/lib/competitions.mjs'
import {parseGravityPage} from '../scripts/lib/gravity-source.mjs'

const roster=['S10','S12','S20','S23'].map(id=>({id,en:id}))
const empty={schema:1,items:[]}
const start='2027-01-01T06:20:00.000Z',end='2027-01-02T00:00:00.000Z'
const now=Date.parse('2027-01-01T17:52:00Z')
const index='<a href="/gravity/tripleS/266">test</a>'
function page(ids=['S10','S12','S23'],from=start,to=end,counts=null,winner=null){
 const poll={
   id:307,title:'Choice',startDate:from,endDate:to,
   choices:ids.map(id=>({id:id.toLowerCase(),title:id})),
   result:counts&&{totalComoUsed:counts.reduce((a,b)=>a+b,0),
      voteResults:ids.map((key,i)=>({votedChoice:{choiceName:key,comoUsed:counts[i]}}))}
 }
 const gravity={id:266,artist:'tripleS',title:'Ballot',pollType:'single',entireStartDate:from,polls:[poll],result:winner&&{resultTitle:winner}}
 return '<script>const x='+JSON.stringify(gravity).replace(/"([A-Za-z]+)":/g,'$1:')+'</script>'
}
const record=(...args)=>parseGravityPage(page(...args),266,roster)
const calendar=(...args)=>mergeGravities(empty,empty,[record(...args)],null,now)
const read=(source,confirmation=source)=>async href=>href.endsWith('/gravity')?index:href.includes('?poll=')?confirmation:source

test('20.3 open ballots are checked even when missing from the current index, and corrections require consistent reads',async()=>{
 const prev=calendar(),source=page(['S23','S20','S10','S12'],start,'2027-01-02T00:05:00.000Z')
 const calls=[]
 const fresh=await liveGravities(prev,roster,'2027-01-02',async href=>{
   calls.push(href)
   if(href.endsWith('/gravity'))throw Error('index unavailable')
   return source
 },now)
 assert.deepEqual(calls.map(x=>x.split('/').at(-1)),['gravity','266','266?poll=307'])
 const merged=mergeGravities(empty,prev,fresh,null,now)
 const expected={pollId:'cosmo-poll-307',at:new Date(now).toISOString(),added:[{title:'S20',members:['S20']}],removed:[],end:{before:end,after:'2027-01-02T00:05:00.000Z'}}
 assert.deepEqual(merged.items[0].changes203,[expected])
 assert.deepEqual(mergeGravities(empty,merged,fresh,null,now+60000),merged)
 const seed=structuredClone(prev);seed.items[0].title='Curated title'
 const saved=mergeGravities(seed,merged,[],null,now+61000)
 assert.equal(saved.items[0].title,'Curated title')
 assert.deepEqual(saved.items[0].changes203,[expected])
 assert.ok(saved.items[0].members.includes('S20'))
 assert.equal(saved.items[0].polls[0].end,expected.end.after)
 assert.deepEqual(mergeGravities(empty,merged,[record()],null,now-1),merged)
})

test('20.3 validation rejects empty, unconfirmed, duplicate, regressed and malformed candidate updates',async()=>{
 const prev=calendar()
 const changed=page(['S10','S23'])
 await assert.rejects(liveGravities(prev,roster,'2027-01-02',read(changed,page()),now),/unavailable/)
 await assert.rejects(liveGravities(prev,roster,'2027-01-02',read(page([])),now),/unavailable/)
 await assert.rejects(liveGravities(prev,roster,'2027-01-02',read(changed,''),now),/unavailable/)
 const duplicate=record();duplicate.polls[0].choices[0].chainId='s12'
 for(const invalid of [record([]),record(['S10']),record(undefined,end,start),duplicate]){
   assert.deepEqual(mergeGravities(empty,prev,[invalid],null,now),prev)
 }
 const settled=calendar(undefined,start,end,[15,4,12],'S10')
 for(const invalid of [record(),record(undefined,start,end,[3,2,1]),record(['S10','S12'],start,end,[30,29])]){
   assert.deepEqual(mergeGravities(empty,settled,[invalid],null,now),settled)
 }
})

test('20.3 candidate identity is stable across reordering and ID enrichment, and withdrawal does not mean zero COMO',async()=>{
 const prev=calendar()
 const shuffle=record(['S23','S10','S12'])
 assert.deepEqual(mergeGravities(empty,prev,[shuffle],null,now),prev)
 const old=structuredClone(prev);for(const c of old.items[0].polls[0].choices)delete c.chainId
 assert.equal(mergeGravities(empty,old,[shuffle],null,now).items[0].changes203,undefined)
 const fresh=await liveGravities(prev,roster,'2027-01-02',read(page(['S10','S23'])),now)
 const next=mergeGravities(empty,prev,fresh,null,now).items[0]
 assert.deepEqual(next.changes203[0].removed,[{title:'S12',members:['S12']}])
 assert.deepEqual(next.members,['S10','S23'])
 assert.equal(next.polls[0].totalComo,null)
})

test('20.3 newest twelve changes survive serialized refreshes without duplicates',()=>{
 let index=calendar()
 for(let i=1;i<=15;i++){
   index=mergeGravities(empty,JSON.parse(JSON.stringify(index)),[record(undefined,new Date(Date.parse(start)+60000*i).toISOString())],null,now+i)
 }
 const changes=index.items[0].changes203
 assert.equal(changes.length,12)
 assert.equal(changes[0].at,new Date(now+15).toISOString())
 assert.equal(changes[11].at,new Date(now+4).toISOString())
 assert.equal(changes[0].start.before,new Date(Date.parse(start)+14*60000).toISOString())
})

test('20.3 Monday archive recovery verifies dates and complete results without inferring winners',async()=>{
 const prev=calendar(),monday=Date.parse('2027-01-18T00:17:00Z')
 const recover=async source=>mergeGravities(prev,prev,await liveGravities(prev,roster,'2027-01-18',read(source),monday),null,monday)
 const counts=[14,4,1]
 const complete=await recover(page(undefined,start,end,counts))
 assert.equal(complete.items[0].polls[0].totalComo,19)
 assert.equal(complete.items[0].result,undefined)
 assert.equal(mergeGravities(prev,complete,[],null,monday).items[0].polls[0].totalComo,19)
 const official=await recover(page(undefined,start,end,counts,'S10'))
 assert.equal(official.items[0].result,'S10')
 assert.equal(official.items[0].changes203,undefined)
 assert.deepEqual(await recover(page(undefined,'2027-01-01T06:25:00.000Z',end,counts,'S10')),prev)
})

import {aggregate181,slotMs,isSnapshot181} from '../src/features/gravity/tally181.ts'
import {extend181} from '../src/features/gravity/chain181.ts'
import {finals191} from '../scripts/lib/finals191.mjs'
import {time181} from '../src/features/live/base181.ts'

test('20.3 #307 UTC-aligned half-hours verify the total without becoming poll-relative bins',()=>{
 const key={id:307,start:Date.parse(start),end:Date.parse(end)}
 const origin=key.start-20*60000
 const block=Math.ceil((key.end-time181(0))/200)+25
 const at=time181(block)
 const chartData=Array.from({length:36},(_,i)=>({timestamp:new Date(origin+i*slotMs).toISOString(),voteCount:i===0?2:0,totalTokenAmount:i===0?11:0}))
 const raw={startDate:start,endDate:end,totalVoteCount:2,totalComoCount:11,revealedVoteCount:2,chartData}
 const snap=aggregate181(raw,key,at)
 assert.equal(snap.clockStart,origin)
 assert.equal(snap.como,11)
 assert.equal(isSnapshot181(snap,key,at),true)
 assert.equal(isSnapshot181({...snap,block},key,at),false)
 assert.throws(()=>extend181(snap,[],2),/Clock-aligned/)
 const live={schema:1,items:[snap]}
 const calendarCopy=calendar(['S10','S20'])
 const base={schema:1,items:[{...key,created:block-400000,title:'Ballot',reading:{
  ...key,at,block,complete:true,como:11,votes:2,revealed:2,
  bars:chartData.map(v=>({n:v.voteCount,c:v.totalTokenAmount})),
  results:[{name:'s20',amount:7},{name:'s10',amount:4}]
 }}]}
 assert.equal(finals191(calendarCopy,base,live,at),1)
 assert.equal(calendarCopy.items[0].result,undefined)
 assert.deepEqual(calendarCopy.items[0].polls[0].choices.map(c=>c.como),[4,7])
 for(const edit of [
  a=>a.chartData.pop(),a=>a.chartData[2].timestamp=a.chartData[1].timestamp,
  a=>a.chartData[0].timestamp=new Date(origin+1000).toISOString(),
  a=>a.totalComoCount++,a=>a.revealedVoteCount++,a=>a.startDate=a.endDate
 ]){
   const x=structuredClone(raw);edit(x)
   assert.equal(aggregate181(x,key,at),undefined)
 }
 assert.equal(aggregate181(raw,key,now),undefined)
})
