import { W,H,rect,line,wash,glow } from './draw.js'

export const placement = { tone:'#475446', grain:.5, pace:310, input:'angle', direction:'vertical' }

export function paint(c,{value:v,x,y,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#303f35','#7b8c68','#697c57','#273e31']),0,0,W,H)
  const warm=glow(c,140+v*440,160+y*340,480,['#efda9ab5','#d9c17345','#00000000'])
  rect(c,warm,0,0,W,H)
  for(let i=0;i<12;i++) {
    const side=i%2===0?1:-1
    const base=255+i*12, yy=44+i*43-s*11
    c.save()
    c.translate(base,yy)
    c.rotate((v-.50)*1.3+i*.13+side*.49)
    c.beginPath()
    c.moveTo(0,0)
    c.quadraticCurveTo(side*101,-76,side*(202+i*6),-61)
    c.quadraticCurveTo(side*91,54,0,0)
    c.fillStyle=i%3?'#1b38284a':'#c1bb7b51'
    c.fill()
    line(c,i%3?'#b1bd8283':'#d0c58aaa',1.25,[0,0],[side*(177+i*6),-55])
    c.restore()
  }
  line(c,'#2c402b9c',3,[142+x*22,0],[275,379],[414,H])
}
