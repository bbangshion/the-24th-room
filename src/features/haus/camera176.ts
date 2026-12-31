export const formats = ['native','1:1','4:5','16:9'] as const
export type PhotoSettings = { format: typeof formats[number]; edge: number }
export function fitPhoto(width:number,height:number,{format,edge}:PhotoSettings,cap=3840){
  const [a,b]=format==='native'?[width,height]:format.split(':').map(Number)
  const aspect=a/b
  const nativeEdge=Math.min(width/a,height/b)*Math.max(a,b)
  const maxPx=cap<=1600?2560000:cap<=2560?5184000:8294400
  const long=Math.min(edge||nativeEdge,cap,Math.sqrt(maxPx*Math.max(aspect,1/aspect)))
  const scale=long/Math.max(a,b)
  const unit=format==='native'?scale:Math.floor(scale)
  const w=Math.max(1,Math.floor(a*unit+1e-8)), h=Math.max(1,Math.floor(b*unit+1e-8))
  // Crop the camera frustum, never an enlarged low-resolution preview.
  const fullW=Math.max(w,Math.round(h*width/height)),fullH=Math.max(h,Math.round(w*height/width))
  return {w,h,fullW,fullH,left:Math.floor((fullW-w)/2),top:Math.floor((fullH-h)/2)}
}
