import test from 'node:test'
import assert from 'node:assert/strict'
import {expandPhotos,stamped} from '../scripts/lib/photoExpansion.mjs'
import {photoGroups} from '../src/features/members/photoGroups.ts'
import core from '../src/data/core.json' with {type:'json'}
import blog from '../content/official-blog.json' with {type:'json'}
import {existsSync} from 'node:fs'
const day='2026-12-24'
const rows=expandPhotos([],core,blog,day)
test('gallery expansion · dedup, reveal dates and local previews',()=>{
 assert.equal(rows.length,new Set(rows.map(x=>x.id)).size)
 assert.equal(rows.length,new Set(rows.map(x=>x.original.split('?')[0])).size)
 assert.equal(rows.length,expandPhotos(rows,core,blog,day).length)
 for(const m of core.members){
  const group=rows.filter(p=>p.members.includes(m.id))
  assert.ok(group.length>0)
  assert.ok(group.every(p=>!p.date||p.date>=m.reveal&&p.date<=day))
 }
 for(const p of rows.filter(p=>p.origin==='commons'))assert.ok(existsSync('public/'+p.image))
 assert.ok(rows.filter(p=>p.origin==='official-blog').every(p=>photoGroups(p).includes('blog')&&p.members.length<=1))
})
test('gallery expansion · invalid dates and source restrictions',()=>{
 assert.equal(stamped('KCW-260231-TSO-001.jpg'),undefined)
 assert.equal(stamped('KCW-260228-TSO-001.jpg'),'2026-02-28')
 assert.ok(!rows.some(p=>/fromm|cosmo[_-](chat|polaroid|exclusive)|[-_]CSM[-_]/i.test(p.original)))
 assert.equal(expandPhotos([],core,blog,'2023-01-01').filter(x=>x.date&&x.date>'2023-01-01').length,0)
})
