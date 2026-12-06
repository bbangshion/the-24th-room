import { workerTask } from '../../app/workerTask'
import { motionSpec, renderMotionFrame } from './motionScene'
import type { MotionReply, MotionRequest } from './motion.worker'

type MotionFile = { blob:Blob; extension:'webm'|'mp4'; path:'webcodecs'|'recorder' }

function recordMotion(base:HTMLCanvasElement, signal:AbortSignal):Promise<MotionFile> {
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted()
    if (typeof MediaRecorder!=='function'||!HTMLCanvasElement.prototype.captureStream||document.hidden) {
      reject(new Error('Motion recording unavailable'));return
    }
    const {width,height,fps,durationMs}=motionSpec
    const types=['video/mp4;codecs=avc1.42001f','video/mp4','video/webm;codecs=vp8','video/webm']
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    const context=canvas.getContext('2d',{alpha:false})
    if(!context){reject(new Error('Canvas unavailable'));return}
    let stream:MediaStream|undefined,recorder:MediaRecorder|undefined
    let animation=0,timer:number|undefined,finished=false,end=0,start=0,didReachEnd=false
    let byteLength=0
    const chunks:Blob[]=[]
    function finish(error?:unknown, result?:MotionFile) {
      if(finished)return
      finished=true
      signal.removeEventListener('abort',abort)
      document.removeEventListener('visibilitychange',onVisibility)
      cancelAnimationFrame(animation)
      if(timer!==undefined)clearTimeout(timer)
      if(recorder){
        recorder.ondataavailable=null;recorder.onstop=null;recorder.onerror=null
        if(recorder.state!=='inactive')try{recorder.stop()}catch{ /* Stream cleanup follows */ }
      }
      stream?.getTracks().forEach(track=>track.stop())
      canvas.width=0;canvas.height=0
      chunks.length=0
      if(result)resolve(result)
      else reject(error??new Error('Recording unavailable'))
    }
    const abort=()=>finish(signal.reason)
    const onVisibility=()=>{if(document.hidden)finish(new Error('Recording paused in the background'))}
    try {
      renderMotionFrame(context,base,0)
      stream=canvas.captureStream(fps)
      let selected:string|undefined
      for(const type of types) {
        if(!MediaRecorder.isTypeSupported(type)) continue
        try {recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:2_400_000});selected=type;break}
        catch { /* Try the next declared format */ }
      }
      if(!recorder || !selected) throw new Error('No MP4 or WebM recorder')
      const current=recorder
      signal.addEventListener('abort',abort,{once:true})
      document.addEventListener('visibilitychange',onVisibility)
      current.ondataavailable=event=>{
        byteLength+=event.data.size
        if(byteLength>16_000_000){finish(new Error('Recording exceeds memory budget'));return}
        if(event.data.size)chunks.push(event.data)
      }
      current.onerror=()=>finish(new Error('Canvas recorder failed'))
      current.onstop=()=>{
        const type=(current.mimeType||selected||'').split(';')[0]
        if(!didReachEnd||!chunks.length||!['video/webm','video/mp4'].includes(type)){finish();return}
        finish(undefined,{blob:new Blob(chunks,{type}),extension:type==='video/mp4'?'mp4':'webm',path:'recorder'})
      }
      current.start()
      start=performance.now();end=start+durationMs
      let lastFrame=-1
      function frame(now:number){
        if(finished)return
        if(now>=end){
          didReachEnd=true
          if(current.state!=='inactive')current.stop()
          return
        }
        const target=Math.floor((now-start)*fps/1000)
        if(target>lastFrame && context){renderMotionFrame(context,base,target*1000/fps);lastFrame=target}
        animation=requestAnimationFrame(frame)
      }
      animation=requestAnimationFrame(frame)
      timer=window.setTimeout(()=>finish(new Error('Canvas recorder timed out')),8500)
    } catch(error) {finish(error)}
  })
}

export async function exportMotion(base:HTMLCanvasElement,signal:AbortSignal):Promise<MotionFile> {
  signal.throwIfAborted()
  if('Worker' in window && typeof createImageBitmap==='function' && typeof VideoEncoder==='function'){
    let bitmap:ImageBitmap|undefined
    try {
      bitmap=await createImageBitmap(base)
      signal.throwIfAborted()
      const worker=new Worker(new URL('./motion.worker.ts',import.meta.url),{type:'module'})
      const reply=await workerTask<MotionRequest,MotionReply>(worker,{base:bitmap},signal,28_000,[bitmap])
      if('blob' in reply && reply.blob.size) return {blob:reply.blob,extension:'webm',path:'webcodecs'}
    } catch {signal.throwIfAborted()}
    finally {bitmap?.close()}
  }
  return recordMotion(base,signal)
}
