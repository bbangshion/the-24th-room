import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {parsePost} from '../scripts/sync-blog.mjs'
import {postLink} from '../src/data/officialBlog.ts'
test('Public article paragraphs exclude scripts and metadata',async()=>{
 const ref={id:'123456',slug:'test-123456',modified:'2026-12-17'}
 const post=await parsePost(ref,'<link rel="canonical" href="'+postLink(ref)+'"><h1>Photo</h1><div class="S_Content-xx"><p>오늘</p><p>사진</p><script>hidden</script><img src="https://cdn.publishingkit.net/upload/public/image-01"></div>')
 assert.equal(post.copy,'오늘\n사진')
})
test('WAV board separates signed-in roles, protects raw tables and counts hearts once',async()=>{
 const db=new PGlite()
 try{
 await db.exec("create role anon;create role authenticated; create schema auth;create table auth.users(id uuid primary key); insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');create function auth.uid() returns uuid language sql stable as $$select current_setting('app.uid')::uuid$$;grant usage on schema auth to authenticated")
 const sql=readFileSync('scripts/WAV-9.3.sql','utf8')
 await db.exec(sql);await db.exec(sql)
 const login=n=>db.exec("set role authenticated; set app.uid='00000000-0000-4000-8000-00000000000"+n+"'")
 const run=async(q,params=[])=>(await db.query(q,params)).rows
 await login(1)
 const id=(await run("select wav93_write('S21','test') id"))[0].id
 await assert.rejects(run("select wav93_write('S21','again')"))
 await login(2)
 await assert.rejects(run('select * from wav93_post'))
 for(const op of ['remove','like','like'])await run('select wav93_action($1,$2)',[id,op])
 const post=(await run("select * from wav93_board('S21',true)"))[0]
 assert.ok(!post.mine&&post.liked&&Number(post.hearts)===1&&!('owner' in post))
 await db.exec('set role anon')
 await assert.rejects(run("select * from wav93_board('S21')"))
 }finally{await db.close()}
})
