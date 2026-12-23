import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {turn,selection} from '../src/features/home/dailyPick.ts'
test('KST daily picks rotate S01 to S24 with three unique solo cards and a fresh next set',()=>{
 const rows=JSON.parse(readFileSync('public/data/archive.json')).objekts
 for(let n=0;n<24;n++){
   const day=i=>turn(new Date(Date.UTC(2026,11,23+i)).toISOString().slice(0,10))
   const {member,cycle}=day(n)
   assert.equal(member,'S'+String(n+1).padStart(2,'0'))
   assert.equal(day(n+24).member,member)
   const pool=rows.filter(c=>c.members.length===1&&c.members[0]===member&&c.image)
   const ids=i=>selection(pool,i).map(c=>c.id)
   const first=ids(cycle)
   assert.equal(first.length,3)
   assert.equal(new Set([...first,...ids(day(n+24).cycle)]).size,6)
   pool.reverse()
   assert.deepEqual(ids(cycle),first)
 }
})
