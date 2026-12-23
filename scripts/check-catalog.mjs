import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const load=name=>JSON.parse(readFileSync('public/data/'+name+'.json','utf8'))
const {photos,objekts}=load('archive'),videos=load('videos').items,feed=load('latest')
const totals={}
for(const [key,rows] of Object.entries({photos,objekts,videos})){
 const ids=new Set()
 for(const row of rows){
   assert.ok(row.id&&!ids.has(row.id),key+' missing or duplicate ID '+row.id)
   ids.add(row.id)
 }
 totals[key]=ids.size
}
totals.signal=videos.filter(v=>v.kind==='signal').length
for(const [key,count] of Object.entries(totals))assert.equal(count,feed.totals[key],key+' differs from latest.json')
for(let n=1;n<=24;n++){
 const member='S'+String(n).padStart(2,'0')
 assert.ok(objekts.filter(o=>o.members.length===1&&o.members[0]===member&&o.image).length>=3,'Missing daily cards for '+member)
}
console.log(JSON.stringify({asOf:feed.asOf,syncedAt:feed.syncedAt,...totals,soloMembers:24}))
