import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {official220,unnamed220} from '../src/features/video220/official.mjs'
const load=path=>JSON.parse(readFileSync(path+'.json','utf8'))
const core=load('src/data/core')
const films=load('public/data/videos').items
// Test against the pre-repair shape also after a deploy has persisted these assignments.
const blank=id=>{
 const found=films.find(f=>f.id===id)
 assert.ok(found,id)
 const row={...found,members:[]}
 delete row.memberBasis
 return row
}
test('22.0 credits only documented live guests, not members discussed, and keeps unnamed trainees separate',()=>{
 const first=blank('Yhf3J-wfS0g'),second=blank('wkcmgMh6oho')
 assert.deepEqual(official220(first,core).members,['S04','S14','S24'])
 assert.deepEqual(official220(second,core).members,['S02','S07'])
 assert.match(official220(first,core).evidence,/Live_SIGNAL_220$/)
 assert.deepEqual(first.members,[])
 const no=blank('rJfYToWalAE')
 assert.equal(unnamed220(no),true)
 assert.equal(unnamed220({...no,signalGuide:{series:'SIGNAL',no:466}}),false)
 assert.equal(official220(no,core),null)
 for(const patch of [{date:'2025-05-02'},{members:['S01']},{kind:'fan'},{signalKind:'WEEKLY'},{official:false},{channel:'reupload'},{title:'Different clip'},{unavailable:true},{tagged:['S05']},{id:'anotherid01'}]){
  assert.equal(official220({...first,...patch},core),null)
 }
})
test('22.0 rejects unsupported unit, audio, look-alike and promotional credits',()=>{
 const pair=blank('cifwPRCKP54')
 assert.deepEqual(official220(pair,core).members,['S01','S20'])
 assert.equal(official220(pair,{...core,members:core.members.filter(m=>m.id!=='S20')}),null)
 const verified=official220(blank('b4pXhPlaxaQ'),core)
 assert.equal(verified.basis,'verified-roster')
 assert.equal(verified.members.length,24)
 assert.match(verified.evidence,/TripleS_BEHIND_29$/)
 const unit=blank('KS8COoEBVP8')
 assert.equal(official220(unit,core).members.length,12)
 assert.equal(official220(unit,{...core,dimensions:[]}),null)
 assert.equal(official220({...unit,id:'newvideo001'},core),null)
 assert.equal(official220(blank('dVJ_CVEkECs'),core),null)
 assert.equal(official220(blank('0ASslmlYXBc'),core),null)
 assert.equal(official220(blank('uDUhycF79ck'),core),null)
 assert.equal(official220({...blank('PxHXv787Isw'),tagged:[]},core),null)
 for(const v of films.filter(v=>v.kind==='official'&&/Official Audio|Instrumental/i.test(v.title))){
  assert.equal(official220(v,core),null)
 }
})
