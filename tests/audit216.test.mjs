import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {report216,changed216} from '../src/features/audit216/build.mjs'
import {repairDates216} from '../src/features/audit216/dates.mjs'

const read=path=>JSON.parse(readFileSync(path+'.json','utf8'))
const data=name=>read('public/data/'+name)
function base(){
 const core=read('src/data/core'),archive=data('archive'),latest=data('latest'),videos=data('videos')
 return {core,archive,latest,videos,blog:read('content/official-blog'),ig:data('instagram'),gravity:data('gravity')}
}
test('21.6 audit checks all member links, preserves older verified successes, separates shared photos and catches incomplete data',()=>{
 const input=base()
 const now=Date.now(),env={SYNC_KIND:'archive',IG_RESULT:'ok',BLOG_RESULT:'ok'}
 input.latest.sources=[{label:'tripleS official YouTube RSS',status:'ok'}]
 const first=report216({...input,env,now})
 assert.deepEqual(first.issues,[])
 assert.equal(first.profiles,24)
 assert.ok(first.rows.x.count>=input.archive.photos.filter(x=>x.origin==='official-x').length)
 assert.equal(first.rows.room.count,input.archive.photos.filter(x=>x.origin==='cosmo-room').length)
 assert.equal(first.rows.ig.count,input.ig.items.filter(x=>x.source==='meta').length)
 const quick=report216({...input,env:{...env,SYNC_KIND:'instagram',VIDEO_RESULT:'ok',VIDEO_VIA:'rss'},now:now+10000,previous:first})
 assert.equal(changed216(first,quick),false)
 input.latest.sources=[{label:'tripleS official YouTube RSS',status:'retained'}]
 const next=report216({...input,env:{...env,IG_RESULT:'stale'},now:now+25000,previous:first})
 assert.ok(changed216(quick,next))
 assert.equal(next.rows.ig.state,'stale')
 assert.equal(next.rows.youtube.state,'failed')
 assert.equal(next.rows.youtube.successAt,first.rows.youtube.successAt)
 input.latest.sources.push({label:'tripleS official YouTube uploads RSS',status:'ok'})
 input.latest.totals.photos--
 input.videos.items[0].members=['S99']
 const bad=report216({...input,env,now})
 assert.equal(bad.rows.youtube.via,'playlist')
 assert.ok(bad.issues.includes('members.videos'))
 assert.ok(bad.issues.includes('totals.photos'))
})
test('21.6 publication backfill preserves event dates, ignores private, pending, future and unrequested rows',async()=>{
 const items=Array.from({length:7},(_,i)=>({id:'abcdefghij'+i}))
 items[0].date='2025-01-01'
 const old=[{...items[1],dateBasis:'published',published:'2025-10-10T18:20:00Z'}]
 const now=Date.parse('2026-06-02T23:00:00Z')
 const f=async(url,opts)=>{
   assert.equal(url.searchParams.get('id'),items.slice(2).map(r=>r.id).join(','))
   assert.equal(opts.headers['X-Goog-Api-Key'],'fake')
   assert.ok(!url.href.includes('fake'))
   return Response.json({items:items.slice(2).map((r,i)=>({id:r.id,status:{privacyStatus:i===1?'private':'public'},snippet:{
     liveBroadcastContent:i===2?'upcoming':'none',publishedAt:i===3?'2027-01-01T00:00:00Z':i===4?'2026-02-31T12:30:00Z':'2026-05-01T17:00:00Z'}}))})
 }
 await repairDates216(items,old,'fake',f,now)
 assert.deepEqual(items.map(r=>r.date),['2025-01-01','2025-10-11','2026-05-02',undefined,undefined,undefined,undefined])
 assert.equal(items[2].dateBasis,'published')
 const bad=async()=>Response.json({items:[{id:'notExpected'}]})
 assert.equal((await repairDates216(items,[],'fake',bad,now)).failed,1)
 assert.equal(items[3].date,undefined)
})
