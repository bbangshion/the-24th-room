import assert from 'node:assert/strict'
import test from 'node:test'
import {readPlans203,schedule203,reconcile203} from '../src/features/wav70/schedule203.ts'

const item={id:'fs-meet-2027-02-14-12:00',date:'2027-02-14',time:'12:00',endTime:'13:30',title:'도쿄 1부',source:'https://test.invalid/events/100',members:['S20','S10'],type:'event',status:'confirmed',detail:'도쿄 접수 11:30'}
const prior=schedule203([item],[item],100).get(item.id)
function compare(next,raw=next,fresh=true,at=120){
 return reconcile203([item.id],[prior],schedule203(next,raw,at),fresh)[0]
}
test('20.3 saved notices survive storage and reordered rosters without a false alert',()=>{
 const saved=readPlans203(JSON.parse(JSON.stringify([prior])))
 assert.equal(saved.length,1)
 assert.deepEqual(saved[0].members,['S10','S20'])
 assert.equal(compare([{...item,members:['S10','S20']}]).changed,false)
 assert.equal(compare([{...item,detail:'도쿄   접수 11:30'}]).changed,false)
 assert.equal(readPlans203([null,{...prior,source:'javascript:alert(0)'},{...prior,members:['S99']}]).length,0)
 const first=reconcile203([item.id],[],schedule203([item],[item],120),true)[0]
 assert.equal(first.changed,false)
 assert.equal(first.current.uid,item.id)
})
test('20.3 subsequent changes persist until the version is acknowledged',()=>{
 for(const update of [{time:'11:30'},{date:'2027-02-15'},{endTime:'14:00'},{members:[]},{status:'cancelled'},{status:'postponed'},{localDate:true},{detail:'도쿄 접수 10:30'},{source:'https://test.invalid/events/101'}]){
  const record={...item,...update}
  const result=compare([item],[record])
  assert.equal(result.changed,true)
  assert.equal(reconcile203([item.id],[result.current],schedule203([record],[record],130),true)[0].changed,false)
 }
})
test('20.3 missing, stale and fallback dates are not cancellations',()=>{
 for(const entry of [compare([]),compare([item],[]),compare([item],[item],false),compare([item],[item],true,99)]){
  assert.equal(entry.current,undefined)
  assert.equal(entry.prior.status,'confirmed')
  assert.equal(entry.changed,false)
 }
})
test('20.3 revised time-based IDs retain calendar UID only for unique matching notices',()=>{
 const revised={...item,id:'fs-meet-2027-02-14-12:30',time:'12:30'}
 assert.equal(compare([revised]).current.uid,item.id)
 assert.equal(compare([revised]).changed,true)
 assert.equal(compare([item,revised],[revised]).current.id,revised.id)
 for(const rows of [[revised,{...revised,id:'duplicate'}],[{...revised,source:'https://test.invalid/events/99'}],[{...revised,title:'도쿄 2부'}],[{...revised,date:'2027-05-14'}]]){
  assert.equal(compare(rows).current,undefined)
 }
 const current=schedule203([revised],[revised],120)
 const duplicate={...prior,id:'old-second'}
 assert.ok(reconcile203([item.id,duplicate.id],[prior,duplicate],current,true).every(d=>!d.current))
 assert.ok(!reconcile203([item.id,revised.id],[prior],current,true)[0].current)
})
test('20.3 remembers only application closing times of the same notice',()=>{
 const deadline={...item,id:'entry-fs-11',date:'2027-01-08',time:'14:00'}
 const row=compare([item,deadline,{...deadline,id:'entry-fs-10',time:'12:00'},{...deadline,id:'entry-fs-21',time:'18:00',source:'https://test.invalid/elsewhere'}])
 assert.equal(row.current.closes,'2027-01-08 14:00')
 assert.equal(row.changed,true)
})
