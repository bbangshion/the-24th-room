import { W,H,rect,glow,trace,wash } from './draw.js'

export const placement = { tone:'#271619', grain:.55, pace:360, input:'x', direction:'light' }

export function paint(c,{value:v,y,scroll:s}) {
  rect(c,'#211517',0,0,W,H)
  const speed=17+v*5
  for(let i=0;i<48;i++) {
    const x=-35+i*24
    const curve=(t)=>x+Math.sin(t/127+i*.09+s*.6)*speed + Math.sin(t/330)*39
    c.beginPath()
    c.moveTo(curve(0),0)
    for(let t=20;t<=H;t+=20) c.lineTo(curve(t),t)
    for(let t=H;t>=0;t-=20) c.lineTo(curve(t)+24,t)
    c.closePath()
    const tint=Math.max(0,1-Math.abs((i/47)-v)*2.6)
    c.fillStyle=wash(c,x,0,x+30,0,[`rgb(${43+Math.round(tint*79)},${20+Math.round(tint*38)},${29+Math.round(tint*34)})`,'#211317'])
    c.fill()
  }
  rect(c,glow(c,170+v*600,230+y*160,450,['#d28a6543','#9e53501e','#00000000']),0,0,W,H)
  trace(c,'#29171a',2,0,W,10,x=>580+Math.sin(x/155)*19)
}
