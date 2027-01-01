import test from 'node:test'
import assert from 'node:assert/strict'
import {breakdown,portion,following,indexAt,readBreaks,withBreaks,moveCut,reviewWindow,precise} from '../src/features/media/partAnalysis199.ts'
import {previewParts} from '../src/features/media/partTiming198.ts'
import {bits,distribution} from '../src/features/media/mvParts197.ts'
import {archiveMVIds} from '../src/data/pulseSources.ts'
import {partOrder197} from '../src/data/partOrder197.ts'
const cuts=[[1000,bits([20]),1],[3000,bits([20,21]),2],[8000,0,2],[9000,bits([0,20]),3],[12000,1,4],[13000,0,4]]
test('19.9 one song clock and named credits count separate quantities',()=>{
  const r=breakdown(cuts,14000,20)
  assert.deepEqual(r.totals,[3000,2000,5000,4000])
  assert.deepEqual(r.mine,[0,2000,5000,3000])
  assert.equal(r.time[21],5000)
  assert.equal(r.time[20],10000)
  assert.equal(r.best,7000)
  assert.equal(r.wait,1000)
  assert.equal(r.runs,2)
  assert.equal(r.spread,5000)
  assert.equal(portion(bits([1,2,24])),3)
  assert.equal(portion(bits([0,1])),3)
  assert.equal(portion(bits([23,24])),2)
  assert.equal(portion(1<<24),1)
  assert.equal(breakdown(cuts,14000,21).wait,null)
  assert.equal(breakdown(cuts,1100,20).spread,null)
  assert.equal(breakdown(cuts,9000,20).runs,1)
  assert.deepEqual(breakdown([],700).totals,[700,0,0,0])
})
test('19.9 seek both ways across all 763 guided runs and never double count',()=>{
  let seen=0
  for(const id of archiveMVIds){
    const rows=previewParts(partOrder197(id),196788)
    for(let i=rows.length-2;i>=0;i--){
      seen++
      for(const now of [rows[i][0],rows[i+1][0]-1,rows[i+1][0],rows[i][0]]){
        const summary=breakdown(rows,now,20)
        const credited=distribution(rows,now)
        assert.equal(summary.totals.reduce((a,b)=>a+b,0),now)
        assert.deepEqual(summary.time.slice(1),credited.total.slice(1))
        assert.equal(summary.mine.reduce((a,b)=>a+b,0),summary.time[20])
        assert.equal(rows[indexAt(rows,now)][1],credited.mask)
      }
    }
  }
  assert.equal(seen,763)
})
test('19.9 find next distinct entry across shared parts, gaps and the final frame',()=>{
  assert.equal(indexAt(cuts,0),-1)
  assert.equal(following(cuts,0,20)[0],1000)
  assert.equal(following(cuts,1000,20)[0],9000)
  assert.equal(following(cuts,1000,21)[0],3000)
  assert.equal(following(cuts,5000)[0],9000)
  assert.equal(following(cuts,9000,20),undefined)
  assert.equal(following(cuts,13000),undefined)
})
test('19.9 instrumental breaks are bounded by two marked starts, never by guesses',()=>{
  const anchors=[[0,2000],[1,7000],[2,13000]]
  const g={order:[[20],[21],[0]],weights:[1,1,1]}
  const base=previewParts(g,18000,anchors)
  const gaps=readBreaks([[1,5000],[2,7000],[3,16000]],3,anchors)
  assert.deepEqual(gaps,[[1,5000]])
  assert.deepEqual(readBreaks(gaps,3,[[0,2000]]),[])
  assert.deepEqual(readBreaks([{},['x',null],[1,NaN]],3,anchors),[])
  const live=withBreaks(base,gaps)
  assert.equal(distribution(live,4999).mask,bits([20]))
  assert.equal(distribution(live,5000).mask,0)
  assert.equal(distribution(live,7000).mask,bits([21]))
  assert.equal(distribution(live,7100).total[20],3000)
  assert.equal(distribution(live,7100).total[21],100)
  assert.equal(base.length,4)
})
test('19.9 move only one boundary and clamp review windows to the film',()=>{
  assert.equal(moveCut(cuts,1,1000,15000),null)
  assert.equal(moveCut(cuts,1,8000,15000),null)
  assert.equal(moveCut(cuts,0,-1,15000),null)
  assert.equal(moveCut(cuts,1,10.8,15000),null)
  assert.equal(moveCut(cuts,5,15100,15000),null)
  assert.equal(moveCut(cuts,5,15000,15000)[5][0],15000)
  assert.equal(moveCut(cuts,1,3100,15000)[1][0],3100)
  assert.equal(cuts[1][0],3000)
  assert.deepEqual(reviewWindow(100,200000),[0,2100])
  assert.deepEqual(reviewWindow(199900,200000),[197900,200000])
  assert.deepEqual(reviewWindow(10000,200000),[8000,12000])
  assert.equal(precise(121050),'02:01.05')
})

import {duration199,partClock199} from '../src/features/media/partClock199.ts'
const id='pTycfmVzdl8'
const msg=(time,duration,extra={})=>({event:'infoDelivery',info:{playerState:1,currentTime:time,duration,...extra}})
const meta={videoData:{video_id:id}}
const state=info=>({event:'onStateChange',info})
test('19.9 advert id, matching id with short duration and unknown clocks do not start the film',()=>{
  const receive=partClock199(id)
  assert.equal(receive(msg(4,180)).time,null)
  assert.equal(receive(msg(1,185,{videoData:{video_id:'abcdefghijk'}})).hold,true)
  assert.equal(receive(msg(7,15,meta)).time,null)
  assert.equal(receive(state(0)).time,null)
  assert.equal(receive(msg(2,200,{...meta,adPlaying:true})).time,null)
  assert.equal(receive(msg(2,200,{...meta,playerState:5})).time,null)
  assert.equal(receive(msg(0,200,{...meta,playerState:2})).time,null)
  assert.deepEqual(receive(msg(0,200,meta)),{time:{now:0,duration:200000,ended:false,playing:true},hold:false})
  assert.equal(receive(msg(.29,undefined)).time.now,290)
})
test('19.9 midroll interruption freezes the clock, ignores an advert end, and resumes without drift',()=>{
  const receive=partClock199(id,201000)
  assert.equal(receive(msg(50.5,201.15)).time.now,50500)
  assert.equal(receive(msg(.2,121,meta)).hold,true)
  assert.equal(receive(msg(16,121)).time.now,50500)
  assert.equal(receive(state(0)).time.ended,false)
  assert.equal(receive(state(1)).hold,true)
  assert.equal(receive(msg(20,undefined)).hold,true)
  assert.deepEqual(receive(msg(51,201,meta)),{time:{now:51000,duration:201000,ended:false,playing:true},hold:false})
  assert.equal(receive(state(2)).time.playing,false)
  assert.equal(receive(msg(15,201,{playerState:2})).time.now,15000)
  assert.equal(receive(state(3)).time.now,15000)
  assert.equal(receive(msg(201,201,{playerState:0})).time.ended,true)
  assert.equal(receive(msg(0,201)).time.now,0)
})
test('19.9 official duration parser ignores invalid values and implausible short clocks',()=>{
  assert.equal(duration199('PT3M19S'),199000)
  assert.equal(duration199('PT3M'),180000)
  for(const candidate of [NaN,null,'PT','PT15S','data','PT1H','PT90M'])assert.equal(duration199(candidate),undefined)
})
import fs from 'node:fs'
import {creditEdits,personalOrder} from '../src/features/media/partAnalysis199.ts'
test('19.9 every edition uses the performing unit, never the broader video cast',()=>{
 const core=JSON.parse(fs.readFileSync('src/data/core.json','utf8'))
 const catalog=new Map(core.dimensions.map(d=>[d.id,d.members.map(m=>Number(m.slice(1))).sort((a,b)=>a-b)]))
 const roles={
  eznv4iznl_w:'aura',uqJ6GDJSyfY:'assemble26','6q8UMVXhXsE':'assemble26',
  'LfS0-022cq8':'sun',With0YDpuWQ:'moon',vpXtzSpyV_8:'neptune',TvmLPQ7iBLQ:'zenith',
  m25wQkLg1jc:'hatchi','2EtFv4apgvo':'hatchi',pTycfmVzdl8:'assemble25',aKyt6Ahxwss:'visionary-vision',
  '2tda_TCjz8w':'assemble24',PqKZctzEW1o:'aria',KMythzAnNK0:'evolution',OvtoY0lfYJ8:'lovelution',
  uE_T_t6s_Go:'kre','3TQd2ahq6oU':'assemble','0cZ7o0Wn_dc':'aaa'
 }
 const roster=core.members.slice().sort((a,b)=>a.id.localeCompare(b.id))
 const names='윤서연 정혜린 이지우 김채연 김유연 김수민 김나경 공유빈 카에데 서다현 코토네 곽연지 니엔 박소현 신위 마유 린 주빈 정하연 박시온 김채원 설린 서아 지연'.split(' ')
 assert.deepEqual(roster.map(m=>m.ko),names)
 for(const [i,member] of roster.entries())assert.equal(member.id,'S'+String(i+1).padStart(2,'0'))
 for(const id of archiveMVIds){
   const guide=partOrder197(id)
   if(!guide){assert.ok(['QYJROwbyeHQ','xYXqVV4biGY'].includes(id));continue}
   assert.ok(roles[id])
   assert.deepEqual([...new Set(guide.order.flat().filter(Boolean))].sort((a,b)=>a-b),catalog.get(roles[id]),id)
 }
})
test('19.9 member corrections never move timestamps, escape a unit or overwrite the guide',()=>{
 const g=partOrder197('eznv4iznl_w'),prev=g.order[0]
 const options=[[0,bits(prev),bits([20,23])],[1,bits(g.order[1]),bits([21])],[2,1,bits([18])]]
 const valid=creditEdits(options,g.order)
 assert.deepEqual(valid,[options[0]])
 const order=personalOrder(g.order,valid)
 assert.deepEqual(order[0],[20,23])
 assert.deepEqual(g.order[0],[18])
 assert.deepEqual(order.slice(1),g.order.slice(1))
 assert.deepEqual(previewParts({...g,order},180000).map(x=>x[0]),previewParts(g,180000).map(x=>x[0]))
 assert.deepEqual(creditEdits([null,[1,-1,0],['x']],g.order),[])
})
