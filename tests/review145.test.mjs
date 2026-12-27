import test from 'node:test'
import assert from 'node:assert/strict'
import {review,measure} from '../scripts/lib/review145.mjs'
import plan from '../content/curated145.json' with {type:'json'}
import core from '../src/data/core.json' with {type:'json'}
test('reviewed media is repeatable and every new profile has a unique source',()=>{
 const a={photos:[]},v={items:[]}
 const r=review(a,v,core,'2026-12-27')
 assert.equal(r.photos,plan.profiles.length)
 assert.equal(r.videos,plan.videos.length)
 assert.equal(new Set(a.photos.flatMap(x=>x.members)).size,24)
 assert.equal(new Set(a.photos.map(x=>x.original)).size,r.photos)
 assert.equal(new Set(v.items.map(x=>x.id)).size,r.videos)
 assert.ok(v.items.every(x=>x.members.length&&x.date))
 const copy=JSON.stringify([a,v])
 review(a,v,core,'2026-12-27')
 assert.equal(JSON.stringify([a,v]),copy)
 assert.equal(measure(a.photos,v.items).videos.noDay,0)
})
test('source links, identity, title dates and human cast corrections take precedence',()=>{
 const [id,credit]=Object.entries(plan.credits).find(([,x])=>x.dateCode)
 const [pid,[,other]]=Object.entries(plan.frames).find(([,x])=>x[1])
 const a={photos:[{id:pid,origin:'official-blog',members:[]},{id:other,members:['S24'],source:'https://example.org/'}]}
 const row={id,channel:'tripleS official',official:true,kind:'signal',title:'not the episode',members:[]}
 const first=plan.videos[0]
 const v={items:[row,{...first,id:'abcdefghijk',alternateIds:[first.id]}]}
 review(a,v,core,'2026-12-27')
 assert.equal(row.members.length,0)
 assert.equal(a.photos.find(x=>x.id===pid).members.length,0)
 assert.ok(!v.items.find(x=>x.id===first.id))
 row.title='SIGNAL '+credit.dateCode
 row.members=['S01']
 review(a,v,core,'2026-12-27')
 assert.deepEqual(row.members,['S01'])
 row.members=[]
 review(a,v,core,'2026-12-27')
 assert.deepEqual(row.members,credit.members)
})
