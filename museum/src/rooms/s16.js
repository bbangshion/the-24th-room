import { W,H,rect,oval,plane,wash } from './draw.js'

export const placement = { tone:'#c2beae', grain:.23, pace:460, input:'lift', direction:'vertical' }

export function paint(c,{value:v,x,scroll:s}) {
  rect(c,wash(c,0,0,0,H,['#b1b3ac','#e5dfc9','#a49e8e']),0,0,W,H)
  plane(c,'#c8c0aa',[0,487],[W,432],[W,H],[0,H])
  const swatches=['#eee5cb','#b4b7a8','#ded6bd','#b9a486']
  swatches.forEach((tint,i)=>{
    const xx=72+i*113+x*33,yy=519-i*76-v*(78+i*18)-s*59
    oval(c,'#635d4b38',xx+102,566+i*12,79+v*41,10+v*12,-.09)
    plane(c,wash(c,xx,yy,xx+205,yy+94,[tint,'#a7a290']),[xx,yy],[xx+203,yy-46],[xx+216,yy+22],[xx+37,yy+69])
  })
}
