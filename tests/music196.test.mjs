import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {archiveMVIds} from '../src/data/pulseSources.ts'
import {musicIndex196} from '../src/data/musicIndex196.ts'
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const releases=read('src/data/core.json').releases
const feed=read('public/data/videos.json').items
const rows=musicIndex196(feed,releases)
test('19.6 official MV library contains only full videos from the chart',()=>{
 const actual=new Set(rows.map(x=>x.id))
 assert.ok(rows.length>0)
 assert.equal(actual.size,rows.length)
 const accepted=feed.filter(x=>x.official&&!x.shortForm&&!x.unavailable&&archiveMVIds.includes(x.id))
 assert.deepEqual(actual,new Set(accepted.map(x=>x.id)))
 const one=accepted[0]
 assert.equal(musicIndex196([one,one],releases).length,1)
 assert.deepEqual(musicIndex196([{...one,unavailable:true},{...one,shortForm:true},{...one,official:false},{...one,id:'other000000'}],releases),[])
})
test('19.6 music video titles, artwork and Japanese editions stay distinct',()=>{
 const editions=rows.filter(x=>x.title.startsWith('Baby Flower'))
 assert.equal(editions.length,2)
 assert.equal(new Set(editions.map(x=>x.album)).size,2)
 for(const row of rows){
   if(row.album)assert.ok(existsSync('public/media/albums/'+row.album+'.webp'),row.album)
   assert.doesNotMatch(row.title+row.artist,/[\u00b7\u2022\u2190-\u21ff]/u)
 }
 assert.ok(JSON.stringify(rows).length<20000)
})
