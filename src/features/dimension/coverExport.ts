import { workerTask } from '../../app/workerTask'
import { htmlPng } from '../studio/canvasMedia'
import { exportMotion } from '../studio/exportMotion'
import { motionSpec } from '../studio/motionScene'
import { coverSize,drawUnitCover } from './unitCover'
import type { UnitCoverDraft } from './unitCover'
import type { CoverReply } from './unitCover.worker'

export async function saveUnitArtwork(draft:UnitCoverDraft, kind:'png'|'motion', signal:AbortSignal) {
  if (kind==='png' && typeof Worker==='function' && typeof OffscreenCanvas==='function'){
    try {
      const reply=await workerTask<UnitCoverDraft,CoverReply>(new Worker(new URL('./unitCover.worker.ts',import.meta.url),{type:'module'}),
        draft,signal,17_000)
      if('blob' in reply)return {blob:reply.blob,extension:'png' as const}
    } catch {signal.throwIfAborted()}
  }
  const canvas=document.createElement('canvas')
  const size=kind==='png'?coverSize:motionSpec
  canvas.width=size.width;canvas.height=size.height
  try{
    const context=canvas.getContext('2d',{alpha:false})
    if(!context)throw new Error('Canvas unavailable')
    await drawUnitCover(context,size.width,size.height,draft,signal,true)
    signal.throwIfAborted()
    if(kind==='png')return {blob:await htmlPng(canvas,signal),extension:'png' as const}
    return await exportMotion(canvas,signal)
  }finally{canvas.width=0;canvas.height=0}
}
