import test from 'node:test'
import {pinPart,readAnchors,previewParts} from '../src/features/media/partTiming198.ts'
import assert from 'node:assert/strict'
import {archiveMVIds} from '../src/data/pulseSources.ts'
import {partOrder197} from '../src/data/partOrder197.ts'
import {readCues} from '../src/features/os/cues.ts'
import {bits,voices,mark,distribution,packParts,unpackParts,creditCounts,labelledParts} from '../src/features/media/mvParts197.ts'

const film='pTycfmVzdl8'
test('19.7 part order matches exact MV editions and never fabricates timing',()=>{
 const known=archiveMVIds.map(partOrder197).filter(Boolean)
 assert.equal(known.length,18)
 assert.equal(known.reduce((n,row)=>n+row.order.length,0),763)
 assert.ok(known.every(row=>!('reference' in row)))
 assert.deepEqual(partOrder197(film).order.slice(0,4),[[11],[0],[7],[18]])
 assert.equal(partOrder197('6q8UMVXhXsE').order[0][0],21)
 for(const id of ['QYJROwbyeHQ','xYXqVV4biGY','DFx9isenQx8','__proto__','constructor'])assert.equal(partOrder197(id),undefined)
 for(const {order,weights} of known){
  assert.equal(order.length,weights.length)
  assert.ok(weights.every(n=>Number.isSafeInteger(n)&&n>0))
  assert.ok(order.length>10)
  for(const part of order){
   assert.ok(part.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=24))
   assert.deepEqual(voices(bits(part)),[...part].sort((a,b)=>a-b))
  }
 }
 assert.deepEqual(creditCounts([[0],[1,2],[2],[1,0]]).slice(0,3),[2,2,2])
})
test('19.7 distribution supports simultaneous credits, silence, seeking and replays',()=>{
 const parts=[[3000,bits([20]),1],[4500,bits([20,21]),2],[5350,1,3],[6650,0,3],[7100,bits([24]),4]]
 const snapshot=distribution(parts,5700)
 assert.equal(snapshot.total[20],2350)
 assert.equal(snapshot.total[21],850)
 assert.equal(snapshot.total[0],350)
 assert.equal(snapshot.sum,3200)
 assert.equal(snapshot.mask,1)
 assert.equal(distribution(parts,6650).mask,0)
 assert.equal(distribution(parts,3000).sum,0)
 assert.equal(distribution(parts,3900).sum,900)
 assert.equal(distribution(parts,8000).total[24],900)
 assert.deepEqual(distribution(parts,5700),snapshot)
 assert.deepEqual(mark(mark([],parts[0]),[3100,parts[0][1],1]),[parts[0]])
 assert.deepEqual(mark(parts,[4500,bits([20]),1]),[parts[0],...parts.slice(2)])
 assert.deepEqual(mark([],[-1,1,0]),[])
})
test('19.7 share data is edition bound, size limited and strictly validated',()=>{
 const cuts=[[0,bits([1,24]),1],[55,1,2],[640,0,2]]
 const s=packParts(film,cuts)
 assert.deepEqual(unpackParts(film,s),cuts)
 assert.equal(unpackParts(archiveMVIds[0],s),null)
 for(const bad of ['','0_0_1','0_1_1-0_2_2','0_1_1-1_1_2','0_zzzzz_0','0_1_1-x','a_1_0-1_2_0','0_1_0'.repeat(2000),'0_1_zz'])assert.equal(unpackParts(film,film+'~'+bad),null)
})
test('19.7 timestamped captions keep milliseconds and merge overlapping labels without duplicate credit',()=>{
 const cues=readCues(film,['00:00:01,220 --> 00:00:03,400\n[S20]','00:02.000 --> 00:04.210 align:start\n[시온 / 김채원]','00:05.000 --> 00:06.000\n[unknown]','00:06.000 --> 00:07.000\nmentions 시온'].join('\n\n'))
 const aliases=new Map([['s20',20],['시온',20],['김채원',21]])
 const parts=labelledParts(film,[...cues,{...cues[0],endMs:undefined},{...cues[0],kind:'note',endMs:6000}],aliases)
 assert.deepEqual(parts,[[1220,bits([20]),0],[2000,bits([20,21]),0],[4210,0,0]])
 assert.deepEqual(labelledParts('QYJROwbyeHQ',cues,aliases),[])
 assert.equal(distribution(parts,5000).sum,5200)
})
test('19.7 interrupted recordings cannot silently extend to the end of the MV',async()=>{
 const {closeDraft}=await import('../src/features/media/mvParts197.ts')
 assert.deepEqual(closeDraft([[1000,4,1]],1000),[])
 assert.deepEqual(closeDraft([[1000,4,1],[3000,2,2]],3000),[[1000,4,1],[3000,0,1]])
 const rows=closeDraft([[1000,4,1]],4500)
 assert.equal(distribution(rows,200000).sum,3500)
 assert.deepEqual(closeDraft(rows,9999),rows)
})
test('19.8 duration based preview visits every credit once and rewinds deterministically',()=>{
 for(const id of archiveMVIds){
  const g=partOrder197(id)
  if(!g){assert.deepEqual(previewParts(g,207230),[]);continue}
  for(const duration of [161210,208501,312000]){
   const cuts=previewParts(g,duration)
   assert.equal(cuts.length,g.order.length+1)
   assert.equal(cuts[0][0],0)
   assert.deepEqual(cuts.at(-1),[duration,0,g.order.length])
   for(let i=0;i<g.order.length;i++){
     const [ms,flags,step]=cuts[i]
     assert.ok(cuts[i+1][0]>ms)
     assert.equal(bits(g.order[i]),flags)
     assert.equal(step,i+1)
     assert.equal(distribution(cuts,ms).mask,flags)
     assert.equal(distribution(cuts,cuts[i+1][0]-1).mask,flags)
   }
   assert.equal(distribution(cuts,duration).mask,0)
   assert.equal(distribution(cuts,1).step,1)
  }
 }
})
test('19.8 local corrections preserve neighboring anchors, intro, outro and relative lengths',()=>{
 const a=pinPart([],1,5000,3,24000)
 const b=pinPart(a,0,3500,3,24000)
 const c=pinPart(b,3,20000,3,24000)
 const g={weights:[1,2,1],order:[[11],[0],[20,21]]}
 const cuts=previewParts(g,24000,c)
 assert.deepEqual(cuts.map(x=>x[0]),[3500,5000,15000,20000])
 assert.equal(distribution(cuts,3499).mask,0)
 assert.equal(distribution(cuts,3500).mask,1<<11)
 assert.equal(distribution(cuts,15500).mask,bits([20,21]))
 assert.equal(distribution(cuts,22000).mask,0)
 assert.equal(pinPart(c,2,4300,3,24000),null)
 assert.equal(pinPart(c,1,20001,3,24000),null)
 assert.deepEqual(readAnchors([[0,0],[123,9000]],3),[])
 assert.deepEqual(readAnchors('invalid',3),[])
 for(const time of [NaN,-1,0,Infinity,3600000])assert.deepEqual(previewParts(g,time),[])
 assert.deepEqual(previewParts({...g,weights:[1,0,1]},24000),[])
})
