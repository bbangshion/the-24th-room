import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cameraGuard193,verifiedCameras193,newFocus193} from '../scripts/lib/camera193.mjs'
import index193 from '../scripts/lib/cameraIndex193.mjs'
import {focusPair193,consolidateVideos,discoverFanFocus} from '../scripts/lib/focus.mjs'
const {members}=JSON.parse(readFileSync('src/data/core.json'))
const day='2027-01-01'
const item={id:'A193abc4567',title:'261010 tripleS 서아 SeoAh 직캠 Baby Flower 4K',channel:'Example',member:'S23',shot:'2026-10-10'}
test('Verified close-ups have one member, unambiguous dates and stable links across 24 galleries',()=>{
 const batch=verifiedCameras193([],members,day)
 assert.equal(batch.length,index193.length)
 assert.equal(new Set(batch.map(r=>r.id)).size,batch.length)
 assert.deepEqual([...new Set(batch.map(v=>v.members[0]))].sort(),members.map(m=>m.id).sort())
 for(const v of batch){
  assert.equal(v.members.length,1)
  assert.ok(v.date>=members.find(m=>m.id===v.members[0]).reveal&&v.date<=day)
  assert.ok(v.fanFocus&&v.kind==='fancam'&&!v.official&&v.focusBatch==='19.3')
 }
 assert.equal(verifiedCameras193(batch,members,day).length,0)
 const replay=consolidateVideos(batch,[],members,day)
 assert.deepEqual(replay,batch)
})
test('Primary and alternate uploads, resized versions, repeated source titles and reuploads stay out',()=>{
 const before={...item,alternateIds:['B193abc4567']}
 const accept=cameraGuard193([before])
 assert.equal(accept(item),false)
 assert.equal(accept({...item,id:'B193abc4567',title:'changed'}),false)
 assert.equal(accept({...item,id:'C193abc4567',title:'261010 TRIPLES 서아 SeoAh 직캠 Baby Flower [8K]'}),false)
 assert.equal(accept({...item,id:'D193abc4567',title:item.title+' 재업'}),false)
 const different={...item,id:'E193abc4567',shot:'2026-10-11',title:item.title.replace('261010','261011')}
 assert.equal(accept(different),true)
 assert.deepEqual(newFocus193([before],[different,different,item]),[different])
 assert.deepEqual(verifiedCameras193([before],members,day,[[before.alternateIds[0],item.member,item.title,item.channel]]),[])
})
test('Unconfirmed casts and dates fail closed, and later events stay out of earlier snapshots',()=>{
 const record=[item.id,item.member,item.title,item.channel]
 assert.equal(verifiedCameras193([],members,'2026-10-09',[record]).length,0)
 assert.equal(verifiedCameras193([],members,day,[record]).length,1)
 for(const r of [record.with(1,'S22'),record.with(0,'123'),record.with(2,item.title+' 설린'),record.with(2,'tripleS 서아 직캠'),record.with(3,'MBCkpop')]){
   assert.throws(()=>verifiedCameras193([],members,day,[r]))
 }
})
test('One full roster rotation plus a priority slot for the eight smallest galleries, with two search calls',async()=>{
 const counts=[]
 for(let i=0;i<16;i++)counts.push({id:'M193abc'+String(i).padStart(4,'0'),members:[members[i].id],kind:'fancam'})
 counts.push({...counts[0],members:['S20'],unavailable:true},{...counts[1],members:['S22','S23']})
 const pair=Array.from({length:24},(_,i)=>focusPair193(members,counts,i))
 assert.equal(new Set(pair.map(a=>a[0].id)).size,24)
 assert.ok(pair.every(([a,b])=>a.id!==b.id&&b.index>=17))
 const requested=[]
 await discoverFanFocus(members,Date.parse('2027-01-01T02:00:00Z'),'test',async url=>{
   requested.push(url.searchParams.get('q'))
   return Response.json({items:[]})
 },false,counts)
 assert.equal(requested.length,2)
 assert.equal(new Set(requested).size,2)
})
