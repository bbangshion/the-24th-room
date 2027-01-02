// Use only the embedded player's reported media clock. Never use a page
// timer, a playback request, an advert's end event or a predicted start.
export type MediaClock={now:number;duration:number;ended:boolean;playing:boolean}
export type Pulse199={time:MediaClock|null;hold:boolean}
export function fullLength(ms:unknown):ms is number{
  return typeof ms==='number'&&Number.isSafeInteger(ms)&&ms>=90000&&ms<3600000
}
export function duration199(value:unknown){
  const parts=typeof value==='string'?/^PT(?:(\d+)M)?(?:(\d+)S)?$/.exec(value):null
  if(!parts)return
  const ms=(Number(parts[1]||0)*60+Number(parts[2]||0))*1000
  if(fullLength(ms))return ms
}
function infoId(source:unknown){
  if(typeof source!=='string'||!source)return ''
  try{
    const url=new URL(source)
    return url.searchParams.get('v')||url.pathname.match(/^\/embed\/([\w-]{11})/)?.[1]||''
  }catch{return ''}
}
type Details={
  videoData?:{video_id?:string;videoId?:string;isAd?:boolean;isPlayingAd?:boolean}
  videoUrl?:string;videoId?:string
  currentTime?:number;duration?:number;playerState?:number
  adPlaying?:boolean;isAd?:boolean;isPlayingAd?:boolean
}
type Delivery={event?:string;info?:Details|number}
export function partClock199(id:string,expected=0,strict=false){
  let current:Pulse199={time:null,hold:false}
  let length=0,state=-1,identified=false
  const known=fullLength(expected)?expected:0
  function hold(){
    length=0;state=-1;identified=false
    if(!current.hold)current={time:current.time?{...current.time,playing:false}:null,hold:true}
    return current
  }
  return (packet:Delivery):Pulse199=>{
    const evt=packet?.event
    if(evt!=='infoDelivery'&&evt!=='initialDelivery'&&evt!=='onStateChange')return current
    const raw=packet.info
    const info=typeof raw==='object'&&raw?raw:{}
    const ids=[info.videoData?.video_id,info.videoData?.videoId,infoId(info.videoUrl),info.videoId].filter(Boolean)
    const sec=info.currentTime
    const next=evt==='onStateChange'&&typeof raw==='number'?raw:info.playerState
    const ms=typeof info.duration==='number'&&Number.isFinite(info.duration)&&info.duration>0?Math.round(info.duration*1000):0
    const prev=current.time
    const reference=known||prev?.duration||0
    // Some embeds expose an ad flag, others only change the video identity
    // or clock. Never assume a flag is available. Reject alternate editions.
    if(info.adPlaying||info.isAd||info.isPlayingAd||info.videoData?.isAd||info.videoData?.isPlayingAd||
       ids.some(v=>v!==id)||(ms&&(!fullLength(ms)||(reference&&Math.abs(ms-reference)>(strict?1100:2200)))))return hold()
    // 20.4: for invalid duration reports, a preroll cannot inherit the
    // previous length or ID. A bare state change is never identity proof.
    if(info.duration!==undefined&&!ms&&prev)return hold()
    if(ids.includes(id))identified=true
    if(current.hold&&!identified)return current
    if(ms)length=ms
    if(typeof next==='number')state=next
    if(state===0){
      if(!prev||current.hold||prev.ended)return current
      // onStateChange(0) also arrives at advertisement boundaries.
      // Only close a clock at its tail or with an explicit tail position.
      const ending=typeof sec==='number'&&Number.isFinite(sec)&&sec>=0
        ? Math.round(sec*1000) : prev.now
      if(ending>prev.duration+1250||ending<prev.duration-1600)return hold()
      current={hold:false,time:{now:prev.duration,duration:prev.duration,playing:false,ended:true}}
      return current
    }
    if(state!==1&&state!==2){
      if(prev?.playing&&!current.hold)current={hold:false,time:{...prev,playing:false}}
      return current
    }
    if(!length||typeof sec!=='number'||!Number.isFinite(sec)||sec<0||sec*1000>length+1250){
      if(state===2&&prev?.playing&&!current.hold)current={hold:false,time:{...prev,playing:false}}
      return current
    }
    // After an interruption require a new match, not merely a play event.
    if(!identified&&(strict||!reference))return current
    if(state===2&&sec===0&&(!prev||current.hold))return current
    const now=Math.min(Math.round(sec*1000),length)
    // Partial anonymous packets normally report only a moving playhead.
    // Reacquire the film after a backwards reset or a large anonymous jump.
    // Explicit seeks with a matching ID are absolute, including when paused.
    if(strict&&prev&&!current.hold&&!ids.includes(id)&&
        (now<prev.now-650||now>prev.now+6000||prev.ended&&now!==prev.now))return hold()
    if(prev&&state===2&&next===undefined&&!ids.includes(id)&&now!==prev.now)return current
    if(prev&&!prev.ended&&!current.hold&&prev.now===now&&prev.duration===length&&prev.playing===(state===1))return current
    current={hold:false,time:{now,duration:length,ended:false,playing:state===1}}
    return current
  }
}
