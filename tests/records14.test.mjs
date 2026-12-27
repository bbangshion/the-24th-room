import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {groupShows,musicFor,associated,showId} from '../src/features/records/shows.ts'
import {toneOf,matchesCard,collectionDiff,neutral} from '../src/features/records/collection.ts'
const read=p=>JSON.parse(readFileSync(p,'utf8'))

test('airings split the same date by show and preserve multi-song stages',()=>{
 const clip=(id,show,song,cut)=>({id,date:'2026-01-01',members:[],broadcast:{show,song,cut}})
 const focus=clip('1','A','First','focus')
 const records=groupShows([focus,focus,clip('2','A','Second','stage'),clip('3','B','First','group'),{id:'4'}])
 assert.equal(records.length,2)
 const item=records.find(r=>r.show==='A')
 assert.deepEqual(item.clips.map(c=>c.id),['2','1'])
 assert.deepEqual(item.songs,['Second','First'])
 const result=musicFor(item,[{tracks:[{title:' first '},{title:'First part'}]},{upcoming:true,tracks:[{title:'Second'}]}])
 assert.deepEqual(result.map(x=>x.t.title),[' first '])
 assert.deepEqual(associated(item,[{id:'other',kind:'signal',title:'A',date:item.date,official:true}],[{date:item.date,title:'same date',source:'social'}]),{images:[],signal:undefined})
})
test('all catalog airings reconcile against show, date, count, song and reference IDs',()=>{
 const videos=read('public/data/videos.json').items
 const shows=new Map(groupShows(videos).map(e=>[e.id,e]))
 const airings=read('src/data/airings.json')
 for(const a of airings){
  const show=shows.get(showId(a.date,a.show))
  assert.ok(show,a.show+' '+a.date)
  assert.equal(show.clips.length,a.count)
  assert.deepEqual([...show.songs].sort(),[...a.songs].sort())
  for(const id of [a.stage,a.group,a.focus].filter(Boolean))assert.ok(show.clips.some(x=>x.id===id))
 }
 assert.ok(airings.length>=10)
})
test('no cross-show link is created from date, tag, or title alone',()=>{
 const event={id:showId('2023-08-31','엠카운트다운'),date:'2023-08-31'}
 const row={id:'hOiDaA7ZSMQ',title:'엠카',date:event.date,official:true,kind:'signal'}
 assert.equal(associated(event,[row],[]).signal,row)
 for(const change of [{date:'2023-08-30'},{official:false},{id:'unrelated'},{title:'Music Bank'}]){
  assert.equal(associated(event,[{...row,...change}],[]).signal,undefined)
 }
 const date='2024-05-23'
 const photo={date,image:'1',source:'https://triples.fandom.com/wiki/File:KCW_Girls_Never_Die_Mcountdown_240523_3.jpg',title:'MCountdown'}
 const match=associated({date,id:showId(date,'엠카운트다운')},[],[photo,{...photo,source:'other'},{...photo,image:'2',source:'https://other.example.org/wiki/File:KCW_Girls_Never_Die_Mcountdown_240523_3.jpg'},{...photo,date:'2024-05-24'}])
 assert.deepEqual(match.images,[photo])
})
test('card filters allow unrecorded colors, missing backs and genuine spare copies',()=>{
 const w={owned:{a:1,b:1},copies:{b:3},wish:{a:1,c:1}}
 const items=[{id:'a',colour:'#ff0000'},{id:'b',back:'file',colour:'#888888'},{id:'c'},{id:'d',colour:'#fff'}]
 const filter=f=>items.filter(x=>matchesCard(x,{...neutral,...f},w)).map(x=>x.id)
 assert.equal(toneOf('#FF0000'),'red')
 assert.deepEqual(filter({}),['a','b','c','d'])
 assert.deepEqual(filter({stock:'want'}),['c'])
 assert.deepEqual(filter({tone:'unknown',back:'no'}),['c','d'])
 assert.deepEqual(filter({stock:'extra',tone:'gray',back:'yes'}),['b'])
 assert.deepEqual(filter({hex:'#FF0000'}),['a'])
 assert.deepEqual(collectionDiff(['a','a','b'],['c','c','b']),{onlyA:['a'],onlyB:['c'],shared:['b']})
})
