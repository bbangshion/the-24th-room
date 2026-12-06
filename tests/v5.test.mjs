import assert from 'node:assert/strict'
import test from 'node:test'
import ids from '../src/features/share/catalog-v1.json' with {type:'json'}
import { decodeShare,encodeShare,ShareUrlTooLong } from '../src/features/share/codec.ts'
import { matchSharedWav,validateSharedWav } from '../src/features/share/shareModel.ts'
import { analyzeChemistry,buildChemistryIndex } from '../src/features/chemistry/model.ts'
import { normalizeEvent } from '../scripts/lib/records.mjs'

test('portable collection keeps literal future IDs, edition order, and local date',()=>{
  const original={version:1,owned:[ids[0],ids.at(-1),'new-release-999'],wish:[ids[7]],since:'2024-02-29',
    exhibition:{title:'내 전시',intro:'녹색과 은색',paper:'umber',music:'s24',stops:['s24','s01-s20','s22']}}
  const result=encodeShare(original)
  assert.match(result,/^w1-[A-Za-z0-9_-]+$/)
  assert.ok(result.length<300)
  assert.deepEqual(decodeShare(result),validateSharedWav(original))
})

test('dense masks round-trip and oversized collections use the validated share file',()=>{
  assert.equal(ids.length,12331)
  const state={version:1,owned:ids,wish:ids.filter((_,index)=>index%2===0)}
  assert.deepEqual(decodeShare(encodeShare(state)),validateSharedWav(state))
  const extra=Array.from({length:4000},(_,i)=>`new-season-${i.toString(36).padStart(5,'0')}-not-in-the-frozen-index`)
  assert.throws(()=>encodeShare({version:1,owned:extra,wish:[]}),ShareUrlTooLong)
  assert.equal(validateSharedWav({version:1,owned:extra,wish:[]}).owned.length,4000)
})

test('malformed token and nonexistent date fail; trade candidates are two directional sets',()=>{
  assert.throws(()=>decodeShare('w1-invalid'))
  assert.throws(()=>decodeShare('w1-'+'a'.repeat(4000)))
  assert.throws(()=>encodeShare({version:1,owned:[],wish:[],since:'2025-02-29'}))
  assert.deepEqual(matchSharedWav({owned:['one','one'],wish:['two']},{owned:['two'],wish:['one']}),{guestToMe:['two'],meToGuest:['one']})
})

test('chemistry indexes only confirmed tags and episode-level members',()=>{
  const both=['S01','S24']
  const input={
    dimensions:[{id:'group',title:'Shared',kind:'group',date:'2024-01-01',source:'https://example.org',members:both}],
    signals:[
      {id:'not-checked',kind:'signal',title:'Unknown',official:true,members:['S01'],tagged:both,date:'2023-01-01'},
      {id:'both-appear',kind:'signal',title:'Confirmed',official:true,members:both,date:'2024-01-01'},
    ],
    seasons:[{id:'s1',members:both,episodes:[
      {id:'only-season',date:'2023-01-01',title:'Season roster'},
      {id:'episode-members',date:'2024-01-01',title:'Mission',steps:[{groups:[{members:both}]}]},
    ]}],
    activities:[],
  }
  const result=analyzeChemistry(buildChemistryIndex(input),both,'2026-12-06')
  assert.equal(result.signals,1)
  assert.equal(result.badges,1)
  assert.equal(result.first.date,'2024-01-01')
  assert.equal(result.meeting,undefined)
  assert.equal(result.shared.length,1)
  assert.equal(result.union,1)
})

test('first meeting requires a confirmed explicitly curated milestone',()=>{
  const row={id:'verified-first-meeting',title:'Reviewed member record',source:'https://example.org',date:'2026-01-01',type:'milestone',
    chemistryEvidence:'first-meeting',members:['S01','S24']}
  const era=()=>({})
  assert.equal(normalizeEvent(row,era).chemistryEvidence,undefined)
  const curated=normalizeEvent(row,era,undefined,false,true)
  assert.equal(curated.chemistryEvidence,'first-meeting')
  assert.equal(normalizeEvent({...row,members:['S01','S02','S24']},era,undefined,false,true),null)
  const result=analyzeChemistry(buildChemistryIndex({dimensions:[],signals:[],seasons:[],activities:[curated]}),['S01','S24'],'2026-12-06')
  assert.equal(result.meeting.id,'verified-first-meeting')
})
