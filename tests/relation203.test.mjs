import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {awardPolls203,awardTotal203,changes203,quality203,activeIds203,eventTopic203} from '../src/features/gravity/relation203.ts'
import {gravityAddress,word181} from '../src/features/live/base181.ts'
import {round181} from '../src/features/gravity/tally181.ts'
import {updateProgramme203} from '../scripts/four203.mjs'
const roster={S02:'hyerin',S04:'chaeyeon',S06:'soomin',S08:'yubin',S09:'kaede',S10:'dahyun',S11:'kotone',S12:'yeonji',S13:'nien',S15:'xinyu',S16:'mayu',S17:'lynn',S18:'joobin',S20:'shion',S22:'sullin',S23:'seoah'}
const end=Date.parse('2027-01-02T00:00:00Z')
function sample(){
 return [306,307].map(id=>({id:'cosmo-'+(id-41),polls:[{id:'cosmo-poll-'+id,start:id===306?'2027-01-01T02:00:00Z':'2027-01-01T06:20:00Z',end:new Date(end).toISOString(),
  choices:Object.keys(roster).filter(n=>n!=='S20'||id===307).map(m=>({members:[m],title:m,chainId:roster[m],como:null})),totalComo:null}]}))
}
const base=sample()
function readings(at){
 return base.map(({polls:[p]})=>({...round181(p),at,block:78110000,como:p.choices.length,votes:p.choices.length,complete:at>=end,revealed:at>=end?p.choices.length:0,results:at>=end?p.choices.map(c=>({name:c.chainId,amount:1})).reverse():undefined}))
}
test('20.3 joins only the two announced polls and only compares a common snapshot',()=>{
 const live=readings(end-100000)
 const total=awardTotal203(base,live,end-1000)
 assert.equal(total.total,31)
 assert.equal(total.rank,undefined)
 assert.equal(awardTotal203(base,live.slice(1),end),undefined)
 assert.equal(awardTotal203(base,[...live,live[0]],end),undefined)
 live[0].block++
 assert.equal(awardTotal203(base,live,end),undefined)
 const altered=sample()
 altered[0].polls[0].choices.pop()
 assert.equal(awardPolls203(altered),undefined)
 assert.equal(awardPolls203([...base,base[1]]),undefined)
})
test('20.3 no zero for missing choice, tie ranks stable, no rank until both verified',()=>{
 const pair=readings(end+1000)
 const calc=()=>awardTotal203(base,pair,end+10000)
 const rank=calc().rank
 assert.equal(rank.length,16)
 assert.equal(rank.filter(x=>x.rank===1).length,15)
 assert.deepEqual(rank.at(-1),{name:'S20',amount:1,rank:16})
 pair[0].complete=false
 assert.equal(calc().rank,undefined)
 pair[0].complete=true
 pair[0].results[0].name='unrelated'
 assert.equal(calc(),undefined)
 const post=sample()
 for(const r of post)for(const p of r.polls){
  p.tallyBlock=78400000;p.tallyVotes=p.totalComo=p.choices.length;p.choices.forEach(c=>{c.como=1})
 }
 assert.equal(awardTotal203(post,[],end+10000).total,31)
 assert.equal(awardTotal203(post,[],end-10000),undefined)
 post[0].polls[0].totalComo++
 assert.equal(awardTotal203(post,[],end+10000),undefined)
})
test('20.3 history, missing and invalid data are distinct',()=>{
 const r=sample()
 assert.equal(quality203(r).held.length,2)
 assert.equal(changes203({...r[0],changes203:[{},null,{pollId:'cosmo-poll-306',at:'bad'}]}).length,0)
 const saved=JSON.parse(readFileSync('public/data/gravity.json','utf8'))
 const summary=quality203(saved.items)
 assert.equal(summary.ok+summary.partial.length+summary.held.length,summary.polls.length)
})
test('20.3 encore only keeps valid public poll numbers',()=>{
 const token='0x'+word181(1)
 const event={address:gravityAddress,topics:[eventTopic203,token,'0x'+word181(22)],removed:false,blockNumber:'0x100',data:'0x'+'0'.repeat(192)}
 assert.deepEqual(activeIds203([event,{...event,removed:true},event],256,300,token),[22])
 assert.deepEqual(activeIds203([event],257,300,token),[])
 assert.deepEqual(activeIds203([{...event,address:'0x1'}],250,300,token),[])
})
test('20.3 MY FOUR adds only tagged official videos, safely, once',()=>{
 const before='<div id="chapter"></div><script type="application/json" id="archive">{"items":[],"extras":[]}</script>function makeLineup(){} function updateEditorial(pick,full){}'
 const v={id:'test203abcd',title:'a </script> & title',date:'2027-01-01',official:true,members:['S12','S20']}
 const after=updateProgramme203(before,{items:[v,v,{...v,id:'test203abce',unavailable:true},{...v,id:'test203abcf',official:false}]})
 assert.equal(after.includes('a </script>'),false)
 const rows=JSON.parse(after.match(/id="archive">(.+?)<\/script>/s)[1]).items
 assert.deepEqual(rows.map(r=>r[0]),[v.id])
 assert.equal(updateProgramme203(after,{items:[v]}),after)
})
