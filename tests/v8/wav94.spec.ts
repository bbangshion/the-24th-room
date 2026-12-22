import {it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
it('isolates two WAV identities, handles conflicts, replaces votes and matches both sides',async()=>{
 const db=new PGlite()
 const a='00000000-0000-0000-0000-000000000001',b=a.slice(0,-1)+'2'
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);insert into auth.users values('${a}'),('${b}');
 create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
 grant usage on schema auth to authenticated;`)
 await db.exec(readFileSync('supabase/migrations/20261219090000_wav_os.sql','utf8'))
 const login=(id:string)=>db.exec(`set role authenticated;set test.uid='${id}'`)
 const rows=async(sql:string)=>(await db.query('select * from '+sql)).rows
 await login(a)
 await rows(`wav9_save('{"favorite":"S21"}',0)`)
 await rows("wav9_poll('S21')")
 await rows("wav9_offer('aa',array['aaa'],array['bbb'])")
 await login(b)
 expect(await rows('wav9_cloud')).toHaveLength(0)
 await rows("wav9_poll('S04')")
 expect(await rows("wav9_poll('S21')")).toEqual([expect.objectContaining({member:'S21',total:2})])
 await rows("wav9_offer('bb',array['bbb'],array['aaa'])")
 expect(await rows('wav9_matches()')).toEqual([{nick:'aa',send:['bbb'],receive:['aaa']}])
 await login(a)
 expect(await rows('wav9_cloud')).toEqual([expect.objectContaining({revision:1,payload:{favorite:'S21'}})])
 await rows("wav9_save('{}',1)")
 await expect(rows("wav9_save('{}',1)")).rejects.toThrow()
 expect(await rows('wav9_matches()')).toEqual([{nick:'bb',send:['aaa'],receive:['bbb']}])
 await db.exec('delete from wav9_trade')
 await login(b)
 expect(await rows('wav9_matches()')).toHaveLength(0)
 expect(await rows('wav9_trade')).toHaveLength(1)
 }finally{await db.close()}
},90000)
