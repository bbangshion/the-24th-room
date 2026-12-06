import { W,H,rect,oval,wash,plane,line } from './draw.js'

export const placement = { tone:'#644b49', grain:.32, pace:395, input:'lift', direction:'vertical' }

export function paint(c,{value:v,x,scroll:s,mobile}) {
  const horizon=439-s*43,cx=mobile?722:717,cy=481-v*347
  rect(c,wash(c,0,0,0,H,['#4a3f49','#926153','#cc845f','#4a4344']),0,0,W,H)
  oval(c,wash(c,0,cy-100,0,cy+110,['#f3c795','#cf724f']),cx,cy,mobile?174:143,mobile?98:140)
  plane(c,'#8a5a52',[0,horizon-13],[W,horizon+12],[W,H],[0,H])
  plane(c,'#644c49',[0,horizon+23],[W,horizon+51],[W,H],[0,H])
  plane(c,'#493e42',[0,horizon+92],[W,horizon+71],[W,H],[0,H])
  line(c,'#e1a27f',1.7,[167+x*230,horizon-9],[W,horizon+12])
  line(c,'#a66d52',2,[0,horizon+30],[W,horizon+40])
}
