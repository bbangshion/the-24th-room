import { W,H,rect,wash,line,plane } from './draw.js'

export const placement = { tone:'#777872', grain:.36, pace:82, input:'x', direction:'horizontal' }

export function paint(c,{value:v,y,mobile}) {
  const seam=100+v*800
  rect(c,'#1b1c1b',0,0,W,H)
  plane(c,wash(c,0,50,seam,580,['#edebdf','#a29f92']),[0,0],[seam-85,0],[seam+90,H],[0,H])
  plane(c,'#c0bcb0',[0,407],[seam+12,381],[seam+90,H],[0,H])
  line(c,'#f2eee2',2,[0,411],[seam+11,381])
  line(c,'#434541',2,[seam+11,381],[W,332+y*81])
  rect(c,'#d2d0be',mobile?54:71,55,66,5)
  rect(c,'#4a4c48',881,617,68,5)
}
