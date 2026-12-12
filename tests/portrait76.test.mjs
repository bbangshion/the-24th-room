import test from 'node:test'
import assert from 'node:assert/strict'
import { decodePhotos, mergeAppearances, portraitsForSync } from '../scripts/archive-os/portraits.ts'
import { photoGroups } from '../src/features/members/photoGroups.ts'
const source=await portraitsForSync([])
test('All twenty member galleries contain promotional and credited fansite photos',()=>{
  for(let n=1;n<=24;n++){
    if([12,19,20,21].includes(n))continue
    const id='S'+String(n).padStart(2,'0')
    const photos=source.photos.filter(p=>p.members.includes(id))
    assert.ok(photos.length>=300,id)
    assert.ok(photos.some(p=>p.collection==='concept'),id)
    assert.ok(photos.some(p=>p.collection==='fan' && p.credit),id)
    assert.ok(photos.some(p=>p.members.length===1),id)
  }
  assert.ok(source.photos.filter(p=>photoGroups(p).includes('post')).length>=300)
  assert.equal(new Set(source.photos.map(p=>p.original)).size,source.photos.length)
  assert.equal(source.photos.some(p=>/cosmo[_ -](polaroid|exclusive|chat|talk)|fromm/i.test(p.original)),false)
})
test('Re-running the backfill preserves IDs, appearance tags and the prior snapshot',async()=>{
  assert.deepEqual((await portraitsForSync(source.photos)).photos,source.photos)
  const [id,links]=source.appearances.entries().next().value
  const baseline=[{id,members:['S12']}]
  const merged=mergeAppearances(baseline,source.appearances)
  assert.ok(links.every(member=>merged[0].members.includes(member)))
  assert.deepEqual(baseline[0].members,['S12'])
  assert.deepEqual(mergeAppearances(merged,source.appearances),merged)
})
test('No empty chunks, unverifiable hosts, duplicate IDs or invalid dates',()=>{
  const batch=source.photos.slice(0,6).map(row=>[row])
  assert.throws(()=>decodePhotos([],{}))
  assert.throws(()=>decodePhotos([[],...batch.slice(1)],{}))
  for(const patch of [{members:['S25']},{source:'https://invalid.invalid/a'},{original:'javascript:void(0)'},{date:'2024-02-31'},{id:batch[1][0].id}]){
    assert.throws(()=>decodePhotos([[{...batch[0][0],...patch}],...batch.slice(1)],{}))
  }
})
