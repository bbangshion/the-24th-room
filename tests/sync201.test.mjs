import test from 'node:test'
import assert from 'node:assert/strict'
import {archiveMVIds} from '../src/data/pulseSources.ts'
import {mvCues201} from '../src/data/mvCues201.ts'
import {bits,distribution,voices} from '../src/features/media/mvParts197.ts'
import {stage200,reviewDraft} from '../src/features/media/partCheck200.ts'
import {align201,guide201,fine201} from '../src/features/media/sync201.ts'

const id='pTycfmVzdl8',guide=guide201(id),duration=200158
test('20.1 every synced edition has exact boundaries and conserved elapsed time',()=>{
  let switches=0,ties=0,breaks=0
  assert.equal(Object.keys(mvCues201).length,19)
  for(const [video,cue] of Object.entries(mvCues201)){
    assert(archiveMVIds.includes(video))
    const order=guide201(video),{source,live,linked}=align201(video,order,cue.duration)
    assert(linked)
    assert.equal(stage200(video),'preview')
    assert(!reviewDraft({id:video,members:[]},live,cue.duration,0))
    assert.deepEqual(source.map(x=>x[0]),cue.at)
    assert(live.every(([ms],i)=>ms>(live[i-1]?.[0]??0)&&ms<=cue.duration))
    assert.equal(distribution(live,cue.at[0]-1).mask,0)
    assert.equal(distribution(live,cue.at.at(-1)).mask,0)
    const timeline=new Map()
    order.order.forEach((ids,i)=>{
      const ms=cue.at[i]
      if(timeline.has(ms))ties++
      timeline.set(ms,(timeline.get(ms)??0)|bits(ids));switches++
    })
    timeline.set(cue.at.at(-1),0)
    for(const [a,b] of cue.gaps){
      const active=distribution(live,a-1)
      assert(active.mask)
      assert.equal(distribution(live,a).mask,0)
      assert.equal(distribution(live,b-1).mask,0)
      assert.deepEqual(distribution(live,b).total,distribution(live,a).total)
      if(!timeline.has(b))timeline.set(b,active.mask)
      timeline.set(a,0)
      breaks++
    }
    const sums=Array(25).fill(0)
    let prior=0,last=0
    for(const [ms,mask] of [...timeline].sort((a,b)=>a[0]-b[0])){
      assert.equal(distribution(live,ms-1).mask,prior)
      const now=distribution(live,ms)
      for(const n of voices(prior))sums[n]+=ms-last
      assert.equal(now.mask,mask)
      assert.deepEqual(now.total,sums)
      prior=mask;last=ms
    }
    assert.deepEqual(distribution(live,cue.duration).total,sums)
    assert.deepEqual(align201(video,order,Math.round(cue.duration/1000)*1000).source,source)
  }
  assert.deepEqual([switches,ties,breaks],[783,5,5])
})
test('20.1 Are You Alive resumes the same singer and never counts the scene',()=>{
  const {live}=align201(id,guide,duration)
  const at=ms=>voices(distribution(live,ms).mask)
  assert.deepEqual([2884,2885,4984,4985,23685].map(at),[[],[11],[11],[0],[7]])
  assert.deepEqual([109549,109550,113324,113325,120160].map(at),[[5],[],[],[5],[8]])
  const {live:gnd}=align201('2tda_TCjz8w',guide201('2tda_TCjz8w'),224140)
  assert.deepEqual(distribution(gnd,122245).total,distribution(gnd,142698).total)
  assert(gnd.some(([at])=>at===143248))
})
test('20.1 fine timing is per edition, signed, bounded and respects explicit marks',()=>{
  for(const x of [NaN,Infinity,10,-.1,3550,-4000])assert.equal(fine201(x),0)
  for(const delta of [-50,0,50,3000]){
    const a=align201(id,guide,duration,[],[],delta)
    assert.equal(a.source[0][0],2885+delta)
    assert.equal(distribution(a.live,109550+delta).mask,0)
    assert.equal(distribution(a.live,113325+delta).mask,1<<5)
    const pinned=align201(id,guide,duration,[[1,5000]],[],delta)
    assert.equal(pinned.source[1][0],5000)
  }
  const edit=align201(id,guide,duration,[[2,23735]])
  assert.deepEqual(edit.source.slice(0,4).map(r=>r[0]),[2885,4985,23735,28285])
  const personal=align201(id,guide,duration,[[0,2000],[1,10000],[3,14000]],[[1,8000]])
  assert.equal(distribution(personal.live,9000).mask,0)
  assert.equal(personal.source[3][0],14000)
  assert(personal.live.every((r,i)=>r[0]>(personal.live[i-1]?.[0]??-1)))
})
test('20.1 exact edition identity and duration gate the map even when two cuts have equal lengths',()=>{
  const jp='QYJROwbyeHQ'
  assert.equal(guide201(jp),undefined)
  assert.deepEqual(align201(jp,guide201(jp),190856).live,[])
  assert.equal(align201('6q8UMVXhXsE',guide201('6q8UMVXhXsE'),190856).source[0][0],965)
  const touch='xYXqVV4biGY'
  assert.deepEqual(align201(touch,guide201(touch),188271).source[0],[9725,1<<4,1])
  assert.deepEqual(voices(bits(guide201(touch).order.flat())),[0,1,3,4,6,14])
  assert(!align201(id,guide,199000).linked)
  assert(!align201(id,guide,0).live.length)
  assert.deepEqual(align201(id,undefined,duration).live,[])
})
