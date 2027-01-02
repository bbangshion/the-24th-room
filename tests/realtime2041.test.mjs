import test from 'node:test'
import assert from 'node:assert/strict'
import {accept2041,empty2041,mvCount2041} from '../src/features/live/pulseGuard2041.ts'
import {compare2041,readScan2041,status2041,issues2041} from '../src/features/live/inspection2041.ts'
import {coverage2041} from '../src/features/live/chartState2041.ts'
import {age204} from '../src/features/live/readingAge204.ts'
import {archiveMVIds} from '../src/data/pulseSources.ts'
const now=Date.parse('2027-01-02T00:44:09Z')
const iso=s=>new Date(now-s*1000).toISOString()
const v=(sec=9)=>({at:iso(sec),until:iso(-3600),value:archiveMVIds.map((id,i)=>({id,title:'Test film '+i,views:740+i})),onAir:{at:now-sec*1000,shows:[]}})
const chart=(region,sec=9)=>({region,publishedAt:iso(sec-2),checkedAt:iso(sec),tracks:[],
 source:'https://rss.marketingtools.apple.com/api/v2/'+region+'/music/most-played/100/songs.json'})
const sample=()=>({schema:1,videos:v(),objekt:null,charts:{schema:1,charts:['kr','us','jp'].map(r=>chart(r))}})
test('20.4.1 verified MV and region continue during failure of one other source',()=>{
 const prev=accept2041(sample(),null,now).data
 const update=sample()
 update.objekt={chain:'broken'}
 update.videos=v(3)
 update.charts.charts[0].checkedAt='bad'
 update.charts.charts[1]=chart('us',3)
 const x=accept2041(update,prev,now)
 assert.deepEqual(x.blocked,['Objekt','KR'])
 assert.equal(x.data.videos.at,iso(3))
 assert.equal(x.data.charts.charts.find(c=>c.region==='us').checkedAt,iso(3))
 assert.equal(x.data.charts.charts.find(c=>c.region==='kr').checkedAt,iso(9))
 assert.equal(x.data.objekt,null)
 assert.equal(coverage2041(chart('jp'),now),'ok')
 assert.equal(coverage2041(chart('jp',1),now),'clock')
})
test('20.4.1 no transport success for empty or malformed packets and no regression',()=>{
 const prev=accept2041(sample(),null,now).data
 for(const bad of [{},[],null,{...sample(),schema:2},{...sample(),videos:null,charts:null},{...sample(),videos:{},charts:{}}])assert.throws(()=>accept2041(bad,prev,now))
 for(const bad of [v(80),v(-120),null,{...v(),until:iso(1)}]){
  const x=accept2041({...sample(),videos:bad},prev,now)
  assert.equal(x.data.videos.at,iso(9))
  assert.ok(x.blocked.includes('MV'))
 }
 const duplicate=sample()
 duplicate.charts.charts[1]=chart('kr',3)
 const x=accept2041(duplicate,prev,now)
 assert.deepEqual(x.blocked,['KR','US'])
 assert.equal(x.data.charts.charts.find(c=>c.region==='kr').checkedAt,iso(9))
})
test('20.4.1 coverage is per official ID and date, not per network request',()=>{
 const rows=v().value.map((r,i)=>({...r,at:i?iso(9):iso(120)}))
 assert.deepEqual(mvCount2041([...rows,rows[1],{id:'another-id',at:iso(0)}],now),{seen:20,recent:19,total:20})
 assert.equal(age204('activity',iso(479),now),'recent')
 assert.equal(age204('activity',iso(480),now),'delayed')
 assert.equal(age204('chain',iso(180),now),'delayed')
 const p=accept2041(sample(),null,now).data
 assert.deepEqual(issues2041(p,empty2041,now),['Objekt'])
 assert.deepEqual(issues2041(p,{...empty2041,failed:true},now),['connection'])
 assert.ok(issues2041(p,empty2041,now+121000).includes('air'))
})
test('20.4.1 incidents survive outages and only an actual recovery can be followed by recurrence',()=>{
 const old=readScan2041({at:now+5},now)
 const a=compare2041(old,['MV','MV'],now)
 assert.equal(status2041(a,'MV'),'new')
 const b=compare2041(a,['connection'],now+1000)
 assert.equal(status2041(b,'MV'),'open')
 assert.equal(status2041(b,'connection'),'new')
 const c=compare2041(b,[],now+2000)
 assert.equal(status2041(c,'MV'),'resolved')
 const d=compare2041(c,['MV'],now+3000)
 assert.equal(status2041(d,'MV'),'again')
 assert.deepEqual(compare2041(d,[],now),d)
 let recent=d
 for(let i=1;i<40;i++)recent=compare2041(recent,i%2?['MV']:[],now+4000+i)
 assert.equal(recent.events.length,16)
 assert.deepEqual(readScan2041(recent,now+5000),recent)
 assert.deepEqual(readScan2041({...recent,events:[{}]},now+5000),old)
})
