import { W,H,rect,glow,wash,ring } from './draw.js'

export const placement = { tone:'#402725', grain:.38, pace:300, input:'radius', direction:'light' }

export function paint(c,{value:v,y,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#261d1d','#523137','#321c21']),0,0,W,H)
  const cx=370,cy=402-s*53
  for(let i=0;i<9;i++) {
    c.save()
    c.translate(cx,cy)
    c.rotate((i-4)*(.162+v*.29)-.22+y*.15)
    const length=180+i*17+v*57
    c.beginPath()
    c.moveTo(0,155)
    c.bezierCurveTo(-133,-12,-126,-length*.66,0,-length)
    c.bezierCurveTo(146,-length*.76,118,22,0,155)
    c.fillStyle=wash(c,-141,-95,129,100,['#744b4b','#d3978d','#603338'])
    c.globalAlpha=.38+i*.043
    c.fill()
    c.strokeStyle='#e1a99988'
    c.lineWidth=1.6
    c.stroke()
    c.restore()
  }
  rect(c,glow(c,307,298+y*42,470,['#edaf7638','#301d2933','#00000000']),0,0,W,H)
  ring(c,'#dcad8a77',1.5,cx,cy,17,16)
}
