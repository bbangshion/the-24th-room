import test from 'node:test'
import assert from 'node:assert/strict'
import {begin,pick} from '../src/features/objekt/cup.ts'
test('Bronze match precedes the final and determines both lower places',()=>{
 let g=begin(['a','b','c','d'])
 for(const id of ['a','d','c','d'])g=pick(g,id)
 assert.deepEqual(g.top,['d','a','c','b'])
})
test('Byes cover every all-season field without duplicate finishes',()=>{
 for(let size=4;size<=650;size++){
 let g=begin(Array.from({length:size},(_,i)=>String(i)))
 for(let j=0;j<size;j++)g=pick(g,g.round[j%2])
 assert.equal(new Set(g.top).size,4)
 assert.equal(g.step,size)
 }
})
