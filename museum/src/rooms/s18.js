import { W,H,rect,plane,line,wash } from './draw.js'

export const placement = { tone:'#22292d', grain:.22, pace:132, input:'y', direction:'light' }

export function paint(c,{value:v,x,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#222a2e','#3d4141','#253035']),0,0,W,H)
  const front=475+x*65,top=101+s*55,beam=190+v*211
  plane(c,'#cdd0bf30',[front,top],[front+220,top+401],[front-88,top+473])
  plane(c,'#8baeb34e',[front,top],[front+220,top+401],[front+34,top+363],[front-88,top+473])
  line(c,'#d0ddd2',1.8,[front-88,top+473],[front,top],[front+220,top+401],[front-88,top+473])
  plane(c,'#eeebd5b3',[0,beam-6],[front+43,top+267],[front+45,top+280],[0,beam+7])
  const colors=['#d88b7c8f','#d4ad7599','#d5cc83b0','#98b89898','#80a8be96','#aa92b388']
  colors.forEach((color,i)=>{
    const base=236+(i-1)*(22+v*34)+x*34
    plane(c,color,[front+35,top+270+i*3],[W,base],[W,base+14+v*13],[front+44,top+274+i*3])
  })
}
