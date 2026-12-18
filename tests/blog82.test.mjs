import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {blogRoot,filterPosts,postLink,validateCollection,validPhotos,postDay} from '../src/data/officialBlog.ts'
import {parseList,parsePost,plan,encode,reconcile} from '../scripts/sync-blog.mjs'
const ref={id:'123456',slug:'blog-entry-123456',modified:'2026-12-17'}
const url=postLink(ref)
const row='<url><loc>'+url+'</loc><lastmod>'+ref.modified+'</lastmod></url>'
const img='https://cdn.publishingkit.net/upload/public/image-01'
const html='<link rel="canonical" href="'+url+'"><meta property="article:published_time" content="2026-12-15T16:00:00Z">'+
  '<h1>[tripleS]  Sample &amp; day</h1><img src="https://cdn.publishingkit.net/logo.png">'+
  '<div class="S_Content-test"><p><img src="'+img+'"><img src="'+img+'?consumerId=PUBL-22896-B00001-123"></p><img src="'+img+'b"></div>'
const stored=validateCollection(JSON.parse(readFileSync('content/official-blog.json','utf8')))
test('All packaged posts use unique IDs, photo URLs and safe public links',()=>{
  assert.ok(stored.length>0)
  assert.ok(stored.every(p=>p.photos.length&&p.title&&validPhotos(p.photos)&&postLink(p).startsWith(blogRoot+'/')))
  assert.equal(validPhotos([img,img]),false)
  for(const bad of ['http://cdn.publishingkit.net/photo.jpg',img+'?signature=secret',img+'?consumerId=other','https://cdn.publishingkit.net.example.org/x.jpg',img+'/../a','javascript:alert(0)'])
    assert.equal(validPhotos([bad]),false)
})
test('Sitemap is independent of list page, rejects incomplete lists and outside origins',()=>{
  assert.deepEqual(parseList('<urlset>'+row+row+'</urlset>'),[ref])
  for(const invalid of ['<urlset>'+row,'<urlset/>','<urlset>'+row.replace(blogRoot,'https://example.org')+'</urlset>','<urlset>'+row.replace(ref.modified,'2026-02-31')+'</urlset>'])
    assert.throws(()=>parseList(invalid))
  assert.throws(()=>plan([ref],stored.slice(0,15)))
})
test('Official body only, in article order, deduplicated, KST date over lastmod',async()=>{
  const p=await parsePost(ref,html)
  assert.equal(p.title,'[tripleS] Sample & day')
  assert.deepEqual(p.photos,[img,img+'b'])
  assert.equal(postDay(p),'2026-12-16')
  const plain=html.replace('article:published_time','other')
  assert.equal(postDay(await parsePost(ref,plain)),ref.modified)
  await assert.rejects(()=>parsePost(ref,html.replace(url,url+'9')))
  await assert.rejects(()=>parsePost(ref,html.replace('S_Content-','unknown-')))
  await assert.rejects(()=>parsePost(ref,html.replace(img,'https://example.com/photo.jpg')))
})
test('Detection, changed post, idempotency, interrupted reads and removal',async()=>{
  const state=stored.slice(0,5)
  const refs=[ref,...state]
  const before=plan(refs,state)
  assert.equal(before.jobs.length,1)
  const after=await reconcile(state,before,async()=>html)
  assert.equal(after.length,state.length+1)
  const repeat=plan(refs,after)
  assert.equal(repeat.jobs.length,0)
  assert.equal(encode(await reconcile(after,repeat,async()=>assert.fail())),encode(after))
  const edit=plan([{...ref,modified:'2026-12-18'},...state],after)
  assert.equal(edit.jobs.length,1)
  assert.equal(encode(await reconcile(after,edit,async()=>'<html/>')),encode(after))
  const updated=await reconcile(after,edit,async()=>html.replace('Sample','Revised'))
  assert.match(updated.find(p=>p.id===ref.id).title,/Revised/)
  assert.equal((await reconcile(after,edit,async()=>null)).length,state.length)
  assert.equal((await reconcile(after,plan(state,after),async()=>assert.fail())).length,state.length)
  assert.ok(plan(refs,after,true,2).jobs.length>=3)
})
test('Date filters and Unicode title search work on the same records',async()=>{
  const p=await parsePost(ref,html)
  const next={...p,title:'[tripleS] 가을 스냅',id:'012',published:'2026-11-01'}
  const rows=[p,next]
  assert.equal(filterPosts(rows,'가을스냅','2026-11','new')[0],next)
  assert.equal(filterPosts(rows,'SAMPLE','2026-12-16','new')[0],p)
  assert.deepEqual(filterPosts(rows,'2026.11','','new'),[next])
  assert.equal(filterPosts(rows,'','','old')[0],next)
  assert.equal(filterPosts(rows,'','','new')[0],p)
})
