import { byId, rooms } from '../registry.js'
import { portraitFor } from '../portrait-view.js'
import { W,H } from '../rooms/draw.js'
import { loadRoom } from '../stage.js'
import { galleryBands } from '../exhibition/room-zero-art.js'
import { makePair, paintPair } from './pair-art.js'
import { paintSky } from './sky-art.js'
import { artistTitle, maskVisits, pairProfile } from './model.js'

const inks={
  linen:['#e9deca','#272823','#746451'],
  graphite:['#20211e','#f1e8d6','#c89d7c'],
  umber:['#342a25','#f5e7cb','#d9ad81'],
}

export function eligiblePortrait(id) {
  const p=portraitFor(id)
  return p?.license==='CC BY 3.0' && p.licenseUrl==='https://creativecommons.org/licenses/by/3.0/' &&
    Boolean(p.author && /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(p.source) && p.variants?.length)
}

async function readPortrait(id,getFile) {
  const entry=portraitFor(id)
  const image=new Image()
  image.decoding='async'
  const settled=new Promise((resolve,reject)=>{
    image.onload=()=>resolve({id,entry,image})
    image.onerror=reject
  })
  image.src=getFile(entry.variants.at(-1).webp)
  return settled
}

function inkset(settings) {
  if (settings.template==='mono') return ['#e7e6de','#1c1c19','#66665c']
  if (settings.template==='cinematic') return ['#1b1b18','#eee5d3','#ae8b70']
  return inks[settings.paper]
}

export function posterPlan(w,h,settings) {
  const base=Math.min(w,h)
  const m=Math.round(base*(settings.margin==='tight'?.048:settings.margin==='wide'?.113:.077))
  const wide=w>1.18*h
  const inner=w-m*2
  const variant={
    swiss: {area:[m,h*.365,inner,h*.455],head:[m,h*.16,inner],scale:.099,key:'top'},
    gallery: {area:[m,h*.165,inner,h*.49],head:[m,h*.728,inner],scale:.108,key:'bottom'},
    cinematic: {area:[m,h*.245,inner,h*.425],head:[m,h*.735,inner],scale:.109,key:'bottom'},
    quiet: {area:[wide?w*.43:w*.235,h*.29,wide?w*.47:w*.57,h*.447],head:[m,h*.168,inner],scale:.091,key:'top'},
    type: {area:[m,h*.535,inner,h*.28],head:[m,h*.177,inner],scale:.146,key:'top'},
    mono: {area:[w*.303,h*.165,w*.62,h*.51],head:[m,h*.747,inner],scale:.087,key:'bottom'},
    grid: {area:[m,h*.17,w*.60,h*.537],head:[m,h*.753,inner],scale:.079,key:'bottom'},
    minimal: {area:[w*.27,h*.24,w*.46,h*.408],head:[m,h*.745,inner],scale:.104,key:'bottom'},
  }[settings.template]
  const a=variant.area.slice()
  if (settings.placement==='right' && a[2]<inner) a[0]=w-m-a[2]
  return {...variant,area:a,pad:m,w,h,base}
}

function rule(c,xy,stroke,color) {
  c.strokeStyle=color;c.lineWidth=stroke
  c.beginPath();c.moveTo(xy[0],xy[1]);c.lineTo(xy[2],xy[3]);c.stroke()
}

function lineWrap(c,text,width,max=2) {
  const lines=[]
  let current=''
  const segments=text.includes(' ')?text.split(/ +/):Array.from(text)
  const gap=text.includes(' ')?' ':''
  for (const segment of segments) {
    const candidate=current?current+gap+segment:segment
    if (current && c.measureText(candidate).width>width) {
      lines.push(current)
      current=segment
    } else current=candidate
  }
  if (current) lines.push(current)
  if (lines.length<=max) return lines
  return [...lines.slice(0,max-1),Array.from(lines[max-1]).slice(0,-1).join('')+'…']
}

function contained(c,img,x,y,w,h) {
  const factor=Math.min(w/img.naturalWidth,h/img.naturalHeight)
  const a=img.naturalWidth*factor,b=img.naturalHeight*factor
  c.drawImage(img,x+(w-a)/2,y+(h-b)/2,a,b)
}

function abstractArt(c,data,x,y,w,h) {
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y)
  c.fillStyle='#22231d';c.fillRect(0,0,w,h)
  if (data.kind==='sky') {
    paintSky(c,w,h,data.stars)
  } else if (data.kind==='completion') {
    c.scale(w/1000,h/640)
    for (const {room,points,opacity} of galleryBands(rooms)) {
      c.fillStyle=room.accent;c.globalAlpha=opacity;c.beginPath()
      points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()
    }
  } else if (data.kind==='pair') {
    c.scale(w/W,h/H);paintPair(c,data.profile,data.paints,.5)
  } else if (data.kind==='room') {
    c.scale(w/W,h/H);data.paint(c,{value:data.room.rest,x:.5,y:.5,scroll:0,mobile:false})
  } else {
    const {palette}=data
    for (let i=0;i<palette.length; i++) {
      c.fillStyle=palette[i];c.globalAlpha=.87
      const at=(i+.5)/(palette.length+.25)
      c.beginPath();c.moveTo(w*at,0);c.lineTo(w*(at+.095),0);c.lineTo(w*(at-.13),h);c.lineTo(w*(at-.28),h);c.closePath();c.fill()
    }
    c.globalAlpha=.64
    rule(c,[0,h*.72,w,h*.42],Math.max(1,w*.0015),'#eadbc2')
  }
  c.restore()
}

async function material(settings,ctx) {
  const base={pictures:[]}
  const ids=settings.work?.split('-') || (settings.personal?.stops||[]).flatMap(x=>x.split('-'))
  const seen=[...new Set(ids)]
  if (settings.image && seen.length) {
    const licensed=seen.slice(0,2).filter(eligiblePortrait)
    const result=await Promise.allSettled(licensed.map(id=>readPortrait(id,ctx.getFile)))
    base.pictures=result.filter(v=>v.status==='fulfilled').map(v=>v.value)
  }
  if (settings.type==='single') {
    const {paint}=await loadRoom(settings.work)
    return {...base,kind:'room',room:byId[settings.work],paint}
  }
  if (settings.type==='dual') return {...base,kind:'pair',profile:pairProfile(settings.work),paints:await makePair(settings.work)}
  if (settings.type==='constellation') return {...base,kind:'sky',stars:maskVisits(settings.stars)}
  if (settings.type==='completion') return {...base,kind:'completion'}
  const palette=settings.type==='personal' ? seen.slice(0,12).map(id=>byId[id].accent) : ['#96705b','#b35a52','#d1b596','#829287']
  return {...base,kind:'bands',palette}
}

function defaultTitle(data,w) {
  if (data.type==='personal') return data.personal.title||w.untitled
  if (data.type==='season') return 'ANDLESS'
  if (data.type==='constellation') return 'The Constellation'
  if (data.type==='completion') return 'We Are One'
  return artistTitle(data.work)
}

export async function preparePoster(settings,ctx) {
  const data=await material(settings,ctx)
  try {
    await Promise.all([
      document.fonts?.load('72px "Room Serif"',settings.title||'The 24th Room'),
      document.fonts?.load('italic 72px "Room Serif"','Room'),
    ])
  } catch { /* CSS font fallback is available. */ }
  return data
}

export function drawPoster(canvas,settings,data,ctx) {
  const {width:w,height:h}=canvas
  const c=canvas.getContext('2d',{alpha:false})
  if (!c) throw Error('Canvas unavailable')
  const plan=posterPlan(w,h,settings)
  const {pad:m,base}=plan
  const [ground,ink,accent]=inkset(settings)
  const size=base/1080
  c.fillStyle=ground;c.fillRect(0,0,w,h)
  const [x,y,aw,ah]=plan.area
  rule(c,[m,h*.085,w-m,h*.085],size,accent)
  rule(c,[m,h*.905,w-m,h*.905],size,accent)
  if (['swiss','grid'].includes(settings.template)) {
    for (const fraction of [.35,.68]) rule(c,[w*fraction,h*.116,w*fraction,h*.881],size*.75,accent)
  }
  abstractArt(c,data,x,y,aw,ah)
  if (data.pictures.length) {
    const inset=aw*.11
    c.fillStyle=settings.template==='cinematic'?'#201e1b':'#e9deca'
    const n=data.pictures.length, pw=aw*(n===1?.57:.32), ph=ah*.92
    for (const [i,{image}] of data.pictures.entries()) {
      const px=n===1?(settings.placement==='right'?x+aw-pw-inset:x+inset):x+inset+i*(aw-pw-inset*2)
      const py=y+ah*(i===1?.065:.035)
      c.fillRect(px,py,pw,ph)
      contained(c,image,px+pw*.055,py+ph*.045,pw*.89,ph*.91)
    }
  }
  if (settings.frame) {
    c.strokeStyle=accent;c.lineWidth=size*1.65;c.strokeRect(x-size*3,y-size*3,aw+size*6,ah+size*6)
  }
  const [hx,hy,hw]=plan.head
  const headline=settings.serif?'"Room Serif","Noto Serif CJK KR","Noto Serif CJK JP",Georgia,serif':'system-ui,sans-serif'
  const italic=settings.template==='quiet' && settings.serif?'italic ':''
  const title=settings.title||defaultTitle(settings,ctx.words)
  const subtitle=settings.subtitle || (settings.work?.toUpperCase().replace('-',' × ') || (settings.type==='season'?'EXHIBITION 001':''))
  const subtitleSize=(settings.template==='type'?21:24)*size
  const limit=(plan.key==='bottom'?h*.895:y)-hy-(subtitle?subtitleSize*1.7:0)-size*10
  const maxLines=settings.template==='type'?3:2
  let fontSize=base*plan.scale
  let lines=[]
  for (let attempt=0;attempt<3;attempt++) {
    c.font=`${italic}${fontSize}px ${headline}`
    lines=lineWrap(c,title,hw,maxLines)
    const nextSize=Math.min(fontSize,limit/(lines.length*.92+.1))
    if (nextSize>=fontSize) break
    fontSize=nextSize
  }
  c.fillStyle=ink
  c.textAlign=settings.align==='center'?'center':'left'
  const textX=settings.align==='center'?w/2:hx
  c.textBaseline='top'
  c.font=`${italic}${fontSize}px ${headline}`
  lines.forEach((line,i)=>c.fillText(line,textX,hy+i*fontSize*.92,hw))
  c.font=`${subtitleSize}px system-ui,sans-serif`
  if (subtitle) c.fillText(subtitle,textX,hy+fontSize*(lines.length*.92+.14),hw)
  c.textAlign='left'
  c.font=`${19*size}px ui-monospace,monospace`
  c.fillText('THE 24TH ROOM',m,h*.048,w-m*2)
  c.textAlign='right'
  c.fillText(settings.number || settings.date || 'INDEPENDENT EXHIBITION',w-m,h*.048,(w-2*m)*.5)
  c.textAlign='left'
  c.font=`${14*size}px ui-monospace,monospace`
  c.fillText('CREATED BY @bbangshion · INDEPENDENT FAN EXHIBITION',m,h*.921,w-m*2)
  if (settings.credit) c.fillText(settings.credit,m,h*.941,w-m*2)
  if (settings.date && settings.number) {c.textAlign='right';c.fillText(settings.date,w-m,h*.048+25*size,w*.32);c.textAlign='left'}
  if (data.pictures.length) {
    const foot=h*(settings.credit ? .956 : .946)
    c.font=`${11.25*size}px system-ui,sans-serif`
    data.pictures.forEach(({entry,id},i)=>{
      const name=decodeURIComponent(entry.source.split('/').at(-1)).replaceAll('_',' ')
      c.fillText(id.toUpperCase()+' · '+entry.author+' · CC BY 3.0 · Wikimedia Commons '+name,m,foot+14*i*size,w-m*2)
    })
    c.fillText('creativecommons.org/licenses/by/3.0/ · image resized',m,foot+14*data.pictures.length*size,w-m*2)
  }
}
