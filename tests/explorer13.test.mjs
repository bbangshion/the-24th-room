import {test} from 'node:test'
import assert from 'node:assert/strict'
import {applyExplorer,addCredits} from '../scripts/lib/explorer.mjs'
import {publicCredits} from '../scripts/lib/publicCredits.mjs'
import seed from '../content/explorer-clips.json' with {type:'json'}
import albums from '../content/explorer-albums.json' with {type:'json'}

test('credits, repeated sync, no guessed faces, no alternative duplicates',()=>{
 const safe={id:'abc123_456-',date:'2026-09-13',members:['S01','S19'],genre:'radio',channel:'station',source:'radio',title:'Interview'}
 const current=[
  {id:'prev',members:['S10'],alternateIds:[safe.id]},
  {id:'Xbc123_456-',members:['S01'],fanFocus:true},
  {id:'Ybc123_456-',members:['S13']},
  {id:'Zbc123_456-',members:[],tagged:['S22']},
 ]
 const rows=[safe,...current.slice(1).map(r=>({...safe,id:r.id})),{...safe,id:'Abc123_456-',members:['S25']},{...safe,id:'Cbc123_456-',date:'2028-12-12'}]
 const r=addCredits(current,rows,'2026-12-26')
 assert.deepEqual(r,{added:0,extended:0,filled:1,conflicts:1})
 assert.deepEqual(current.map(r=>r.members),[['S10'],['S01'],['S13'],['S01','S19']])
 const archive={photos:[]},videos={items:[]}
 assert.equal(applyExplorer(archive,videos,'2026-12-26').added,seed.rows.length)
 assert.equal(archive.photos.length,57)
 assert.ok(archive.photos.every(p=>!p.members.length&&p.high.endsWith('-1920.webp')))
 assert.ok(videos.items.every(v=>v.official===true?v.channel==='tripleS official':true))
 const before=JSON.stringify({archive,videos})
 applyExplorer(archive,videos,'2026-12-26')
 assert.equal(JSON.stringify({archive,videos}),before)
 assert.equal(albums.rows.length,new Set(albums.rows.map(r=>r.id)).size)
})
test('public data discovery is bounded to catalog assets and refuses malformed input',async()=>{
 const read=async url=>{
  assert.equal(new URL(url).origin,'https://chemiexplorer.com')
  if(url.endsWith('/'))return 'href="/assets/theme-demo.js"'
  if(url.endsWith('.js'))return '"/assets/core-demo.json","/assets/videos-demo.json"'
  if(url.includes('core-'))return JSON.stringify({channels:['tripleS official']})
  return JSON.stringify(seed.rows.map((r,i)=>({id:i?r.id:'AaBbCcD_12-',t:r.title,p:r.date,c:0,k:'shorts',src:'official',m:['s1']})))
 }
 const rows=await publicCredits(read)
 assert.deepEqual(rows.at(-1).members,['S01'])
 await assert.rejects(()=>publicCredits(async()=>'<html>'),/metadata index/)
})
