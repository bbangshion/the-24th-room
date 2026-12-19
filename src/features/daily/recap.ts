import { loadPrintFonts, printText } from '../studio/canvasMedia'
export type Recap={day:string;level:string;headline:string;hits:boolean[];labels:string[];fonts:string[];serif:string;light:boolean;palette:string[]}
export async function drawRecap(d:Recap){
  if(d.hits.length!==5||d.labels.length!==5||d.palette.length!==24)throw Error('Invalid recap')
  if(typeof OffscreenCanvas==='undefined')throw Error('OffscreenCanvas unavailable')
  const page=new OffscreenCanvas(1080,1920)
  try{
    const ctx=page.getContext('2d',{alpha:false})
    if(!ctx)throw Error('Canvas unavailable')
    const signal=AbortSignal.timeout(3000)
    await Promise.all([loadPrintFonts(d.fonts,signal),fetch(d.serif,{signal}).then(r=>r.arrayBuffer()).then(async buf=>{
      const font=await new FontFace('DailySerif',buf).load()
      const fonts=(globalThis as typeof globalThis & {fonts?:FontFaceSet}).fonts
      fonts?.add(font)
    }).catch(()=>undefined)])
    const [paper,ink,sub,tint]=d.light?['#f7f4ee','#1c1818','#605552','#7e4029']:['#0d0d10','#f6f0e6','#bcb6ac','#e4bc97']
    const type=(s:string,x:number,y:number,w:number,size:number,color=ink)=>printText(ctx,s,x,y,w,size,color,560)
    const display=(s:string,x:number,y:number,size:number,color=ink)=>{
      ctx.fillStyle=color;ctx.font=size+'px DailySerif, Georgia, serif';ctx.fillText(s,x,y,928)
    }
    const rule=(y:number)=>{ctx.fillStyle=sub;ctx.fillRect(76,y,928,1)}
    ctx.fillStyle=paper;ctx.fillRect(0,0,1080,1920)
    type('THE 24TH PLATFORM',76,129,640,36)
    type('07    /    WAV LAB',764,129,240,26,sub)
    rule(164)
    display('Daily Challenge',70,347,174)
    type(d.headline,76,420,665,44)
    ctx.textAlign='right';type(d.day.replaceAll('-','.'),1004,420,310,36,sub);ctx.textAlign='left'
    d.palette.forEach((color,i)=>{
      const x=76+i*(928/24)
      ctx.fillStyle=color;ctx.fillRect(x,485,32,26+(i%6)*9)
    })
    const right=d.hits.filter(Boolean).length
    display(String(right*20).padStart(2,'0'),66,982,500)
    ctx.textAlign='right';display('/ 100',1000,982,118,tint);ctx.textAlign='left'
    type(d.level,76,1094,624,50,tint)
    ctx.textAlign='right';type(right+'   /   5',1004,1094,290,42);ctx.textAlign='left'
    d.labels.forEach((label,i)=>{
      const y=1156+i*104
      rule(y)
      type('0'+(i+1),76,y+66,95,32,sub)
      type(label,191,y+66,700,36)
      ctx.beginPath();ctx.arc(975,y+52,17,0,Math.PI*2);ctx.lineWidth=3;ctx.strokeStyle=d.hits[i]?tint:sub
      if(d.hits[i]){ctx.fillStyle=tint;ctx.fill()}else{ctx.moveTo(962,y+65);ctx.lineTo(988,y+39);ctx.stroke()}
    })
    rule(1676)
    type('CREATED BY @bbangshion',76,1786,800,30)
    type('bbangshion.github.io/the-24th-room/',76,1843,928,29,sub)
    return await page.convertToBlob({type:'image/png'})
  }finally{page.width=0;page.height=0}
}
