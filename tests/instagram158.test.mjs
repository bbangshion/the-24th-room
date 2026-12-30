import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fetchDiscoveryPage} from '../scripts/sync-instagram.mjs'
import {syncInstagramHistory} from '../scripts/lib/instagram-history.mjs'

const options={token:'test_ig_token',owner:'1234567',history:true,expanded:true,now:new Date('2026-12-30T00:00:00Z')}
const reply=(paging,data=[])=>Response.json({business_discovery:{username:'triplescosmos',media:{data,paging}}})
const reel={media_type:'VIDEO',permalink:'https://www.instagram.com/reel/OldClip158/',timestamp:'2023-03-10T00:00:00Z',caption:'Archive'}

test('Instagram cursor-only pages persist progress even across empty and duplicate batches',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'ig158-'))
  t.after(()=>rm(folder,{recursive:true,force:true}))
  const cursorFile=join(folder,'cursor.json')
  const requested=[]
  const fetcher=async url=>{
    assert.equal(url.origin,'https://graph.facebook.com')
    assert.equal(url.href.includes(options.token),false)
    requested.push(url.searchParams.get('fields'))
    switch(requested.length){
      case 1: return reply({cursors:{after:'FirstPage==' }},[reel])
      case 2: return reply({cursors:{after:'NextPage=='}},[reel])
      case 3: return reply({cursors:{after:'LastPage=='}},[])
      default: return reply({cursors:{before:'StopHere'}},[{...reel,permalink:'https://www.instagram.com/reel/OlderClip158/',timestamp:'2022-10-10T00:00:00Z'}])
    }
  }
  const scan=()=>syncInstagramHistory({folder,cursorFile,scope:'ig-test',scan:true,maxPages:1,now:options.now,
    readPage:args=>fetchDiscoveryPage({...options,...args,fetcher})})
  for(const after of ['FirstPage==','NextPage==','LastPage==']){
    const result=await scan()
    assert.equal(result.complete,false)
    assert.equal(result.changed,true)
    assert.equal(JSON.parse(await readFile(cursorFile,'utf8')).after,after)
  }
  const end=await scan()
  assert.equal(end.count,2)
  assert.equal(end.complete,true)
  assert.match(requested[3],/\.after\(LastPage==\)/)
  await assert.rejects(readFile(cursorFile),{code:'ENOENT'})
  assert.equal(JSON.parse(await readFile(join(folder,'2023-03.json'),'utf8')).items[0].assets.length,0)
})

test('Instagram rejects malformed cursors, does not persist a credential and stops repeated pages',async t=>{
  for(const paging of [{next:'https://example.com/'},{cursors:{after:'bad)'}},{cursors:{after:options.token}}]){
    await assert.rejects(fetchDiscoveryPage({...options,fetcher:async()=>reply(paging)}),/DISCOVERY_CURSOR/)
  }
  const folder=await mkdtemp(join(tmpdir(),'ig158-'))
  t.after(()=>rm(folder,{recursive:true,force:true}))
  const fetcher=async()=>reply({cursors:{after:'Repeat'}},[reel])
  const recent=await fetchDiscoveryPage({...options,history:false,fetcher})
  assert.equal(recent.after,undefined)
  const result=await syncInstagramHistory({folder,scan:true,readPage:args=>fetchDiscoveryPage({...options,...args,fetcher})})
  assert.equal(result.warning,'HISTORY_CURSOR_REPEATED')
  assert.equal(result.count,1)
})

test('Instagram validates a second lightweight cursor before paging and never reports an unconfirmed first page as complete',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'ig158-'))
  t.after(()=>rm(folder,{recursive:true,force:true}))
  const full=Array.from({length:40},(_,i)=>({...reel,id:String(1000+i),permalink:'https://www.instagram.com/reel/Clip158_'+i+'/'}))
  const read=(data,paging)=>fetchDiscoveryPage({...options,fetcher:async url=>{
    const probe=url.searchParams.get('fields').includes('{id,permalink}')
    return probe?reply(paging,data):reply(undefined,full)
  }})
  const cursor=await read(full,{cursors:{after:'VerifiedCursor=='}})
  assert.equal(cursor.after,'VerifiedCursor==')
  assert.equal(cursor.snapshot.items[0].caption,reel.caption)
  await assert.rejects(read([...full].reverse(),{cursors:{after:'WrongCursor=='}}),/DISCOVERY_PAGE_SHIFT/)
  const result=await syncInstagramHistory({folder,scan:true,readPage:()=>read(full,{})})
  assert.equal(result.complete,false)
  assert.equal(result.count,40)
  assert.equal(result.warning,'DISCOVERY_END_UNCONFIRMED')
})
