import { currentPortrait } from '../../data/currentPortrait'
import { media } from '../../data/DataSyncService'
import type { Member } from '../../data/model'
import { translate, uiCopy } from '../../i18n/locale'
import type { Locale } from '../../i18n/locale'
import { memberName } from '../../i18n/records'
import type { FoilClass } from '../hologram/HolographicObjektCard'

export const templates=['edition','gallery','ticket','receipt'] as const
export type Template=typeof templates[number]
export const output={width:2400,height:3200}
export interface PrintDraft {
  member:Member; template:Template; nickname:string; note:string; date:string; locale:Locale
  figures: readonly (readonly [string,number])[]
}
const paper='#f5eee2', ink='#221d1a', bronze='#af8262'
const sans='ArchiveSansJP, ArchiveSans, "Noto Sans JP", sans-serif'
const serif='Instrument, ArchiveSansJP, ArchiveSans, Georgia, serif'

function localPortrait(path?:string) {
  const url=media(path)
  return url && new URL(url).origin===location.origin ? url : undefined
}
const portraits=new Map<string,Promise<HTMLImageElement|null>>()
export function portraitFor(member:Member) {
  const view=currentPortrait(member.id)
  const [high,small]=[localPortrait(view.high),localPortrait(view.image)]
  let pending=portraits.get(member.id)
  if (pending) {
    portraits.delete(member.id)
    portraits.set(member.id,pending)
    return pending
  }
  pending=(async()=>{
    for(const source of [...new Set([high,small])]) {
      if(!source)continue
      const image=new Image()
      image.decoding='async'
      image.src=source
      try {await image.decode();return image} catch { /* The portrait will use the room palette if unavailable. */ }
    }
    return null
  })()
  portraits.set(member.id,pending)
  if(portraits.size>4){
    const oldest=portraits.keys().next().value
    if(oldest)portraits.delete(oldest)
  }
  return pending
}

function text(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,style:string,color:string,width:number) {
  ctx.font=style;ctx.fillStyle=color;ctx.fillText(uiCopy(value),x,y,width)
}
function lines(ctx:CanvasRenderingContext2D,value:string,resolution:number,limit:number) {
  const result:string[]=[]
  let line=''
  for(const ch of Array.from(uiCopy(value))) {
    if(line && ctx.measureText(line+ch).width>resolution) {
      result.push(line.trim())
      line=''
      if(result.length===limit)return result
    }
    line+=ch
  }
  if (line.trim()) result.push(line.trim())
  return result
}
function writeNote(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,width:number,color:string) {
  if(!value)return
  ctx.font=`500 28px ${sans}`;ctx.fillStyle=color
  lines(ctx,value,width,3).forEach((line,index)=>ctx.fillText(line,x,y+36*index,width))
}
function rule(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,color:string) {
  ctx.strokeStyle=color;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.stroke()
}
function picture(ctx:CanvasRenderingContext2D,image:HTMLImageElement|null,member:Member,x:number,y:number,w:number,h:number) {
  ctx.save()
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
  ctx.fillStyle=member.room.accent;ctx.fillRect(x,y,w,h)
  if(image) {
    const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)
    const dw=image.naturalWidth*scale,dh=image.naturalHeight*scale
    ctx.drawImage(image,x+(w-dw)/2,y+(h-dh)*.38,dw,dh)
  } else {
    ctx.globalAlpha=.22
    text(ctx,member.id,x+30,y+h-35,`400 ${Math.min(138,h*.55)}px ${serif}`,paper,w-60)
  }
  ctx.restore()
}

const printFoil: Record<FoilClass, {colour:string;opacity:number}> = {
  First:{colour:'#ead5ae',opacity:.18},
  Special:{colour:'#cba8c7',opacity:.26},
  Double:{colour:'#b4c8d7',opacity:.23},
  Premier:{colour:'#f2ce8a',opacity:.32},
}

export function renderPrint(canvas:HTMLCanvasElement,draft:PrintDraft,image:HTMLImageElement|null,width=900,height=1200,foilClass?:FoilClass) {
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d')
  if(!ctx)return false
  ctx.scale(width/900,height/1200)
  const {member,nickname,note,template,figures,locale}=draft
  const date=draft.date.replaceAll('-','.')
  const main=memberName(member,locale),caption=`${member.id} / ${member.room.title}`
  const footer=`THE 24TH PLATFORM · ${date}`
  const credit=currentPortrait(member.id).credit
  if(template==='edition') {
    ctx.fillStyle=paper;ctx.fillRect(0,0,900,1200)
    text(ctx,'THE 24TH PLATFORM',62,120,`400 84px ${serif}`,ink,776)
    rule(ctx,64,143,772,ink)
    text(ctx,caption,64,184,`600 23px ${sans}`,ink,772)
    picture(ctx,image,member,64,215,772,560)
    text(ctx,main,64,867,`400 77px ${serif}`,ink,772)
    text(ctx,nickname,64,923,`550 33px ${sans}`,ink,772)
    writeNote(ctx,note,64,970,772,ink)
    rule(ctx,64,1096,772,ink)
    text(ctx,date,64,1143,`600 20px ${sans}`,ink,340)
    if(credit)text(ctx,credit,430,1143,`400 17px ${sans}`,ink,406)
  } else if(template==='gallery') {
    ctx.fillStyle='#141416';ctx.fillRect(0,0,900,1200)
    ctx.strokeStyle='#5a4a44';ctx.lineWidth=2;ctx.strokeRect(34,34,832,1132)
    text(ctx,'THE 24TH ROOM',70,126,`500 25px ${sans}`,'#dfbda0',740)
    text(ctx,main,68,218,`400 77px ${serif}`,paper,750)
    picture(ctx,image,member,145,259,610,585)
    text(ctx,caption,74,912,`600 22px ${sans}`,'#dfbda0',760)
    text(ctx,nickname,74,961,`500 31px ${sans}`,paper,750)
    writeNote(ctx,note,74,1009,750,paper)
    text(ctx,footer,74,1124,`600 18px ${sans}`,'#dfbda0',440)
    if(credit)text(ctx,credit,530,1124,`400 15px ${sans}`,paper,295)
  } else if(template==='ticket') {
    ctx.fillStyle='#ece1d4';ctx.fillRect(0,0,900,1200)
    const foil=ctx.createLinearGradient(85,130,784,979)
    foil.addColorStop(0,'#cc9d9a');foil.addColorStop(.26,'#efdcc0');foil.addColorStop(.51,'#acbfc8')
    foil.addColorStop(.73,'#dac9dc');foil.addColorStop(1,'#d9a987')
    ctx.fillStyle=foil;ctx.fillRect(65,65,770,1070)
    ctx.strokeStyle='#745d55';ctx.lineWidth=2;ctx.strokeRect(96,98,708,1004)
    text(ctx,'THE 24TH ROOM',126,184,`400 75px ${serif}`,ink,643)
    text(ctx,translate(locale,'전시 관람권'),128,234,`650 28px ${sans}`,ink,640)
    picture(ctx,image,member,128,275,365,480)
    text(ctx,member.id,529,405,`400 82px ${serif}`,ink,239)
    text(ctx,main,529,504,`550 39px ${sans}`,ink,239)
    text(ctx,member.room.title,531,559,`400 34px ${serif}`,ink,235)
    text(ctx,date,531,629,`550 24px ${sans}`,ink,235)
    ctx.setLineDash([8,8]);rule(ctx,96,793,708,'#866753');ctx.setLineDash([])
    text(ctx,nickname,128,860,`500 42px ${sans}`,ink,645)
    writeNote(ctx,note,128,920,650,ink)
    if(credit)text(ctx,credit,128,1053,`400 17px ${sans}`,ink,645)
  } else {
    ctx.fillStyle='#e1d6c6';ctx.fillRect(0,0,900,1200)
    ctx.fillStyle='#fff9ef';ctx.fillRect(85,54,730,1092)
    text(ctx,'THE 24TH PLATFORM',129,139,`400 60px ${serif}`,ink,638)
    text(ctx,translate(locale,'아카이브 덕질 영수증'),133,187,`650 23px ${sans}`,ink,630)
    ctx.setLineDash([8,7]);rule(ctx,130,214,640,bronze);ctx.setLineDash([])
    picture(ctx,image,member,131,252,175,187)
    text(ctx,main,344,325,`400 53px ${serif}`,ink,421)
    text(ctx,caption,345,372,`550 20px ${sans}`,ink,415)
    text(ctx,nickname,345,421,`500 25px ${sans}`,ink,415)
    figures.forEach(([label,value],index)=>{
      const y=535+index*83
      rule(ctx,131,y-43,638,bronze)
      text(ctx,label,133,y,`500 24px ${sans}`,ink,495)
      ctx.textAlign='right';text(ctx,String(value),770,y,`600 32px ${sans}`,ink,122);ctx.textAlign='left'
    })
    writeNote(ctx,note,133,833,628,ink)
    rule(ctx,131,973,638,bronze)
    text(ctx,date,133,1023,`600 22px ${sans}`,ink,628)
    if(credit)text(ctx,credit,133,1092,`400 17px ${sans}`,ink,628)
  }
  if (foilClass) {
    const foil=printFoil[foilClass]
    const sheen=ctx.createLinearGradient(20,15,880,1185)
    sheen.addColorStop(0,foil.colour)
    sheen.addColorStop(.38,'#fff0')
    sheen.addColorStop(.54,'#cfede8')
    sheen.addColorStop(.73,'#fff0')
    sheen.addColorStop(1,foil.colour)
    ctx.save()
    ctx.globalCompositeOperation='screen'
    ctx.globalAlpha=foil.opacity
    ctx.strokeStyle=sheen
    ctx.lineWidth=8
    ctx.strokeRect(30,30,840,1140)
    ctx.restore()
  }
  return true
}
