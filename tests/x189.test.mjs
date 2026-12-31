import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {officialPhotos} from '../scripts/lib/xPortraits189.mjs'
import posts from '../scripts/lib/xIndex189.mjs'
import {photoGroups} from '../src/features/members/photoGroups.ts'

const {members}=JSON.parse(readFileSync(new URL('../src/data/core.json',import.meta.url)))
const day='2026-12-31'
test('X portraits preserve post ownership, member tags, order and original links for all 24 members',()=>{
 const rows=officialPhotos([],members,day)
 assert.equal(new Set(rows.map(p=>p.source)).size,posts.length)
 assert.equal(rows.length,posts.flatMap(p=>p[5]).filter(Boolean).length)
 assert.equal(new Set(rows.map(p=>p.image)).size,rows.length)
 assert.equal(new Set(rows.map(p=>p.id)).size,rows.length)
 assert.deepEqual([...new Set(rows.flatMap(p=>p.members))].sort(),members.map(m=>m.id).sort())
 for(const p of rows){
  assert.deepEqual(photoGroups(p),['social','post','officialX'])
  assert.match(p.source,/^https:\/\/x\.com\/triplescosmos\/status\/\d{19}$/)
  assert.ok(p.image.startsWith('https://pbs.twimg.com/media/'))
  assert.equal(p.original,p.image.replace('name=small','name=orig'))
  assert.equal(p.high,p.image.replace('name=small','name=large'))
  assert.equal(p.members.length,1)
  const post=posts.find(r=>p.source.endsWith('/'+r[1]))
  const pos=Number(p.id.at(-1))
  assert.equal(p.members[0],post[0])
  assert.equal(p.date,post[2])
  assert.ok(p.image.includes('/'+post[5][pos-1].split('.')[0]+'?'))
  assert.ok(p.title.endsWith(pos+'/'+post[5].length))
 }
 assert.deepEqual(officialPhotos(rows,members,day),rows)
})
test('Never duplicate an archived status or image variant, accept a wrong member or show future posts',()=>{
 const first=posts[0]
 const rows=officialPhotos([],members,day,[first])
 const original={...rows[0],id:'existing',source:rows[0].source.replace('x.com','twitter.com')+'/photo/1'}
 assert.deepEqual(officialPhotos([original],members,day,[first]),[original])
 const alias={...original,source:'https://example.org/item',image:original.image.split('?')[0]+'.jpg'}
 delete alias.high
 delete alias.original
 assert.equal(officialPhotos([alias],members,day,[first]).length,rows.length)
 assert.deepEqual(officialPhotos([],members,'2022-01-01',[first]),[])
 for(const [index,value] of [[0,'S00'],[1,'invalid'],[2,'2026-02-30'],[3,'NoMember'],[4,'오류'],[5,['../file.jpg']]]){
  assert.throws(()=>officialPhotos([],members,day,[first.with(index,value)]))
 }
 assert.throws(()=>officialPhotos([],members,day,[first,first]))
})
