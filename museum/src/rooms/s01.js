import { W,H,wash,plane,rect,line } from './draw.js'

export const placement = { tone:'#1d1c19', grain:.42, pace:210, input:'x', direction:'light' }

export function paint(c,{value:v,y,scroll:s}) {
  const x = 215 + v*225
  const top = 82 - y*24
  const floor = 519 + s*23
  rect(c,wash(c,0,0,W,H,['#111210','#28261e','#151411']),0,0,W,H)
  plane(c,'#34302a',[0,24],[x-55,125],[x-55,floor],[0,608])
  plane(c,wash(c,0,490,W,650,['#2b281f','#191613','#4b3826']),[0,608],[x-55,floor],[W,floor-38],[W,H],[0,H])
  plane(c,'#5c4a35',[x-55,125],[x,top],[x,floor-38],[x-55,floor])
  plane(c,wash(c,x-28,0,x+48,H,['#f7dfb2','#d4aa72','#8d613d']),[x,top],[x+8+v*55,top-17],[x+8+v*55,floor-43],[x,floor-38])
  plane(c,wash(c,x,floor,x+405,H,['#c8a271','#5a4330','#241d17']),[x,floor-38],[x+8+v*55,floor-43],[W,H-12],[x+345+v*74,H])
  line(c,'#9d7755',1.6,[x,top],[x,floor-38],[x+345+v*74,H])
}
