import {test} from 'node:test'
import assert from 'node:assert/strict'
import { optimizeTrade, tradeTokens } from '../src/features/trade/matching.ts'
import { analyzeUnit, buildUnitIndex } from '../src/features/dimension/model.ts'
import { motionSpec } from '../src/features/studio/motionScene.ts'
import { muxVp8 } from '../src/features/studio/vp8Webm.ts'

test('trade matching finds an augmenting path that a partner-by-partner assignment misses',()=>{
  const result=optimizeTrade({wish:['target-a','target-b'],owned:['offer-x','offer-y']},[
    {index:1,owned:['target-a','target-b'],wish:['offer-x']},
    {index:2,owned:['target-a'],wish:['offer-y']},
  ])
  assert.equal(result.count,2)
  assert.equal(result.agreement,100)
  assert.deepEqual(result.peers.map(row=>[row.index,row.receive,row.offer]),[
    [1,['target-b'],['offer-x']],[2,['target-a'],['offer-y']],
  ])
})
test('trade matching never spends a single physical card twice or leaves an unbalanced peer',()=>{
  const result=optimizeTrade({wish:['aaa','bbb','bbb'],owned:['xxx','xxx']},[
    {index:1,owned:['aaa'],wish:['xxx']},{index:2,owned:['bbb'],wish:['xxx']},{index:3,owned:['bbb'],wish:[]},
  ])
  assert.equal(result.count,1)
  assert.equal(result.coverage,50)
  assert.equal(result.agreement,67)
  assert.ok(result.peers.every(row=>row.receive.length===row.offer.length))
  assert.throws(()=>optimizeTrade({wish:Array.from({length:25},(_,index)=>String(index)),owned:[]},[]))
})
test('trade URLs preserve peer line numbers and parse only recognized share tokens',()=>{
  const result=tradeTokens(['https://example.org/room/#/my/shared?share=w1-a','w1-a','javascript:invalid','https://example.org/?share=w1-b'].join('\n'))
  assert.deepEqual(result,[{index:1,token:'w1-a'},{index:3,token:''},{index:4,token:'w1-b'}])
  assert.throws(()=>tradeTokens(Array(13).fill('w1-a').join('\n')))
})
test('Dimension counts joint archival evidence, excludes future events and rejects duplicates',()=>{
  const origin={date:'2024-05-08',source:'https://example.org/'}
  const members=['S01','S02']
  const index=buildUnitIndex({
    dimensions:[{id:'unit',title:'Unit',kind:'group',members,...origin}],seasons:[],
    signals:[
      {id:'signal-a',title:'Signal A',kind:'signal',official:true,members,date:'2024-05-09'},
      {id:'signal-b',title:'Signal B',kind:'signal',official:false,members,date:'2024-05-08'},
    ],
    gravity:[{id:'gravity',title:'Candidates',members,...origin}],
    activities:[
      {id:'past',title:'Event',type:'tour',status:'confirmed',members,...origin},
      {id:'future',title:'Event',type:'tour',status:'confirmed',members,...origin,date:'2030-01-02'},
    ],
  })
  const pair=analyzeUnit(index,members,'2026-12-06')
  const group=analyzeUnit(index,[...members,'S03'],'2026-12-06')
  assert.deepEqual(pair.counts,{dimension:1,signal:1,activity:1,gravity:1})
  assert.equal(group.supported,1)
  assert.equal(group.pairs,3)
  assert.ok(group.points<pair.points)
  assert.equal(analyzeUnit(index,['S03','S04'],'2026-12-06').concept,'open')
  assert.throws(()=>analyzeUnit(index,['S01','S01'],'2026-12-06'))
  assert.throws(()=>analyzeUnit(index,['S01','S25'],'2026-12-06'))
})
test('motion metadata defines a 150-frame loop and the muxer enforces timestamps and initial keyframes',async()=>{
  assert.equal(motionSpec.fps*motionSpec.durationMs/1000,150)
  const bytes=Uint8Array.of(0x10,0x12,0x18)
  const file=muxVp8([{time:0,bytes,key:true},{time:33333,bytes,key:false}],720,960,30,5000)
  assert.equal(file.type,'video/webm')
  assert.deepEqual(new Uint8Array((await file.arrayBuffer()).slice(0,4)),Uint8Array.of(0x1a,0x45,0xdf,0xa3))
  assert.throws(()=>muxVp8([{time:0,bytes,key:false}],720,960,30,5000))
  assert.throws(()=>muxVp8([{time:0,bytes,key:true},{time:5_000_000,bytes,key:false}],720,960,30,5000))
})
