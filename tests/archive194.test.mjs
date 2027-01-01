import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {guide194,credits194} from '../scripts/lib/guideIndex194.mjs'
import {pressPhotos194,programmes194} from '../scripts/lib/archive194.mjs'
import {photoGroups} from '../src/features/members/photoGroups.ts'
const {members}=JSON.parse(readFileSync('src/data/core.json'))
const day='2027-01-01'
test('19.4 press photos have stable identities and real article links for the entire roster',()=>{
 const initial=pressPhotos194([],members,day)
 assert.equal(initial.length,955)
 assert.equal(new Set(initial.map(p=>p.image)).size,initial.length)
 assert.equal(new Set(initial.map(p=>p.source)).size,175)
 assert.equal(new Set(initial.flatMap(p=>p.members)).size,24)
 assert.ok(initial.every(p=>photoGroups(p).includes('press')&&p.credit.startsWith('iMBC')&&p.original.startsWith('https://talkimg.imbc.com/')))
 assert.deepEqual(pressPhotos194(initial,members,day),initial)
 const other={...initial[0],id:'other',image:initial[0].image+'?size=2',original:undefined}
 assert.equal(pressPhotos194([other],members,day).length,955)
 assert.equal(pressPhotos194([],members,'2022-12-01').length,0)
})
test('Guide positions never collide, including the one off-platform entry',()=>{
 assert.deepEqual(Object.values(guide194).map(a=>a.length),[869,67,62])
 assert.equal(guide194.SIGNAL[567],null)
 assert.equal(guide194.SSSIGNAL[30],'n-MZYbq2_Zc')
 const ids=Object.values(guide194).flat().filter(Boolean)
 assert.equal(new Set(ids).size,997)
 assert.ok(Object.keys(credits194).every(id=>ids.includes(id)))
 assert.deepEqual(credits194['1FnM5wXYDx8'],['S01','S13'])
 assert.equal(credits194.Jkvrh1ljG9c.length,24)
 const saved={id:guide194.SIGNAL[867],channel:'tripleS official',official:true,kind:'signal',title:'SIGNAL 261228',members:['S01']}
 assert.deepEqual(programmes194([saved],day,[])[0].members,['S01'])
})
test('An update keeps previously registered uploads and their alternate IDs',()=>{
 const rows=programmes194([],day)
 assert.equal(rows.length,14)
 assert.deepEqual(programmes194(rows,day),rows)
 assert.equal(rows.find(v=>v.id==='n-MZYbq2_Zc').members.length,10)
 const example={id:'example_123',kind:'signal',title:'A fan reaction',channel:'WAV',official:false,alternateIds:[rows[0].id],members:[]}
 const next=programmes194([example],day)
 assert.equal(next.length,14)
 assert.equal(next.find(v=>v.id===example.id).kind,'fan')
 assert.equal(next.some(r=>r.id===rows[0].id),false)
 assert.equal(programmes194([], '2023-02-11').length,0)
})
