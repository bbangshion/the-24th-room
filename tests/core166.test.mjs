import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {hasCandidate} from '../scripts/edition-probe166.mjs'
import {additions,mergeRefs,markEditions} from '../scripts/objekt166.mjs'
import {fetchDiscoveryPage} from '../scripts/sync-instagram.mjs'
import {syncInstagramHistory} from '../scripts/lib/instagram-history.mjs'
import {offlineWorker} from '../scripts/shell166.mjs'

const today='2026-12-30'
const when=new Date(today+'T06:00:00Z')
const row=(id,season='Divine02')=>({id,season,klass:'Double',serial:'323Z',date:today})
const a=row('old-001'),b=row('new-002','New'),c=row('new-003','New')
const ref=r=>[r.id,'online',false]
async function temp(t){
  const d=await mkdtemp(join(tmpdir(),'edition-test-'))
  t.after(()=>rm(d,{recursive:true,force:true}))
  return d
}
test('16.6 detects new editions on the KST boundary and only for tripleS',()=>{
  const check=x=>hasCandidate({collections:[{artist:'triples',slug:b.id,onOffline:'online',hasAudio:false,createdAt:today+'T14:59:59Z',...x}]},[ref(a)],when)
  assert.equal(check({}),true)
  assert.equal(check({slug:a.id}),false)
  assert.equal(check({artist:'other'}),false)
  assert.equal(check({createdAt:today+'T15:00:00Z'}),false)
  assert.equal(check({createdAt:'?'}),false)
})
test('16.6 preserves a partial catalogue, identifies a season once and rejects duplicate IDs',()=>{
  assert.deepEqual(additions([a],[b,c]),{fresh:[b,c],seasons:['New']})
  assert.deepEqual(mergeRefs([ref(a)],[ref(b)],[b]),[ref(b),ref(a)])
  assert.throws(()=>mergeRefs([ref(a)],[ref(b),ref(b)],[a,b]))
  assert.throws(()=>mergeRefs([],[ref(c)],[a,b]))
  assert.throws(()=>additions([a],[a,b,b]))
})
test('16.6 a baseline is not a mint, same-day arrivals accumulate and a repeat is a no-op',async t=>{
  const dir=await temp(t)
  const read=async()=>JSON.parse(await readFile(join(dir,'objekt-changes.json')))
  await markEditions([a],[a],[ref(a)],today,dir)
  assert.equal((await read()).baseline,true)
  await markEditions([a],[a,b],[ref(b)],today,dir)
  await markEditions([a,b],[a,b,c],[ref(c)],today,dir)
  assert.deepEqual(await read(),{schema:1,baseline:false,day:today,keys:[b.id,c.id],seasons:['New']})
  assert.equal(await markEditions([a,b,c],[a,b,c],[ref(c)],today,dir),false)
  const refs=JSON.parse(await readFile(join(dir,'objekt-reference.json')))
  assert.equal(refs.length,3)
  await assert.rejects(markEditions([a,b],[a,b,c],[ref(c),ref(c)],today,dir))
  assert.deepEqual(JSON.parse(await readFile(join(dir,'objekt-reference.json'))),refs)
})

const host='https://scontent.cdninstagram.com/v/'
const parent={id:'10001',media_type:'CAROUSEL_ALBUM',permalink:'https://www.instagram.com/p/Check166/',timestamp:today+'T00:00:00Z',media_url:host+'cover.jpg'}
const child=n=>({id:String(n),media_type:'IMAGE',media_url:host+n+'.jpg'})
async function instagram({budget={left:1},adjust={},original=parent,usage=0}={}){
  let calls=0
  const out=await fetchDiscoveryPage({owner:'12345678',token:'fixture-only',repairRecent:true,now:when,budget,fetcher:async url=>{
    assert.ok(!url.href.includes('fixture-only'))
    const data=++calls===1?[original]:[{...parent,children:{data:[child(1),child(2)]},...adjust}]
    return Response.json({business_discovery:{username:'triplescosmos',media:{data}}},{headers:{'x-app-usage':JSON.stringify({call_count:usage})}})
  }})
  return {calls,assets:out.snapshot.items[0].assets,near:out.nearLimit,snapshot:out.snapshot}
}
test('16.6 recent albums repair only on the same parent, permalink and child prefix',async()=>{
  const budget={left:1}
  const res=await instagram({budget})
  assert.deepEqual(res.assets.map(x=>x.original),[host+'1.jpg',host+'2.jpg'])
  assert.equal(budget.left,0)
  for(const adjust of [{id:'other'},{permalink:'https://www.instagram.com/p/Wrong166/'},
    {children:{data:[child(1),child(1)]}},{children:{data:[child(1),child(2)],paging:{next:'more'}}},
    {children:{data:[child(1),{...child(2),media_url:host+'gone.jpg?oe=11111111'}]}}]){
    assert.equal((await instagram({adjust})).assets.length,1)
  }
  assert.equal((await instagram({original:{...parent,children:{data:[child(3)]}}})).assets.length,1)
  assert.equal((await instagram({original:{...parent,children:{data:[child(1),child(1)]}}})).assets.length,1)
})
test('16.6 usage limit and exhausted budget prevent optional requests',async()=>{
  assert.equal((await instagram({budget:{left:0}})).calls,1)
  const atLimit=await instagram({usage:80})
  assert.equal(atLimit.calls,1)
  assert.ok(atLimit.near)
})
test('16.6 incomplete months resume after six hours, without losing a recovered photo',async t=>{
  const folder=await temp(t)
  const prior=(await instagram({budget:{left:0}})).snapshot
  const richer=(await instagram()).snapshot
  const q={folder,recent:prior,scan:true,repairGaps:true,now:when}
  const init=await syncInstagramHistory({...q,readPage:async()=>({snapshot:prior})})
  assert.equal(init.partial,1)
  let calls=0
  const scan=h=>syncInstagramHistory({...q,resumeOnly:true,now:new Date(+when+h*3600000),readPage:async()=>{calls++;return {snapshot:richer}}})
  await scan(5)
  assert.equal(calls,0)
  const r=await scan(6)
  assert.equal(r.repaired,1)
  assert.equal(r.partial,0)
  await scan(13)
  assert.equal(calls,1)
  assert.equal(JSON.parse(await readFile(join(folder,'2026-12.json'))).items[0].assets.length,2)
})
test('16.6 shell changes on HTML, CSS and worker edits and contains no unrelated files',async()=>{
  const sw=await readFile('scripts/platform-worker.js','utf8')
  const html='<script src="./assets/index-aaaaaaaa.js"></script><link href="./assets/main-bbbbbbbb.css"><link href="./assets/main-bbbbbbbb.css">'
  const id=(s,t=sw)=>offlineWorker(s,t).match(/const cacheName = prefix \+ '([a-f0-9]+)'/)[1]
  assert.equal(id(html),id(html))
  assert.notEqual(id(html),id(html.replace('bbbbbbbb','cccccccc')))
  assert.notEqual(id(html),id(html+'<!-- updated -->'))
  assert.notEqual(id(html),id(html,sw+'\n'))
  assert.deepEqual(JSON.parse(offlineWorker(html,sw).match(/const shell = (.+)/)[1]),['./index.html','./assets/index-aaaaaaaa.js','./assets/main-bbbbbbbb.css'])
  assert.throws(()=>offlineWorker('<html/>',sw))
})
test('16.6 saves the parent cursor when the final compact request is spent, then resumes',async t=>{
  const folder=await temp(t)
  const q={folder,cursorFile:join(folder,'cursor.json'),scope:'test166',now:when,scan:true,repairGaps:true}
  const budget={left:1}
  let calls=0
  const first=await syncInstagramHistory({...q,readPage:()=>fetchDiscoveryPage({owner:'12345678',token:'fixture-only',
    now:when,history:true,expanded:true,budget,fetcher:async()=>{
      const n=++calls
      const data=[n===1?parent:{...parent,children:{data:[child(1),child(2)]}}]
      return Response.json({business_discovery:{username:'triplescosmos',media:{data,paging:{cursors:{after:n===1?'parentTwo':'ignored'}}}}})
    }})})
  assert.equal(calls,2)
  assert.equal(first.warning,'HISTORY_PAGE_BUDGET')
  assert.equal(first.complete,false)
  assert.equal(JSON.parse(await readFile(q.cursorFile)).after,'parentTwo')
  const done=await syncInstagramHistory({...q,resumeOnly:true,readPage:async({after})=>{
    assert.equal(after,'parentTwo')
    return {snapshot:{items:[]}}
  }})
  assert.equal(done.complete,true)
  assert.equal(done.count,1)
  await assert.rejects(readFile(q.cursorFile),{code:'ENOENT'})
})
