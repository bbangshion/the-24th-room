import type {Pulse199} from './partClock199'

type Position={now:number;at:number;duration:number}
type Update={currentTime?:unknown;playbackRate?:unknown}
type Result='bridge'|'stop'|'ignore'

// Presentation only. partClock199 validates this video's actual time, identity,
// duration and play state first. Never feed these display values back to it.
export function interpolation215(){
 let last:Position|undefined
 let rate=1,locked=false
 function reset(){last=undefined;locked=false}
 function report(pulse:Pulse199,info:Update,at:number):Result{
  const {time,hold}=pulse
  if(hold||time?.ended){
   rate=1
   reset()
   return 'stop'
  }
  const speed=info.playbackRate
  let changed=false
  if(speed!==undefined&&speed!==rate){
   reset()
   changed=true
   rate=typeof speed==='number'&&speed>=.1&&speed<=4?speed:0
  }
  if(!rate||!time?.playing||!Number.isFinite(at)){
   reset()
   return 'stop'
  }
  // A metadata heartbeat is not evidence of movement. It cannot extend
  // the interpolation window or start a second one.
  if(info.currentTime===undefined)return changed?'stop':'ignore'
  const seconds=info.currentTime
  if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0||
     Math.round(seconds*1000)!==time.now||time.now>=time.duration){
   reset()
   return 'stop'
  }
  const prev=last
  last={at,now:time.now,duration:time.duration}
  const elapsed=prev?at-prev.at:0,expected=elapsed*rate
  locked=!!prev&&elapsed>=60&&elapsed<=350&&time.now>prev.now&&
   Math.abs(time.now-prev.now-expected)<=Math.max(12,expected*.2)
  return locked?'bridge':'stop'
 }
 function visual(at:number){
  if(!last||!locked||!Number.isFinite(at))return
  const elapsed=at-last.at
  // Freeze after a quarter second. Missed next report: revoke the estimate
  // and revert to the last measurement instead of advancing a stalled player.
  if(elapsed<0||elapsed>=350){reset();return}
  const lead=Math.min(250,Math.round(Math.min(elapsed,250)*rate))
  return Math.min(last.duration-1,last.now+lead)
 }
 return {reset,report,visual}
}
