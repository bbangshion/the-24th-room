import {describe,it,expect} from 'vitest'
import {partClock199} from '../../src/features/media/partClock199'
import {interpolation215} from '../../src/features/media/interpolation215'

const id='abcdefghijk'
function player(){
 const timer=partClock199(id,200000,true)
 const display=interpolation215()
 function packet(at:number,info:Record<string,number|string|boolean>){
  const pulse=timer({event:'infoDelivery',info})
  return {pulse,action:display.report(pulse,info,at)}
 }
 const frame=(at:number,currentTime:number,update={})=>packet(at,{videoId:id,duration:200,currentTime,playerState:1,...update})
 return {packet,frame,display}
}
describe('21.5 player-anchored visual clock',()=>{
 it('requires two moving samples, leaves measured values untouched, and expires on stalls',()=>{
  const {frame,display,packet}=player()
  expect(frame(0,1).action).toBe('stop')
  expect(display.visual(50)).toBeUndefined()
  const {pulse,action}=frame(250,1.25)
  expect(action).toBe('bridge')
  expect(display.visual(300)).toBe(1300)
  expect(packet(350,{volume:50}).action).toBe('ignore')
  expect(display.visual(500)).toBe(1500)
  expect(display.visual(560)).toBe(1500)
  expect(display.visual(600)).toBeUndefined()
  expect(display.visual(3000)).toBeUndefined()
  expect(pulse.time?.now).toBe(1250)
  expect(frame(3000,4).action).toBe('stop')
 })
 it('uses the player rate and discards the bridge immediately when speed changes',()=>{
  const {frame,display,packet}=player()
  frame(0,1,{playbackRate:1.5})
  expect(frame(200,1.3).action).toBe('bridge')
  expect(display.visual(300)).toBe(1450)
  expect(display.visual(400)).toBe(1550)
  expect(packet(425,{playbackRate:.5}).action).toBe('stop')
  expect(display.visual(430)).toBeUndefined()
  frame(450,1.64)
  expect(frame(650,1.74).action).toBe('bridge')
  expect(display.visual(750)).toBe(1790)
  expect(frame(850,1.84,{playbackRate:0}).action).toBe('stop')
  expect(display.visual(880)).toBeUndefined()
 })
 it('drops paused, buffering, ad and unrelated player updates and requires new evidence',()=>{
  for(const update of [{playerState:2},{playerState:3},{isAd:true},{duration:30},{videoId:'wrong-film1'}]){
   const {frame,display,packet}=player()
   frame(0,20)
   expect(frame(200,20.2).action).toBe('bridge')
   expect(frame(290,20.29,update).action).toBe('stop')
   expect(display.visual(330)).toBeUndefined()
   expect(packet(345,{currentTime:20.345}).action).not.toBe('bridge')
   frame(400,20.4)
   expect(frame(600,20.6).action).toBe('bridge')
   expect(display.visual(650)).toBe(20650)
  }
 })
 it('snaps on duplicate, burst, seek, nonmonotonic and delayed reports',()=>{
  for(const [at,seconds] of [[450,20.2],[220,20.22],[450,25.5],[450,9],[125,20.3],[800,20.8]]){
   const {frame,display}=player()
   frame(0,20)
   expect(frame(200,20.2).action).toBe('bridge')
   expect(frame(at,seconds).action).toBe('stop')
   expect(display.visual(at+60)).toBeUndefined()
  }
 })
 it('cancels on visibility or seek reset, and cannot announce the end of a track',()=>{
  const {frame,display}=player()
  frame(0,199.25)
  frame(250,199.5)
  display.reset()
  expect(display.visual(270)).toBeUndefined()
  expect(frame(300,199.55).action).toBe('stop')
  expect(frame(550,199.8).action).toBe('bridge')
  expect(display.visual(790)).toBe(199999)
  const end=frame(800,200,{playerState:0})
  expect(end.action).toBe('stop')
  expect(end.pulse.time?.ended).toBe(true)
  expect(display.visual(850)).toBeUndefined()
 })
})
