import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {consolidateVideos} from '../scripts/lib/focus.mjs'
import {fromFeed} from '../src/data/feedValidation.ts'
import {reconcile220} from '../src/features/video220/index.mjs'
const read=n=>JSON.parse(readFileSync(n+'.json','utf8'))
const core=read('src/data/core')
const day='2027-01-02'
const input={id:'U8c9S-_Q3ac',title:'트리플에스 김채연 직캠',channel:'Camera',member:'S04'}
test('22.0.1 repeated camera sync keeps the exact instant but indexes a Seoul calendar date',()=>{
 for(const [upload,expected] of [
   ['2026-12-20T11:39:02.000Z','2026-12-20'],
   ['2026-12-20T14:59:59.999Z','2026-12-20'],
   ['2026-12-20T15:00:00.000Z','2026-12-21'],
   ['2026-12-31T15:00:00.000Z','2027-01-01'],
   ['2026-10-18','2026-10-18']
 ]){
   let items=[]
   for(let i=0;i<3;i++){
     items=consolidateVideos(items,[{...input,upload:items[0]?.published??upload}],core.members,day)
     assert.equal(items[0].date,expected)
     assert.equal(items[0].published,upload)
     assert.equal(items[0].dateBasis,'published')
     assert.equal(fromFeed('videos',{schema:1,items}).items.length,1)
   }
 }
})
test('22.0.1 the show date stays authoritative and a timestamp in date is still rejected',()=>{
 const [v]=consolidateVideos([],[{...input,upload:'2026-12-20T19:30:00.000Z',shot:'2026-12-18'}],core.members,day)
 assert.equal(v.date,'2026-12-18');assert.equal(v.dateBasis,'title')
 assert.equal(v.published,'2026-12-20T19:30:00.000Z')
 assert.throws(()=>fromFeed('videos',{schema:1,items:[{...v,date:v.published}]}),/Invalid videos snapshot/)
})
test('22.0.1 replay of a stage or group refresh restores only still-supported credits',()=>{
 const clips=read('content/broadcast-index').clips
 function clip(id){
  const {date,show,song,channel,cut,member}=clips.find(v=>v.id===id)
  return {id,date,channel,kind:cut==='stage'?'stage':'fancam',official:false,title:song,broadcast:{show,song,cut},members:member?[member]:[]}
 }
 for(const [target,focus] of [['0fWM8sVy6qM','5blnpIhtp4Q'],['btzROPK6jIM','I04jjog3jyU']]){
  const a=clip(target),b=clip(focus)
  assert.equal(reconcile220([a,b],core).updates.length,1)
  const replay={...a,members:[]}
  const result=reconcile220([replay,b],core,new Map(),{},[a,b])
  assert.deepEqual(replay,a)
  assert.equal(result.updates.length,0)
  assert.equal(result.rechecked,1)
  const stale={...a,members:[]}
  reconcile220([stale],core)
  assert.deepEqual(stale.members,[]);assert.equal(stale.credit220,undefined)
  const locked={...a,members:[],locked:true}
  reconcile220([locked,b],core)
  assert.deepEqual(locked.members,[])
 }
})
test('22.0.1 all current video items and latest clips pass the member index validator',()=>{
 const videos=read('public/data/videos')
 assert.ok(fromFeed('videos',videos).items.length>0)
 const home=read('public/data/latest')
 assert.ok(fromFeed('videos',{schema:1,items:home.videos}).items.length>0)
})
