import {partClock199} from '../media/partClock199'

type Delivery=Parameters<ReturnType<typeof partClock199>>[0]
type Step=
 | {kind:'ignore'|'wait'|'invalid'}
 | {kind:'seek';seconds:number}
 | {kind:'sample';seconds:number;playing:boolean}

export const validCue213=(v:number)=>Number.isFinite(v)&&v>=0&&v<3600

// Input is a message from the *current* stage iframe, prechecked by Deck213.
// Only an identified player's own position can advance the public clock.
export function deckClock213(id:string,start:number){
 let read=partClock199(id,0,true)
 let previous:ReturnType<typeof read>|undefined
 let duration=0,position=0
 let requested=start>0?start:null
 let seeking:number|null=null
 let remaining=0
 const wait:Step={kind:'wait'},ignore:Step={kind:'ignore'}
 function reset(){
  read=partClock199(id,duration,true)
  previous=undefined
 }
 function receive(message:Delivery):Step{
  if(!validCue213(start))return {kind:'invalid'}
  if(!['initialDelivery','infoDelivery','onStateChange'].includes(message?.event||''))return ignore
  const data=message.info
  const info=typeof data==='object'&&data?data:{}
  const pulse=read(message)
  if(pulse.hold){
   // Only explicitly signalled ads can request recovery after an interruption.
   // A viewer's own manual seek must always win over the original cue.
   if(position>1&&(info.isAd||info.adPlaying||info.isPlayingAd||info.videoData?.isAd||info.videoData?.isPlayingAd)){
    requested=position
    seeking=null
   }
   previous=pulse
   return wait
  }
  if(pulse===previous)return ignore
  previous=pulse
  const time=pulse.time
  if(!time)return wait
  duration=time.duration
  if(start>=duration/1000)return {kind:'invalid'}
  // A state-only pause, buffer or end can carry an old clock value.
  if(!Number.isFinite(info.currentTime))return wait
  const seconds=time.now/1000
  if(requested!==null){
   const target=requested
   // start= accepts whole seconds only. Correct the initial seek at most
   // once when the player is actually playing the requested edition.
   if(seconds<target-0.15||seconds>target+3){
    if(!time.playing)return wait
    requested=null
    seeking=target
    remaining=4
    reset()
    return {kind:'seek',seconds:target}
   }
   requested=null
  }
  if(seeking!==null){
   // Discard late pre-seek packets without looping if the player has a
   // coarse keyframe or the viewer moved the playhead manually.
   if(Math.abs(seconds-seeking)>2&&remaining>0){remaining--;return wait}
   seeking=null
  }
  position=seconds
  return {kind:'sample',seconds,playing:time.playing}
 }
 return {receive,reset}
}
