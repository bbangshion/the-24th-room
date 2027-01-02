import test from 'node:test'
import assert from 'node:assert/strict'
import {partClock199} from '../src/features/media/partClock199.ts'
import {breakdown} from '../src/features/media/partAnalysis199.ts'

const id='pTycfmVzdl8'
function player(){
 const clock=partClock199(id,200000,true)
 const send=info=>clock({event:'infoDelivery',info})
 const full=(currentTime,props={})=>send({videoData:{video_id:id},duration:200,currentTime,playerState:1,...props})
 const state=info=>clock({event:'onStateChange',info})
 return {send,full,state}
}
test('20.4 a state-only ad ending cannot jump to the film credits',()=>{
 const {full,state,send}=player()
 full(43)
 const held=state(0)
 assert.equal(held.hold,true)
 assert.deepEqual(held.time,{now:43000,duration:200000,playing:false,ended:false})
 assert.equal(send({currentTime:0,duration:200,playerState:1}).hold,true)
 assert.equal(full(0,{playerState:2}).hold,true)
 assert.equal(full(44).time.now,44000)
 full(199.82)
 assert.equal(state(0).time.ended,true)
 assert.equal(full(0).time.now,0)
})
test('20.4 do not borrow a duration after an interruption, even when anonymous packets look plausible',()=>{
 const {full,send,state}=player()
 full(25)
 assert.equal(send({currentTime:0.1}).hold,true)
 state(1)
 send({duration:200,currentTime:3})
 assert.equal(send({videoId:id,playerState:1,currentTime:1}).hold,true)
 assert.equal(send({duration:200,currentTime:25.4}).time.now,25400)
 assert.equal(send({videoData:{video_id:id,isPlayingAd:true},currentTime:3}).hold,true)
 assert.equal(full(4,{duration:0}).time.now,25400)
 assert.equal(full(27).time.now,27000)
})
test('20.4 buffering, paused heartbeats, speed changes and seeking cannot double count',()=>{
 const {full,send,state}=player(), rows=[[0,0,0],[1000,2,1],[3500,6,2],[9100,0,3]]
 const totals=r=>breakdown(rows,r.time.now,1)
 const first=totals(full(5))
 state(3)
 assert.deepEqual(totals(send({currentTime:10})),first)
 state(2)
 assert.deepEqual(totals(send({currentTime:5.25})),first)
 assert.equal(full(3.5,{playerState:2}).time.now,3500)
 full(8,{playbackRate:1.75})
 assert.deepEqual(totals(full(5,{playbackRate:0.75})),first)
 assert.equal(first.time[1],4000)
 assert.equal(first.time[2],1500)
})
