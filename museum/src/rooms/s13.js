import { W,H,TAU,rect,wash,ring,oval,line } from './draw.js'

export const placement = { tone:'#36342c', grain:.22, pace:240, input:'angle', direction:'none' }

export function paint(c,{value:v,x,y,scroll:s,mobile}) {
  rect(c,wash(c,0,0,W,H,['#252921','#3d3d31','#202721']),0,0,W,H)
  const cx=mobile?663:641,cy=340-s*22
  const angle=v*TAU
  for(let i=0;i<6;i++) {
    const radius=74+i*(35+x*6)
    ring(c,i===3?'#ddc092':'#9d9874',i===3?2:1,cx+i*4,cy-i*4,radius,mobile?radius*.68:radius*.88,-.32)
  }
  const rx=220,ry=mobile?140:186
  const px=cx+13+Math.cos(angle)*rx,py=cy-13+Math.sin(angle)*ry
  line(c,'#918363',1,[cx,cy],[px,py])
  oval(c,'#e0bf89',px,py,11,y*7+6)
  line(c,'#a59e7f',1,[cx-18,cy],[cx+18,cy])
  line(c,'#a59e7f',1,[cx,cy-18],[cx,cy+18])
}
