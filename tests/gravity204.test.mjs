import {test} from 'node:test'
import assert from 'node:assert/strict'
import {audit204,memberAmount204,select204} from '../src/features/gravity/relation203.ts'
import {round181} from '../src/features/gravity/tally181.ts'
import {time181} from '../src/features/live/base181.ts'

const ids={S02:'hyerin',S04:'chaeyeon',S06:'soomin',S08:'yubin',S09:'kaede',S10:'dahyun',S11:'kotone',S12:'yeonji',S13:'nien',S15:'xinyu',S16:'mayu',S17:'lynn',S18:'joobin',S20:'shion',S22:'sullin',S23:'seoah'}
const end=Date.parse('2027-01-02T00:00:00Z')
const rows=[306,307].map(id=>({id:'cosmo-'+(id-41),polls:[{
 id:'cosmo-poll-'+id,start:id===306?'2027-01-01T02:00:00Z':'2027-01-01T06:20:00Z',end:new Date(end).toISOString(),
 choices:Object.keys(ids).filter(m=>m!=='S20'||id===307).map(m=>({members:[m],chainId:ids[m],como:null})),totalComo:null
}]}))
function readings(at){
 return rows.map(({polls:[p]})=>({...round181(p),at,block:(at-time181(0))/200,como:15,votes:10,complete:at>=end,revealed:at>=end?10:0,
  results:at>=end?p.choices.map(c=>({name:c.chainId,amount:c.members[0]==='S20'?0:1})).reverse():undefined}))
}
test('20.4 explains time and block mismatches without joining observations',()=>{
 const old=readings(end-3000),bad=readings(end-1000)
 bad[1].at-=200
 const check=select204(rows,old,bad,end)
 assert.equal(check.hold,'asOf')
 assert.equal(check.record,undefined)
 assert.equal(check.rounds[1].at,end-1200)
 bad[1].at+=200
 bad[1].block++
 assert.equal(audit204(rows,bad,end).hold,'asOf')
 assert.equal(audit204(rows,old.slice(1),end).hold,'missing')
 assert.equal(audit204(rows,[old[0],...old],end).hold,'duplicate')
 old[0].start++
 assert.equal(audit204(rows,old,end).hold,'window')
})
test('20.4 distinguishes unlisted, unrevealed and an actual zero even in rank order',()=>{
 const pending=audit204(rows,readings(end-1000),end)
 assert.equal(pending.record.total,30)
 assert.equal(pending.record.rank,undefined)
 assert.equal(memberAmount204(pending.rounds[0],'S20'),'unlisted')
 assert.equal(memberAmount204(pending.rounds[1],'S20'),'pending')
 const closed=readings(end+2000)
 const check=audit204(rows,closed,end+2000)
 assert.equal(memberAmount204(check.rounds[0],'S20'),'unlisted')
 assert.equal(memberAmount204(check.rounds[1],'S20'),0)
 assert.equal(check.record.rank.find(x=>x.name==='S20').amount,0)
 assert.equal(check.record.rank.filter(x=>x.rank===1).length,15)
 closed[0].complete=false; closed[0].revealed=9
 assert.equal(audit204(rows,closed,end+2000).record.rank,undefined)
})
test('20.4 blocks duplicate, unknown or changed IDs, invalid timestamps, impossible counts and wrong sums',()=>{
 const bad=structuredClone(rows)
 bad[1].polls[0].choices[0].chainId='unknown'
 assert.equal(audit204(bad,[],end).hold,'roster')
 for(const [reason,edit] of [
   ['identity',r=>{r.results[0].name=r.results[1].name}],
   ['identity',r=>{r.results[0].name='other'}],
   ['identity',r=>{r.results.pop()}],
   ['invalid',r=>{r.block=-76}],
   ['invalid',r=>{r.at=NaN}],
   ['invalid',r=>{r.revealed=11}],
   ['sum',r=>{r.results[0].amount++}],
 ]){
  const reads=readings(end+1200);edit(reads[0])
  const state=audit204(rows,reads,end+1400)
  assert.equal(state.hold,reason)
  assert.equal(state.record,undefined)
  assert.equal(memberAmount204(state.rounds[0],'S02'),'pending')
 }
})
test('20.4 independent final proofs display separate dates and never use the closing time as a reading',()=>{
 const archived=structuredClone(rows)
 for(const [i,{polls:[p]}] of archived.entries()){
  p.tallyBlock=(end-time181(0))/200+(i+1)*5;p.tallyVotes=5;p.totalComo=15
  for(const c of p.choices)c.como=c.members[0]==='S20'?0:1
 }
 const result=audit204(archived,[],end+3000)
 assert.equal(result.record.total,30)
 assert.deepEqual(result.rounds.map(r=>r.at),[end+1000,end+2000])
 assert.equal(result.record.at,undefined)
 archived[1].polls[0].choices[0].como=null
 assert.equal(audit204(archived,[],end+3000).hold,'sum')
})
