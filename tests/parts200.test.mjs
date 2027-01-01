import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {archiveMVIds} from '../src/data/pulseSources.ts'
import {partOrder197} from '../src/data/partOrder197.ts'
import {partClock199} from '../src/features/media/partClock199.ts'
import {previewParts} from '../src/features/media/partTiming198.ts'
import {distribution,voices} from '../src/features/media/mvParts197.ts'
import {check200,partsRoster,reviewDraft,stage200} from '../src/features/media/partCheck200.ts'
import {publicReviews200} from '../scripts/os/partReviews200.mjs'

const all=Array.from({length:24},(_,i)=>'S'+String(i+1).padStart(2,'0'))
const film={id:'eznv4iznl_w',members:['S01','S18','S20','S23'],official:true}
const waiting={id:'QYJROwbyeHQ',members:all,official:true}
function sample(){
  // Deliberately synthetic times and rotating voices, never shipment data.
  return {version:1,checked:{singers:true,times:true,breaks:true},duration:255916,id:film.id,
    spans:Array.from({length:32},(_,i)=>[4000+i*5000,7500+i*5000,[[1],[18],[20,23],[0]][i%4]])}
}

test('20.0 isolate 20 MV editions without counting unverified time',()=>{
  assert.equal(new Set(archiveMVIds).size,20)
  assert.deepEqual(archiveMVIds.filter(id=>stage200(id)==='pending').sort(),['QYJROwbyeHQ'])
  assert.equal(archiveMVIds.filter(id=>stage200(id)==='preview').length,19)
  assert.equal(archiveMVIds.filter(id=>stage200(id)==='reviewed').length,0)
  assert.deepEqual(partsRoster({id:'With0YDpuWQ',members:all}),[9,14,17,20,22,24])
  assert.deepEqual(partsRoster({id:'uE_T_t6s_Go',members:all}),[1,3,4,6])
  assert.deepEqual(partsRoster({id:'KMythzAnNK0',members:all}),[3,4,5,6,7,11,12,16])
})
test('20.0 simulated boundaries match an independent interval sum across all 763 changes',()=>{
  let total=0
  for(const id of archiveMVIds){
    const guide=partOrder197(id),duration=199000
    const cuts=previewParts(guide,duration)
    if(!guide){assert.deepEqual(cuts,[]);continue}
    assert.equal(cuts[0][0],0)
    assert.equal(cuts.at(-1)[0],duration)
    const ref=Array(25).fill(0)
    for(const [i,list] of guide.order.entries()){
      const start=cuts[i][0],stop=cuts[i+1][0]
      assert(stop>start)
      const point=distribution(cuts,start)
      assert.deepEqual(voices(point.mask),[...list].sort((a,b)=>a-b))
      assert.deepEqual(point.total,ref)
      assert.deepEqual(voices(distribution(cuts,stop-1).mask),voices(point.mask))
      for(const n of list)ref[n]+=stop-start
      assert.deepEqual(distribution(cuts,stop).total,ref)
      total++
    }
    assert.equal(distribution(cuts,duration).mask,0)
    assert.equal(distribution(cuts,duration).sum,ref.slice(1).reduce((a,b)=>a+b))
    assert.equal(reviewDraft({id,members:all},cuts,duration,0),undefined)
  }
  assert.equal(total,763)
})
test('20.0 reject stale editions, estimated rows, missing evidence and conflicting lengths',()=>{
  const x=sample()
  assert(check200(film,x,256000))
  assert(!check200(film,x,189000))
  assert(!check200(film,{...x,duration:199000}))
  assert(!check200(film,{...x,id:waiting.id}))
  assert(!check200(film,{...x,spans:x.spans.slice(2)}))
  for(const attr of ['times','breaks','singers'])assert(!check200(film,{...x,checked:{...x.checked,[attr]:false}}))
  for(const i of [null,[],{},0,'',false,{...x,version:0},{...x,duration:34000},{...x,checked:null}])assert(!check200(film,i))
  assert(!check200({...film,members:['S01']},x))
  assert.equal(stage200(waiting.id,check200(film,x)),'pending')
  assert.equal(stage200(film.id,check200(film,x)),'reviewed')
})
test('20.0 reject an overlap, bad boundaries, duplicate, absent or off-unit singers',()=>{
  for(const row of [[7000,14000,[18]],[9100,9100,[18]],[9000,256000,[18]],[-1,0,[1]],[9000,12500,[7]],
      [9100.2,12000,[18]],[9000,9100,[18,18]],[9000,9900,[]],[9300,12000,[25]],null]){
    const sheet=sample()
    sheet.spans[1]=row
    assert.equal(check200(film,sheet),undefined)
  }
  const sheet=sample()
  for(const span of sheet.spans)if(span[2].includes(1))span[2]=[18]
  assert(!check200(film,sheet))
})
test('20.0 actual cut logic keeps silences, duets, chorus, inclusive starts and exclusive ends apart',()=>{
  const {cuts}=check200(film,sample())
  assert.equal(distribution(cuts,3999).mask,0)
  assert.equal(distribution(cuts,4000).mask,2)
  assert.equal(distribution(cuts,7500).mask,0)
  assert.equal(distribution(cuts,8999).sum,3500)
  const end=distribution(cuts,199000)
  assert.equal(end.mask,0)
  assert.deepEqual([0,1,18,20,23].map(n=>end.total[n]),[28000,28000,28000,28000,28000])
  assert.equal(end.sum,112000)
  assert.equal(distribution(cuts,14000).sum,7000)
  assert.equal(distribution(cuts,14900).sum,8800)
})
test('20.0 incomplete timing cannot be exported as a full review',()=>{
  const {cuts,sheet}=check200(film,sample())
  assert.deepEqual(reviewDraft(film,cuts,255916,33),sheet)
  assert(!reviewDraft(film,cuts,255916,32))
  assert(!reviewDraft(film,cuts.slice(0,-1),255916,33))
  assert(!reviewDraft(film,[[0,0,1],...cuts],255916,33))
  assert(!reviewDraft(waiting,[[200,2,0],[700,0,0]],190856,0))
  const manual=waiting.members.map((id,i)=>[15000+i*6000,1<<Number(id.slice(1)),0])
  assert(reviewDraft(waiting,[...manual,[172000,0,0]],190856,0))
})
test('20.0 publishing ignores the wrong edit, incomplete record, and non-whitelisted data',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'part-check-'))
  try{
    const x=sample()
    fs.writeFileSync(path.join(dir,film.id+'.json'),JSON.stringify({...x,privateText:'not published'}))
    fs.writeFileSync(path.join(dir,waiting.id+'.json'),JSON.stringify(x))
    assert.deepEqual(publicReviews200([film,waiting],{},dir),{[film.id]:x})
    assert.deepEqual(publicReviews200([film],{[film.id]:112000},dir),{})
    assert.deepEqual(publicReviews200([{...film,unavailable:true}],{},dir),{})
    assert.deepEqual(publicReviews200([{...film,official:false}],{},dir),{})
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
test('20.0 analysed playback requires exact identity again after ad and rejects wrong duration',()=>{
  const run=partClock199(film.id,199000,true)
  const send=info=>run({event:'infoDelivery',info:{playerState:1,duration:199,currentTime:7,...info}})
  assert(!send({}).time)
  assert(send({videoId:film.id,duration:195}).hold)
  assert(!send({}).time)
  assert.equal(send({videoId:film.id}).time.now,7000)
  assert(send({adPlaying:true,currentTime:9}).hold)
  assert(send({currentTime:13}).hold)
  assert.equal(send({videoId:film.id,currentTime:13}).time.now,13000)
})
