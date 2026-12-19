import { loadPrintFonts, paintCover, paintImages, printText } from '../studio/canvasMedia'
import type { PrintContext } from '../studio/canvasMedia'
import { maxTradeGroup } from './matching'

export type TradeTile = { id:string; label:string; serial:string; color:string; url?:string; backup?:string }
export const tradeFormats = { social:[1600,2000], square:[1600,1600] } as const
export type TradeFormat = keyof typeof tradeFormats
export type TradeDraft = {
  format:TradeFormat; paper:'dark'|'light'; name:string; date:string; fonts:string[]
  have:{title:string;tiles:TradeTile[]}; wish:{title:string;tiles:TradeTile[]}; empty:string
}
export async function drawTrade(context:PrintContext, draft:TradeDraft, signal:AbortSignal, html=false) {
  const [width,height]=tradeFormats[draft.format]
  if (draft.have.tiles.length>maxTradeGroup || draft.wish.tiles.length>maxTradeGroup) throw new Error('Trade sheet exceeds capacity')
  const dark=draft.paper==='dark', paper=dark?'#151416':'#f5eee2', ink=dark?'#faf2e4':'#25201e', subtle=dark?'#dcc0a6':'#604639'
  await loadPrintFonts(draft.fonts,signal)
  signal.throwIfAborted()
  context.fillStyle=paper
  context.fillRect(0,0,width,height)
  context.strokeStyle=subtle
  context.lineWidth=2
  context.strokeRect(38,38,width-76,height-76)
  printText(context,'THE 24TH PLATFORM',68,104,880,28,subtle,680)
  printText(context,draft.date,width-260,104,180,27,subtle)
  printText(context,'Objekt Trade Card',68,199,width-136,77,ink,600)
  printText(context,draft.name,70,262,width-140,31,subtle)
  const left=70, gap=46, pane=(width-left*2-gap)/2
  const groups=[draft.wish,draft.have]
  const start = performance.now()
  const jobs = groups.flatMap((group,column)=>{
    const n=group.tiles.length
    const x=left+column*(pane+gap)
    printText(context,`${group.title}  /  ${n}`,x,350,pane,42,ink,650)
    context.fillStyle=subtle
    context.fillRect(x,371,pane,2)
    if (!n) printText(context,draft.empty,x,448,pane,30,subtle)
    const columns=n>12?4:n>4?3:2
    const rows=Math.max(1,Math.ceil(n/columns))
    const cellW=(pane-(columns-1)*13)/columns
    const cellH=Math.min(cellW*1.45,(height-500)/rows)
    return group.tiles.map((item,i)=>({ ...item, x:x+(i%columns)*(cellW+13), y:399+Math.floor(i/columns)*cellH,
      w:cellW, h:Math.min(cellH-53,cellW*1.18) }))
  })
  let paintMs=0
  const missing=await paintImages(jobs,240,signal,(item,_,image)=>{
    const t=performance.now()
    const {x,y,w,h}=item
    context.fillStyle=item.color
    context.fillRect(x,y,w,h)
    if (image) paintCover(context,image,x,y,w,h)
    else {
      context.fillStyle='#261b23b5'
      context.fillRect(x,y,w,h)
      printText(context,item.serial||item.id,x+10,y+h*.53,w-20,26,'#fff8ed',690)
    }
    printText(context,item.label,x,y+h+23,w,22,ink,640)
    printText(context,item.serial||item.id,x,y+h+47,w,20,subtle)
    paintMs+=performance.now()-t
  },html)
  printText(context,'THE 24TH PLATFORM / MY WAV',68,height-67,width-136,23,subtle)
  return { missing, paintMs, compositionMs:performance.now()-start }
}
