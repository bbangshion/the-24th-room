import { W,H,rect,line,plane,wash } from './draw.js'

export const placement = { tone:'#32413d', grain:.28, pace:184, input:'steps', direction:'horizontal' }

export function paint(c,{value:v,y,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#2a3432','#46574d','#283431']),0,0,W,H)
  const spacing=15+Math.round(v*12)*7
  for(let i=8;i>=0;i--) {
    const x=330+i*spacing, y0=62+i*(39+y*7)+s*8, w=451-i*39, h=521-i*49
    plane(c,i%2?'#7b928263':'#abb6a18d',[x,y0],[x+w,y0+24],[x+w,y0+h],[x+9,y0+h+25],[x+22,y0+h+12],[x+w-12,y0+h-11],[x+w-12,y0+35],[x+16,y0+16])
    line(c,'#c1c8b0',1.3,[x,y0],[x+w,y0+24],[x+w,y0+h])
  }
}
