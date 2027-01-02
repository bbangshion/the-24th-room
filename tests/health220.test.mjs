import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {report216,changed216} from '../src/features/audit216/build.mjs'
import {monitor220,release220,proof220,matches220,verdict220} from '../src/features/audit216/receipts220.ts'
const stamp=n=>new Date(n).toISOString()
const now=Date.now(),past=stamp(now-60_000)
const read=name=>JSON.parse(readFileSync(name+'.json'))
test('22.0 source checks cannot refresh old saved content or promote a partial read',()=>{
 const data=k=>read('public/data/'+k)
 const input={core:read('src/data/core'),archive:data('archive'),latest:data('latest'),videos:data('videos'),blog:read('content/official-blog'),ig:data('instagram'),gravity:data('gravity')}
 const env={SYNC_KIND:'archive',BLOG_RESULT:'ok',BLOG_UPDATED:'true',BLOG_CHECKED_AT:past,IG_RESULT:'partial',IG_RECENT_RESULT:'ok',IG_REASON:'history',IG_CHECKED_AT:past}
 input.latest.sources=[{label:'tripleS official YouTube RSS',status:'ok',checkedAt:past}]
 input.latest.syncedAt=stamp(now-1)
 const first=report216({...input,now,env})
 assert.equal(first.rows.blog.marker,null)
 assert.equal(first.rows.blog.ingestedAt,past)
 assert.equal(first.rows.ig.state,'ok')
 assert.equal(first.rows.ig.history,'partial')
 assert.equal(first.rows.youtube.successAt,past)
 assert.equal(first.rows.youtube.ingestedAt,input.latest.syncedAt)
 const later=now+900000,quickEnv={SYNC_KIND:'instagram',VIDEO_RESULT:'ok',VIDEO_CHECKED_AT:stamp(later),VIDEO_VIA:'rss',IG_RESULT:'partial',IG_CHECKED_AT:stamp(later)}
 const after=report216({...input,env:quickEnv,now:later,previous:first})
 assert.equal(after.rows.youtube.throughAt,stamp(later))
 assert.equal(after.rows.youtube.successAt,past)
 assert.equal(after.rows.youtube.ingestedAt,input.latest.syncedAt)
 assert.equal(after.rows.ig.throughAt,past)
 assert.equal(after.rows.ig.checkedAt,stamp(later))
 assert.equal(after.rows.ig.state,'partial')
 assert(changed216(first,after))
 for(const bad of [undefined,'2025-01-02',stamp(later+1)]){
  const next=report216({...input,env:{...quickEnv,VIDEO_CHECKED_AT:bad},now:later,previous:first})
  assert.equal(next.rows.youtube.state,'unknown')
  assert.equal(next.rows.youtube.throughAt,past)
 }
})
test('22.0 independent observation requires a full fresh window and does not fill missing slots',()=>{
 const m={schema:1,window:1344,expected:1344,passed:1338,observed:1340,missing:4,asOf:past,startedAt:stamp(now-14*86400_000),
  last:{release:'123-1',at:past,ok:true,reason:''},sources:{mv:{fresh:1339,expected:1344}}}
 assert.equal(verdict220(monitor220(m,now),now),'met')
 assert.equal(verdict220(monitor220({...m,passed:1337},now),now),'below')
 assert.equal(verdict220(monitor220({...m,expected:1340,missing:0},now),now),'pending')
 assert.equal(verdict220(monitor220({...m,last:{...m.last,at:stamp(now-3600_000)}},now),now),'late')
 assert.equal(monitor220({...m,missing:0},now),undefined)
 assert.equal(monitor220({...m,passed:1341},now),undefined)
 assert.equal(monitor220({...m,asOf:stamp(now+3000)},now),undefined)
 const p={schema:1,generated:past,members:24,editions:20,polls:137,sample:{size:240,manual:240,confirmed:0,matched:190},queue:{size:85,pending:85,undated:62,unavailable:23},warnings:[]}
 assert.equal(proof220(p,now).sample.confirmed,0)
 assert.equal(proof220({...p,sample:{...p.sample,confirmed:240}},now),undefined)
})
test('22.0 mixed public release files are never listed as verified',async()=>{
 const bytes=new TextEncoder().encode('example').buffer,path='data/proof220.json'
 const sha256=createHash('sha256').update(new Uint8Array(bytes)).digest('hex')
 const r=release220({schema:1,release:'123-1',version:'22.0',builtAt:past,checks:[{path,sha256}]},now)
 assert.equal(await matches220(r,path,bytes),'ok')
 assert.equal(await matches220(r,path,new ArrayBuffer(4)),'mismatch')
 assert.equal(await matches220(r,path+'-missing',bytes),'unknown')
 assert.equal(release220({...r,checks:r.checks.concat(r.checks)},now),undefined)
})
