import { motionSpec, renderMotionFrame } from './motionScene'
import { muxVp8 } from './vp8Webm'
import type { WebmFrame } from './vp8Webm'

export type MotionRequest = { base: ImageBitmap }
export type MotionReply = { blob:Blob; frames:number } | { failed:true }

async function encode({base}:MotionRequest):Promise<MotionReply> {
  let encoder:VideoEncoder|undefined
  let surface:OffscreenCanvas|undefined
  try {
    if(typeof VideoEncoder==='undefined'||typeof OffscreenCanvas==='undefined'||typeof VideoFrame==='undefined') return {failed:true}
    const {width,height,fps,durationMs}=motionSpec
    const profile:VideoEncoderConfig={codec:'vp8',width,height,framerate:fps,bitrate:2_200_000,latencyMode:'quality'}
    let config:VideoEncoderConfig|undefined
    for(const hardwareAcceleration of ['prefer-hardware','no-preference'] as const){
      const candidate={...profile,hardwareAcceleration}
      try {if((await VideoEncoder.isConfigSupported(candidate)).supported){config=candidate;break}} catch { /* Probe the next profile */ }
    }
    if(!config)return {failed:true}
    surface=new OffscreenCanvas(width,height)
    const context=surface.getContext('2d',{alpha:false})
    if(!context)return {failed:true}
    const chunks:WebmFrame[]=[]
    let error:Error|undefined
    let wake:(()=>void)|undefined
    let bytes=0
    encoder=new VideoEncoder({
      output(chunk){
        bytes+=chunk.byteLength
        if(bytes>16_000_000){error=new Error('Encoded video exceeds memory budget');wake?.();return}
        const data=new Uint8Array(chunk.byteLength)
        chunk.copyTo(data)
        chunks.push({time:chunk.timestamp,bytes:data,key:chunk.type==='key'})
      },
      error(cause){error=cause;wake?.()},
    })
    encoder.addEventListener('dequeue',()=>wake?.())
    encoder.configure(config)
    const frameCount=durationMs*fps/1000
    for(let i=0;i<frameCount;i++){
      if(error)throw error
      while(encoder.encodeQueueSize>=4 && !error){
        await new Promise<void>(resolve=>{wake=resolve})
        wake=undefined
      }
      if(error)throw error
      const timestamp=Math.round(i*1_000_000/fps)
      renderMotionFrame(context,base,timestamp/1000)
      const frame=new VideoFrame(surface,{timestamp,duration:Math.round((i+1)*1_000_000/fps)-timestamp})
      try {encoder.encode(frame,{keyFrame:i%fps===0})}
      finally {frame.close()}
    }
    await encoder.flush()
    if(error || chunks.length!==frameCount)throw error ?? new Error('Missing encoded frames')
    const blob=muxVp8(chunks,width,height,fps,durationMs)
    return {blob,frames:frameCount}
  } finally {
    if(encoder && encoder.state!=='closed')encoder.close()
    base.close()
    if(surface){surface.width=0;surface.height=0}
  }
}
self.addEventListener('message',(event:MessageEvent<MotionRequest>)=>{
  void encode(event.data).then(reply=>self.postMessage(reply),()=>self.postMessage({failed:true} satisfies MotionReply))
},{once:true})
