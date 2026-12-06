import { W,H,oval,rect,wash,line } from './draw.js'

export const placement = { tone:'#343c3b', grain:.44, pace:270, input:'x', direction:'light' }

export function paint(c,{value:v,scroll:s,mobile}) {
  rect(c,wash(c,0,0,W,H,['#2f3938','#4b5148','#2b322f']),0,0,W,H)
  const cx=mobile?323:374,cy=299-s*25,rx=mobile?270:207,ry=mobile?158:209
  oval(c,'#1a222392',cx+30,cy+31,rx+4,ry+5)
  oval(c,wash(c,100,135,586,500,['#c6bb9b','#ece1be','#8f856b']),cx,cy,rx,ry)
  oval(c,wash(c,270,120,730,485,['#47504b','#2d3938']),cx+42+v*229,cy-14,rx*.98,ry*.98)
  for(let i=0;i<7;i++) {
    line(c,'#efdfb022',1,[102,530+i*11],[540,530+i*11])
  }
}
