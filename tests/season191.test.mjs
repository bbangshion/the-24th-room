import test from 'node:test'
import assert from 'node:assert/strict'
import {tokyo191} from '../src/features/archive/tokyo191.ts'
import {schedule121} from '../scripts/lib/schedule121.mjs'
import {mbc191,stages191} from '../scripts/lib/stages191.mjs'
import {finals191} from '../scripts/lib/finals191.mjs'
import {mergeGravities} from '../scripts/lib/competitions.mjs'
import {time181} from '../src/features/live/base181.ts'

test('19.1 the 15 shared entries retain all nine existing IDs and cover each member four ways',()=>{
 const original=tokyo191()
 const saved=original.filter(e=>e.id.includes('fs-meet-'))
 assert.equal(saved.length,9)
 const rows=schedule121(saved)
 assert.deepEqual(schedule121(rows),rows)
 assert.equal(rows.filter(e=>original.some(r=>e.id===r.id)).length,15)
 for(const lang of ['ko','en','ja']){
  const list=tokyo191(lang)
  assert.deepEqual(list.map(e=>e.id),original.map(e=>e.id))
  for(const batch of [list.slice(4,10).filter((_,i)=>i%2===0),list.slice(4,10).filter((_,i)=>i%2===1),list.slice(10,11),list.slice(11)]){
   assert.deepEqual(batch.flatMap(r=>r.members).sort(),Array.from({length:24},(_,i)=>'S'+String(i+1).padStart(2,'0')))
  }
  for(const row of list.slice(4))assert.ok(row.time<row.endTime&&row.detail.includes(row.endTime))
 }
 const cancelled={...original[5],status:'cancelled'},postponed={...original[4],time:'12:30',status:'postponed'}
 for(const e of [cancelled,postponed])assert.deepEqual(schedule121([e]).find(r=>e.id===r.id),e)
 assert.equal(schedule121([{id:'mbc-gayo-2026',date:'2026-12-31',status:'cancelled'}]).find(e=>e.id==='mbc-gayo-2026').status,'cancelled')
})
test('19.1 only verified clips get links, unavailable and impersonated videos are skipped',()=>{
 const channel='UCe52oeb7Xv_KaJsEzcKXJJg'
 const xml='<feed><author><uri>https://www.youtube.com/channel/'+channel+'</uri></author><entry><yt:channelId>'+channel+'</yt:channelId><yt:videoId>teststage01</yt:videoId><title>[2026 MBC 가요대제전] tripleS - Andless + Baby Flower</title><published>2026-12-31T16:00:00Z</published><link rel="alternate" href="https://www.youtube.com/watch?v=teststage01"/></entry></feed>'
 const day='2027-01-01'
 const v=mbc191(xml,day)
 assert.equal(v?.id,'teststage01')
 for(const wrong of [xml.replace(channel,'other'),xml.replace('tripleS','another artist'),xml.replace('Andless','teaser'),xml.replace('watch?v=','shorts/'),xml.replace('Baby Flower','Baby Flower 직캠')])assert.equal(mbc191(wrong,day),undefined)
 const events=[{id:'kbs-festival',date:'2026-12-18'},{id:'mbc-gayo-2026',date:'2026-12-31'}]
 const clips=[{id:'H3-JWriM7vg',kind:'fan',date:events[0].date,channel:'KBS Kpop'}]
 stages191(events,clips,v)
 stages191(events,clips,v)
 const saved=[{id:v.id,date:'2027-01-01',dateBasis:'published'}]
 stages191(events,saved,v)
 assert.equal(saved[0].date,'2026-12-31')
 assert.equal(saved[0].published,v.published)
 assert.equal(clips.length,2)
 assert.equal(clips[1].kind,'stage')
 assert.equal(events[1].stageVideo,v.id)
 clips[0].unavailable=true
 stages191(events,clips)
 assert.ok(!events[1].stageVideo)
})
function fixture(){
 const block=77872765,at=time181(block),start=at-3600000,end=start+1800000
 const stats={id:305,start,end,votes:3,revealed:3,como:8,at,bars:[{n:3,c:8}]}
 const base={schema:1,items:[{id:305,start,end,title:'poll',created:block-20000,reading:{...stats,block,complete:true,results:[{name:'b',amount:5},{name:'a',amount:3}]}}]}
 const live={schema:1,items:[{...stats}]}
 const poll={id:'cosmo-poll-305',start:new Date(start).toISOString(),end:new Date(end).toISOString(),totalComo:null,choices:[{title:'A',chainId:'a',como:null},{title:'B',chainId:'b',como:null}]}
 const calendar={schema:1,items:[{id:'cosmo-264',start:poll.start,end:poll.end,polls:[poll],targets:[],members:[]}]}
 return {calendar,base,live,poll,at}
}
test('19.1 revealed counts are matched by candidate ID and never declare a winner',()=>{
 const {calendar,base,live,poll,at}=fixture()
 const announcement=structuredClone(calendar.items[0])
 assert.equal(finals191(calendar,base,live,at),1)
 assert.equal(finals191(calendar,base,live,at),0)
 assert.deepEqual(poll.choices.map(c=>c.como),[3,5])
 assert.equal(poll.totalComo,8)
 assert.ok(!poll.choices.some(c=>c.selected))
 assert.equal(calendar.items[0].result,undefined)
 announcement.result='B'
 const next=mergeGravities({items:[]},calendar,[announcement])
 assert.equal(next.items[0].result,'B')
 assert.equal(next.items[0].polls[0].totalComo,8)
 const partial=structuredClone(announcement)
 partial.polls[0].totalComo=8
 partial.polls[0].choices=[{title:'B',chainId:'b',como:5}]
 assert.equal(mergeGravities({items:[]},calendar,[partial]).items[0].polls[0].choices.length,2)
 const final=structuredClone(announcement)
 final.polls[0].totalComo=8
 final.polls[0].choices.forEach((c,i)=>{c.como=i?5:3})
 assert.equal(mergeGravities({items:[]},calendar,[final]).items[0].polls[0].tallyBlock,undefined)
})
test('19.1 the two feeds must agree on the round, period, reveal, counts and candidate keys',()=>{
 for(const breakOne of [
  x=>x.poll.choices[0].chainId='b', x=>x.poll.choices[0].como=7, x=>x.poll.choices[0].chainId='missing',
  x=>x.live.items[0].revealed=2, x=>x.live.items[0].at=x.live.items[0].end-1, x=>x.at-=1,
  x=>x.live.items[0].start-=1, x=>x.live.items[0].id=306, x=>x.base.items[0].reading.complete=false,
  x=>{x.live.items[0].como=9;x.live.items[0].bars=[{n:3,c:9}]}, x=>x.live.items.push({...x.live.items[0]})
 ]){
  const x=fixture();breakOne(x)
  assert.equal(finals191(x.calendar,x.base,x.live,x.at),0)
  assert.equal(x.poll.totalComo,null)
 }
})
