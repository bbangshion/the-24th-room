import test from 'node:test'
import assert from 'node:assert/strict'
import {scope204,prepare204} from '../src/features/my/backup204.ts'

const data={
  favorites:['S23','S20','S12','S10'],tickets:[{nickname:'PRIVATE'}],stamps:{S12:'day'},
  watched:{video:'day'},saved:{},owned:{g1:'day',g2:'day'},copies:{g1:3},
  wish:{wish:'day'},eras:{one:{}}
}
const extras={
  books:{one:{notes:{2:'PRIVATE'}}},volume:{months:{January:{}}},
  moments:[],bookmarks:['a','b'],keeps:{decor:{},items:[{name:'PRIVATE'}],capsule:{text:'PRIVATE'}}
}

test('20.4 local backup counts distinct types, copies and personal records without echoing content',()=>{
  const report=scope204({data,extras})
  assert.deepEqual(report,{
    favorites:4,kinds:2,copies:4,wish:1,watched:1,saved:0,stamps:1,tickets:1,eras:1,
    books:1,months:1,moments:0,bookmarks:2,room:1,lights:null,items:1,letters:1
  })
  assert.doesNotMatch(JSON.stringify(report),/S20|PRIVATE|video|January|g1/)
})

test('20.4 legacy backups, omitted sections and known empty lists are distinct',()=>{
  const legacy=scope204({data:{...data,copies:undefined}})
  assert.equal(legacy.copies,2)
  assert.equal(legacy.months,null)
  assert.equal(legacy.letters,null)
  assert.equal(legacy.items,null)
  const empty=scope204({data,extras:{...extras,keeps:{items:[],capsule:null}}})
  assert.equal(empty.items,0)
  assert.equal(empty.letters,0)
  assert.equal(empty.moments,0)
  assert.equal(empty.room,null)
})

test('20.4 a single serialization feeds validation, the preview and the exact download bytes',async()=>{
  const text=JSON.stringify({data,personal:extras,note:'민감한 기록'})
  const calls=[]
  const {scope,file}=prepare204({
    makeLocalCopy(){calls.push('export');return text},
    readLocalCopy(source){
      assert.equal(source,text)
      calls.push('validate')
      const {data,personal}=JSON.parse(source)
      return {data,extras:personal}
    }
  })
  assert.deepEqual(calls,['export','validate'])
  assert.equal(await file.text(),text)
  assert.equal(file.size,Buffer.byteLength(text))
  assert.equal(scope.letters,1)
  assert.doesNotMatch(JSON.stringify(scope),/민감한 기록/)
})

test('20.4 invalid and oversized backups never produce a success report',()=>{
  assert.throws(()=>prepare204({makeLocalCopy(){throw Error('Size')}}),/Size/)
  assert.throws(()=>prepare204({makeLocalCopy:()=>'{}',readLocalCopy(){throw Error('Invalid backup format')}}),/Invalid backup format/)
})
