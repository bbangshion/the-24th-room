import { W,H,rect,line } from './draw.js'

export const placement = { tone:'#c8c2af', grain:.35, pace:164, input:'y', direction:'vertical' }

export function paint(c,{value:v,x,scroll:s,mobile}) {
  rect(c,'#c8c1aa',0,0,W,H)
  rect(c,'#d8d1bd',41,35,915,610)
  const leading=60+v*107
  c.fillStyle='#37382e'
  c.textBaseline='middle'
  c.font=`${mobile?211:170}px "Room Serif", Georgia, serif`
  c.fillText('Between',85+x*22,180-s*25)
  c.font=`italic ${mobile?200:164}px "Room Serif", Georgia, serif`
  c.fillText('lines',113,254+leading)
  for(let i=0;i<4;i++) line(c,'#565648',i===1?2:1,[86,258+i*leading/1.6],[900,258+i*leading/1.6])
  line(c,'#77705f',1,[58,48],[58,633])
}
