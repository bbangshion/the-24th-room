import { loadPrintFonts, paintCover, paintImages, printText } from '../studio/canvasMedia'
import type { PrintContext } from '../studio/canvasMedia'

export const coverSize={width:2400,height:3200}
export type UnitPortrait={id:string;name:string;accent:string;url?:string}
export type UnitCoverDraft={title:string;concept:string;label:string;date:string;theme:'dark'|'light';fonts:string[];members:UnitPortrait[]}

export async function drawUnitCover(context:PrintContext,width:number,height:number,draft:UnitCoverDraft,signal:AbortSignal,html=false){
  if(draft.members.length<2||draft.members.length>8)throw new Error('Invalid cover lineup')
  await loadPrintFonts(draft.fonts,signal)
  signal.throwIfAborted()
  const dark=draft.theme==='dark'
  const paper=dark?'#181519':'#f5ebdc'
  const ink=dark?'#faf0df':'#251f21'
  const accent=dark?'#e2bca1':'#815f4a'
  context.save()
  context.scale(width/720,height/960)
  try{
    context.fillStyle=paper
    context.fillRect(0,0,720,960)
    context.strokeStyle=accent
    context.lineWidth=1.6
    context.strokeRect(25,25,670,910)
    printText(context,'THE 24TH PLATFORM',45,73,620,23,ink,680)
    printText(context,draft.label,45,126,620,25,accent)
    printText(context,draft.title,45,198,630,55,ink,750)
    const columns=draft.members.length<=4?2:draft.members.length<=6?3:4
    const rows=Math.ceil(draft.members.length/columns)
    const gap=12,x=45,y=235
    const available=720-2*x
    const w=(available-gap*(columns-1))/columns
    const h=(520-gap*(rows-1))/rows
    await paintImages(draft.members,Math.min(520,Math.ceil(w*width/720)),signal,(portrait,index,image)=>{
      const px=x+(index%columns)*(w+gap),py=y+Math.floor(index/columns)*(h+gap)
      context.fillStyle=portrait.accent
      context.fillRect(px,py,w,h)
      if(image)paintCover(context,image,px,py,w,h)
      else printText(context,portrait.id,px+10,py+h*.51,w-20,38,ink,720)
      context.fillStyle='#1a1318e5'
      context.fillRect(px,py+h-38,w,38)
      printText(context,portrait.name,px+8,py+h-12,w-16,18,'#fff4df',650)
    },html)
    printText(context,draft.concept,45,828,630,32,ink,650)
    printText(context,`${draft.members.map(member=>member.id).join(' · ')}   /   ${draft.date}`,45,887,630,19,accent)
  } finally {context.restore()}
}
