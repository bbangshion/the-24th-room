import {test} from 'node:test'
import assert from 'node:assert/strict'
import {broadcasts2041,replay2041} from '../src/features/live/broadcastState2041.ts'
import {coverage2041,chartHistory2041,chartCompare2041} from '../src/features/live/chartState2041.ts'

const now=Date.parse('2027-01-02T03:00:00Z')
const min=60000
const at=x=>new Date(now-x*min).toISOString()
const chart=(region,offset,checked=offset)=>({region,publishedAt:at(offset),checkedAt:at(checked),tracks:[],
  source:'https://rss.marketingtools.apple.com/api/v2/'+region+'/music/most-played/100/songs.json'})
test('20.4.1 missing charts, an empty Top 100 and clocks outside coverage stay distinct',()=>{
 assert.equal(coverage2041(undefined,now),'missing')
 assert.equal(coverage2041(chart('kr',7*24*60),now),'expired')
 assert.equal(coverage2041(chart('kr',-2),now),'clock')
 assert.equal(coverage2041(chart('kr',1,2),now),'clock')
 assert.equal(coverage2041(chart('us',1),now),'ok')
})
test('20.4.1 compare only matching storefronts on the same KST publication date',()=>{
 const current=chart('kr',0)
 const before=chart('kr',5)
 const checked=chart('kr',5,1)
 const previousDay=chart('kr',721)
 const abroad=chart('jp',20)
 const rows=chartHistory2041([before,null,previousDay,abroad],[checked,current],now)
 assert.equal(rows.length,4)
 assert.deepEqual(chartCompare2041(current,rows,now),{options:[checked],otherDay:false})
 assert.deepEqual(chartCompare2041(current,[abroad,previousDay],now),{options:[],otherDay:true})
 assert.deepEqual(chartCompare2041(current,[abroad],now),{options:[],otherDay:false})
 assert.equal(chartHistory2041([],Array.from({length:6},(_,n)=>chart('kr',n)),now).length,4)
})
const show=(state,offset)=>({state,time:now-offset*min,id:'abcdefgh123',title:'Test'})
const step=(shows,history=new Map(),ts=now,brief=false)=>broadcasts2041({at:ts,shows},now,brief,history)
test('20.4.1 scheduled, observed start and end use a single timeline without assuming a replay',()=>{
 const upcoming=show('upcoming',6),live=show('live',5),ended=show('ended',1)
 const pending=step([upcoming])
 assert.equal(pending.rows[0].waiting,true)
 const on=step([live,live],pending.history)
 assert.equal(on.rows.length,1)
 const off=step([ended],on.history)
 assert.deepEqual(off.rows[0].times,{upcoming:upcoming.time,live:live.time,ended:ended.time})
 assert.equal(step([live],off.history).rows.length,0)
 assert.equal(step([ended],off.history).rows.length,1)
 const official={id:ended.id,official:true}
 assert.equal(replay2041(ended,[official],true),'archive')
 assert.equal(replay2041(ended,[{...official,unavailable:true}],true),'unavailable')
 assert.equal(replay2041(ended,[{...official,id:'abcdefgh987'}],true),'unconfirmed')
 assert.equal(replay2041(ended,[official],false),'unconfirmed')
 assert.equal(replay2041(live,[official],true),'unconfirmed')
})
test('20.4.1 an absent, contradictory, stale or future show cannot claim to be live',()=>{
 const live={...show('live',8),viewers:400}
 const snapshot=step([live])
 assert.equal(step([],snapshot.history).rows.length,0)
 assert.equal(step([live,show('ended',1)]).rows.length,0)
 assert.equal(step([live],snapshot.history,now-2*min).rows.length,0)
 assert.equal(step([live],snapshot.history,now+1000).rows.length,0)
 assert.equal(step([show('live',-2)]).rows.length,0)
 assert.equal(step([show('ended',40)],new Map(),now,true).rows.length,0)
})
