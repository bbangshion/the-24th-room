import assert from 'node:assert/strict'
import {test} from 'node:test'
import {verify,retry,siteRoot} from '../src/features/operations220/probe.mjs'
import {baseFiles,digest,isRelease,safeName} from '../src/features/operations220/seal.mjs'
import {record,summary,sourceState,PERIOD,WINDOW} from '../src/features/operations220/monitor.mjs'
const start=Date.parse('2027-01-01T00:00:00Z')
const iso=t=>new Date(t).toISOString()
function fixture(){
 const files=new Map()
 for(const p of [...baseFiles,'assets/index-test.js'])files.set(p,Buffer.from(p==='data/coverage216.json'?JSON.stringify({profiles:24,issues:[],rows:{}}):'verified'))
 const data={version:'22.0',schema:1,release:'1876-1',builtAt:iso(start),checks:[...files].map(([path,b])=>({path,bytes:b.length,sha256:digest(b)}))}
 const body=Buffer.from(JSON.stringify(data))
 files.set('data/release220.json',body)
 const read=async u=>{const b=files.get(u.pathname.slice(1));return b?new Response(b):new Response('',{status:404})}
 return {data,files,run:()=>verify('http://127.0.0.1:4000/',digest(body),read)}
}
test('22.0 mixed release, changed image and missing index never receive a verified release receipt',async()=>{
 const {data,files,run}=fixture()
 assert.ok(isRelease(data))
 assert.equal((await run()).release,'1876-1')
 const photo='media/albums/andless.webp',pic=files.get(photo)
 files.set(photo,Buffer.from('replaced'))
 await assert.rejects(run,/mixed/)
 files.set(photo,pic);files.delete('data/brief212.json')
 await assert.rejects(run,/missing/)
 files.set('data/release220.json',Buffer.from('{}'))
 await assert.rejects(run,/version/)
 for(const name of ['../site','data/../secret.json','data//a.json','https://foreign.tld/a.json','script.exe'])assert.equal(safeName(name),false)
 assert.throws(()=>siteRoot('https://untrusted.example/'))
})
test('22.0 one recovery decision after repeatable failures, transient network and old release are not rollback triggers',async()=>{
 const noop=async()=>{}
 for(const message of ['mixed','missing','network','version']){
  let calls=0
  const r=await retry(async()=>{calls++;throw Error(message)},noop)
  assert.equal(calls,3);assert.equal(r.ok,false);assert.equal(r.recover,['mixed','missing'].includes(message))
 }
 let n=0
 const v=await retry(async()=>{if(!n++)throw Error('missing');return {release:'1-1'}},noop)
 assert.ok(v.ok&&!v.recover)
})
test('22.0 failed checks stay failed within a slot, skipped quarters reduce availability and idle polls are excluded',()=>{
 const a=record([],{at:start,ok:false,reason:'mixed',live:{gravity:'idle'}})
 const b=record(a,{at:start+4000,ok:true,live:{gravity:'idle'}})
 const c=record(b,{at:start+PERIOD*2,ok:true,live:{gravity:'recent'}})
 const s=summary(c,start+PERIOD*2)
 assert.equal(s.expected,3);assert.equal(s.passed,1);assert.equal(s.missing,1)
 assert.equal(s.sources.gravity.expected,2);assert.equal(s.sources.gravity.fresh,1)
 assert.equal(summary(c,start+WINDOW*PERIOD).expected,WINDOW)
 assert.equal(summary([],start).last,null)
})
test('22.0 source age requires a successful, nonfuture read, marker counted once',()=>{
 const row={state:'ok',throughAt:iso(start),marker:{id:'one',publishedAt:iso(start+120000)}}
 const rows={ig:row,x:{...row,state:'failed'},one:{...row,throughAt:iso(start+1)}}
 const s=sourceState(rows,{},start)
 assert.equal(s.x,0);assert.equal(s.ig,1);assert.equal(s.one,0)
 assert.equal(sourceState(rows,{},start+1800001).ig,0)
 let hist=record([],{at:start,ok:true})
 for(const k of [1,2,3])hist=record(hist,{at:start+k*PERIOD,rows,ok:true})
 const agg=summary(hist,start+3*PERIOD).sources
 assert.equal(agg.ig.markers,1);assert.equal(agg.ig.onTime,1);assert.equal(agg.x.markers,0)
})
