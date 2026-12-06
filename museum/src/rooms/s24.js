import { W,H,rect,line,plane,wash } from './draw.js'

export const placement = { tone:'#323a3c', grain:.31, pace:235, input:'x', direction:'horizontal' }

export function paint(c,{value:v,y,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#2d3336','#404c4d','#141c20']),0,0,W,H)
  const shade=25+v*120
  for(let i=0;i<12;i++) {
    const xx=7+i*92,yy=52+i*8-y*16+s*19
    const luminous=Math.round(136+i*4+v*45)
    const steel=`rgb(${luminous-13},${luminous-5},${luminous})`
    plane(c,wash(c,xx-18,yy,xx+shade,yy+160,['#252c2f',steel,'#626b6d','#1d2426']),[xx,yy],[xx+shade,yy-40],[xx+shade-27,yy+465],[xx-34,yy+524])
    line(c,'#cfdbd5b5',1,[xx+shade,yy-40],[xx+shade-27,yy+465])
  }
}
