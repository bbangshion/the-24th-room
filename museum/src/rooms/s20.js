import { W,H,rect,wash,line } from './draw.js'

export const placement = { tone:'#b59b78', grain:.44, pace:470, input:'radius', direction:'light' }

export function paint(c,{value:v,x,y,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#463e31','#988464','#b99d76']),0,0,W,H)
  for(let i=0;i<5;i++) {
    const xx=211+i*(109+v*25), arch=26+i*43+y*23+s*28
    c.beginPath()
    c.moveTo(xx,0)
    c.bezierCurveTo(xx+111,96,xx-66,483,xx-19,H)
    c.lineTo(xx+192,H)
    c.bezierCurveTo(xx+119,505,xx+250,arch,xx+157,0)
    c.closePath()
    c.fillStyle=wash(c,xx-15,100,xx+145+v*81,589,['#ebd3ac9a','#f4e2c3e8','#b0896038','#251c1b52'])
    c.fill()
    line(c,'#edd9b95c',1,[xx+40+x*19,0],[xx+84,334],[xx+32,H])
  }
}
