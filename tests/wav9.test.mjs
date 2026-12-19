import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {readCues,parseTime} from '../src/features/os/cues.ts'
import {trainIntent} from '../src/features/os/intent.ts'
test('subtitles, timestamps and intent',()=>{
 assert.equal(parseTime('1:02:03.400'),3723)
 assert.equal(parseTime('00:63'),-1)
 assert.equal(readCues('abcDEFgh123','WEBVTT\n\n00:03.500 --> 00:04.500\n안녕')[0].sec,3)
 assert.equal(readCues('abcDEFgh123','1\r\n00:00:09,000 --> 00:00:10,000\r\n<b>Test</b>')[0].text,'Test')
 const test=trainIntent()
 assert.equal(test('하연과 채원이 함께 나온 2025년 SIGNAL'),'signal')
 assert.equal(test('시온 직캠'),'fancam')
 assert.equal(test('YeonJi photos'),'photo')
})
test('private snapshots, optimistic save, one vote and reciprocal offers',async()=>{
 const db=new PGlite()
 try{
 await db.exec("create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.uid',true),'')::uuid$$; grant usage on schema auth to authenticated,anon;")
 const migration=readFileSync('supabase/migrations/20261219090000_wav_os.sql','utf8')
 await db.exec(migration);await db.exec(migration)
 const run=async q=>(await db.query(q)).rows
 const login=async n=>db.exec("set role authenticated; set app.uid='00000000-0000-4000-8000-00000000000"+n+"'")
 await login(1)
 assert.equal((await run("select wav9_save('{}',0) n"))[0].n,1)
 await assert.rejects(run("select wav9_save('{}',0)"))
 assert.equal((await run("select wav9_save('{}',1) n"))[0].n,2)
 await run("select * from wav9_poll('S01')")
 assert.equal((await run("select * from wav9_poll('S21')")).length,1)
 await run("select wav9_offer('one',array['yyy','private'],array['xxx'])")
 await login(2)
 assert.equal((await run('select * from wav9_cloud')).length,0)
 assert.equal((await run('select * from wav9_trade')).length,0)
 await run("select wav9_offer('two',array['xxx'],array['yyy'])")
 assert.deepEqual(await run('select * from wav9_matches()'),[{nick:'one',send:['xxx'],receive:['yyy']}])
 await run('delete from wav9_trade')
 assert.equal((await run('select * from wav9_matches()')).length,0)
 await db.exec("reset app.uid;set role anon")
 await assert.rejects(run('select * from wav9_cloud'))
 await assert.rejects(run("select * from wav9_poll('S11')"))
 assert.equal((await run('select * from wav9_poll()'))[0].member,'S21')
 }finally{await db.close()}
})
