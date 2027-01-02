import {test} from 'node:test'
import assert from 'node:assert/strict'
import core from '../src/data/core.json' with {type:'json'}
import evidence from '../src/features/video220/cameraEvidence220.json' with {type:'json'}
import {camera220} from '../src/features/video220/cameras.mjs'

function filmed(id){
 const {kind,title,channel,before,tags}=evidence[id]
 return {id,kind,title,channel,members:[...before],date:'2026-12-31',official:false,...(tags?{tagged:[...tags]}:{})}
}
const read=row=>camera220(row,core)
test('22.0 reviewed camera tuples preserve prior members and are idempotent',()=>{
 const selected=new Set()
 for(const [id,proof] of Object.entries(evidence)){
   const row=filmed(id),prior=structuredClone(row)
   const result=read(row)
   assert.deepEqual(result,{members:proof.members,basis:'title',mode:'add'},id)
   assert.deepEqual(row,prior)
   assert.equal(result.members.length,new Set(result.members).size)
   assert.ok(row.members.every(n=>result.members.includes(n)))
   assert.ok(result.members.every(n=>core.members.some(m=>m.id===n)))
   assert.equal(read({...row,members:result.members}),null)
   assert.equal(read({...row,channel:row.channel+' 2'}),null)
   assert.equal(read({...row,title:row.title+' 2'}),null)
   selected.add(id)
 }
 assert.equal(selected.size,80)
})
test('22.0 two-person fancams and verified aliases are specific to the upload',()=>{
 for(const [id,ids] of Object.entries({
   'SCODcpmoUYQ':['S03','S08'],'inIjPl-paQY':['S20','S24'],'XRQbmI3zWRA':['S10','S13'],
   'hr0vPJlEQ7Q':['S12','S24'],'vz6_vdEkP_I':['S06','S12'],'8Vs3w53Xvck':['S20','S24'],
   'r16SIxt1eYs':['S07'],'EH3dTRAU-sM':['S06'],'_l_DNYtFCoM':['S19','S21'],'oQCLlCuSYbY':['S13','S15']
 })){
   assert.deepEqual(read(filmed(id))?.members,ids)
 }
 const alias=filmed('EH3dTRAU-sM')
 assert.equal(read({...alias,tagged:['S10']}),null)
 assert.equal(read({...alias,id:'other_ID220'}),null)
 const pair=filmed('hr0vPJlEQ7Q')
 for(const change of [{date:'2022-05-01'},{date:'2026-02-30'},{members:['S23']},{tagged:['S07']},
   {memberBasis:'manual'},{memberBasis:'official'},{memberBasis:'explorer'},{fanFocus:true},
   {unavailable:true},{broadcast:{cut:'group'}},{kind:'stage'},{official:true},{descriptionState:'roster'}])
   assert.equal(read({...pair,...change}),null)
})
test('22.0 automatic matches need complete unambiguous names, not uploader, event, unit, mixed tags, or standalone S numbers',()=>{
 const sample={id:'demo_22-001',title:'tripleS 박시온 (ShiOn) 김채원 (ChaeWon) 직캠',channel:'Kpop Cam',members:[],kind:'fancam',date:'2026-12-31'}
 assert.deepEqual(read(sample).members,['S20','S21'])
 assert.deepEqual(read({...sample,title:'트리플에스 정혜린 HyeRin 직캠'}).members,['S02'])
 assert.equal(read({...sample,tagged:['S11']}),null)
 assert.equal(read({...sample,kind:'fan'}),null)
 for(const title of ['tripleS 박시온 직캠','tripleS S20 S21 직캠','tripleS NXT World Tour 전원 직캠',
   'tripleS 직캠 by 박시온 ShiOn','tripleS 박시온 ShiOn S03 직캠','tripleS 박시온 ShiOn 직캠 리액션',
   'tripleS #박시온 #ShiOn 직캠', '트리플에스 직캠 설린 Lynn','tripleS 단체 직캠 박시온 ShiOn',
   'tripleS 박시온 ShiOn 미출연 직캠','김채원 ChaeWon 직캠','tripleS 김채원 ChaeWon 르세라핌 직캠',
   '트리플에스 쥬라디오','트리플에스 모찌즈 직캠','tripleS 07z 07즈 미니팬미팅 직캠'])
   assert.equal(read({...sample,title,channel:'박시온 ShiOn'}),null,title)
})
