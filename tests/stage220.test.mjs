import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stage220,stageIndex220} from '../src/features/video220/stage.mjs'
const read=x=>JSON.parse(readFileSync(x+'.json','utf8'))
const core=read('src/data/core')
const clips=read('content/broadcast-index').clips
const row=id=>{
 const x=clips.find(v=>v.id===id)
 return {id,date:x.date,channel:x.channel,kind:x.cut==='stage'?'stage':'fancam',members:x.member?[x.member]:[],
   title:x.song,broadcast:{show:x.show,song:x.song,cut:x.cut}}
}
const tag=(r,others)=>stage220(r,core,stageIndex220([r,...others],core))
test('stage links require the same exact broadcast date, performance and song',()=>{
 const target=row('0fWM8sVy6qM'),focus=row('5blnpIhtp4Q'),other=row('33O49cMA6BY')
 assert.equal(tag(target,[other]),null)
 assert.deepEqual(tag(target,[focus,other]),{members:['S01'],mode:'add',basis:'stage-linked',sources:['5blnpIhtp4Q']})
 assert.deepEqual(target.members,[])
 for(const change of [{date:'2024-01-01'},{channel:'renamed'},{members:['S02']},{unavailable:true},
  {broadcast:{...focus.broadcast,song:'Rising'}},{broadcast:{...focus.broadcast,show:'Music Bank'}}]){
  assert.equal(tag(target,[{...focus,...change}]),null)
 }
 assert.equal(tag(target,[focus,focus]),null)
 assert.equal(tag({...target,id:'unreviewed'},[focus]),null)
})
test('stage never broadens a manual focus or a tagged group and never repurposes an encore',()=>{
 const target=row('0fWM8sVy6qM'),focus=row('5blnpIhtp4Q')
 for(const change of [{manual:true},{members:['S07']},{memberBasis:'description'},{shortForm:true},{unavailable:true}]){
  assert.equal(tag({...target,...change},[focus]),null)
 }
 assert.equal(tag(row('3_wW0kBNKkI'),[{...row('Cnf1UDqURJo'),memberBasis:'explorer',members:core.members.map(x=>x.id)}]),null)
})
test('group cameras share real focus cuts, never a sibling derived only from another expansion',()=>{
 const c=row('btzROPK6jIM'),f=row('I04jjog3jyU')
 const linked=tag(c,[{...f,shortForm:true}])
 assert.deepEqual(linked.members,f.members)
 assert.equal(tag(c,[{...row('N6mpVjYpJUw'),members:['S12'],memberBasis:'title'}]),null)
 assert.equal(tag(c,[{...f,members:[]}]),null)
})
test('KBS 2025 stages do not borrow a different song or different day',()=>{
 const special={id:'4Zl4-0LrETI',date:'2025-12-19',channel:'아티유 ATiU',title:'251219 트리플에스 박시온 (tripleS ShiOn) - Intro + 깨어 [2025 KBS 가요대축제] [4K]',kind:'fancam',members:['S20']}
 const target={...row('WWJFJXooWk8'),title:'깨어 (Are You Alive) · Stage · KBS 가요대축제'}
 assert.deepEqual(tag(target,[special])?.members,['S20'])
 assert.equal(tag(target,[{...special,title:'다른 노래'}]),null)
 assert.equal(tag(target,[{...special,date:'2025-12-20'}]),null)
})

test('MBC June 13 Baby Flower inherits ShiOn and Xinyu only from a verified same-stage cast',()=>{
 const stage=row('dNOghipqkqE')
 const cast=read('content/explorer-clips').rows.find(x=>x.id==='mqlvzK4H1nQ')
 assert.ok(cast.members.includes('S20') && cast.members.includes('S15'))
 const group={...row(cast.id),memberBasis:'explorer',members:cast.members}
 assert.deepEqual(tag(stage,[group]),{
   members:[...new Set(cast.members)].sort(),mode:'add',basis:'stage-linked',sources:[cast.id],
 })
 assert.equal(tag(stage,[{...group,members:cast.members.filter(id=>id!=='S20')}]),null)
 assert.equal(tag(stage,[{...group,date:'2026-06-12'}]),null)
 assert.equal(tag(stage,[{...group,unavailable:true}]),null)
 assert.deepEqual(tag(stage,[row('Io8N107wIko')])?.members,['S15'])
})
