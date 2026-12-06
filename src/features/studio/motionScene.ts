import type { PrintContext } from './canvasMedia'

export const motionSpec = { width:720, height:960, fps:30, durationMs:5000 }
export function renderMotionFrame(context:PrintContext, base:ImageBitmap|HTMLCanvasElement, timeMs:number) {
  const {width,height,durationMs}=motionSpec
  context.drawImage(base,0,0,width,height)
  const phase=timeMs/durationMs*Math.PI*2
  const center=width*(.5+.69*Math.sin(phase))
  const streak=context.createLinearGradient(center-width*.37,height*.12,center+width*.31,height*.76)
  streak.addColorStop(0,'#ffffff00')
  streak.addColorStop(.36,'#bddbf000')
  streak.addColorStop(.45,'#cebbfc43')
  streak.addColorStop(.53,'#ffe7ba94')
  streak.addColorStop(.58,'#eac6f355')
  streak.addColorStop(.66,'#dbf5ed00')
  streak.addColorStop(1,'#ffffff00')
  context.save()
  context.globalCompositeOperation='screen'
  context.globalAlpha=.42+.14*Math.cos(phase)
  context.fillStyle=streak
  context.fillRect(14,14,width-28,height-28)
  context.restore()
}
