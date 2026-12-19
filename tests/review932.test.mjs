import test from 'node:test'
import assert from 'node:assert/strict'
import {withReviewedTags,uniqueShows} from '../scripts/lib/review932.mjs'
import {plan} from '../scripts/sync-blog.mjs'
test('Reviewed mentions never replace existing tags',()=>{
 const row={id:'Wo2ERg_1Pmc',members:[]}
 assert.deepEqual(withReviewedTags(row).members,['S01','S21'])
 assert.deepEqual(withReviewedTags({...row,members:['S02']}).members,['S02'])
 assert.equal(withReviewedTags({id:'unknown',members:[]}).members.length,0)
})
test('Preserve separate sessions and standalone notices',()=>{
 const old={id:'wa-2027-02-11-japan-ot24-concert',title:'tripleS 24인 완전체 일본 오리지널 공연',date:'2027-02-11',type:'tour'}
 const show={...old,id:'love-pop-japan-stage'}
 assert.deepEqual(uniqueShows([old]),[old])
 assert.deepEqual(uniqueShows([old,show]),[show])
 assert.equal(uniqueShows([{...old,time:'12:00'},show]).length,2)
})
test('Rotate articles missing text in bounded batches',()=>{
 const refs=Array.from({length:149},(_,i)=>({id:String(i)}))
 const found=new Set()
 for(let i=0;i<24;i++){const j=plan(refs,refs,true,i).jobs;assert.ok(j.length<=24);j.forEach(x=>found.add(x.id))}
 assert.equal(found.size,149)
})
