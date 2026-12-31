import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roomPhotos} from '../scripts/lib/cosmoRoom190.mjs'
import posts from '../scripts/lib/roomIndex190.mjs'
import {photoGroups} from '../src/features/members/photoGroups.ts'

const {members}=JSON.parse(readFileSync(new URL('../src/data/core.json',import.meta.url)))
const day='2026-12-31'
test('Room links keep the original post, caption date and frame for each member',()=>{
 const photos=roomPhotos([],members,day)
 assert.equal(new Set(photos.map(p=>p.source)).size,posts.length)
 assert.equal(photos.length,posts.flatMap(r=>r[6]).filter(Boolean).length)
 assert.equal(new Set(photos.map(p=>p.image)).size,photos.length)
 assert.equal(new Set(photos.map(p=>p.id)).size,photos.length)
 assert.deepEqual([...new Set(photos.flatMap(p=>p.members))].sort(),members.map(m=>m.id).sort())
 for(const p of photos){
  assert.deepEqual(photoGroups(p),['social','post','cosmoRoom'])
  assert.match(p.source,/^https:\/\/x\.com\/(gapyeonghaus|S21Base)\/status\/\d{19}$/)
  const [mid,en,date,handle,post,tagged,files]=posts.find(r=>p.source.endsWith('/'+r[4]))
  const i=Number(p.id.slice(-2))
  assert.deepEqual(p.members,[mid])
  assert.equal(p.date,date)
  assert.equal(p.source,'https://x.com/'+handle+'/status/'+post)
  assert.equal(p.title,'COSMO Room #'+en+'　'+i+'/'+files.length)
  assert.deepEqual(p.roomPost.tagged,tagged)
  assert.ok(p.roomPost.posted<=day)
  assert.ok(p.image.startsWith('https://pbs.twimg.com/media/'+files[i-1].split('.')[0]+'?'))
  assert.equal(p.original,p.image.replace('name=small','name=orig'))
  assert.equal(p.high,p.image.replace('name=small','name=large'))
 }
 assert.deepEqual(roomPhotos(photos,members,day),photos)
})
test('Room data validation, duplicate handling, date cutoff and skipped frames',()=>{
 const first=posts[0]
 const rows=roomPhotos([],members,day,[first])
 const prev={...rows[0],id:'before',source:rows[0].source.replace('x.com','twitter.com')+'/photo/1'}
 assert.deepEqual(roomPhotos([prev],members,day,[first]),[prev])
 const alias={id:'legacy',image:prev.image.split('?')[0]+'.jpg',date:prev.date}
 assert.equal(roomPhotos([alias],members,day,[first]).length,rows.length)
 assert.deepEqual(roomPhotos([],members,'2022-01-01',[first]),[])
 for(const [ix,val] of [[0,'S00'],[1,'wrong'],[2,'2026-02-30'],[2,'2025-01-01'],[3,'triplescosmos'],[4,'123'],[5,[first[0]]],[5,['S25']],[6,['../a.jpg']],[6,[null]]]){
  assert.throws(()=>roomPhotos([],members,day,[first.with(ix,val)]))
 }
 assert.throws(()=>roomPhotos([],members,day,[first,first]))
 const [kept]=roomPhotos([],members,day,[first.with(6,[null,first[6].find(Boolean)])])
 assert.ok(kept.id.endsWith('-02')&&kept.title.endsWith('2/2'))
})
