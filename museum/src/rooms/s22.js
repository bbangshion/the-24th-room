import { W,H,rect,line,wash } from './draw.js'

export const placement = { tone:'#637d78', grain:.29, pace:440, input:'y', direction:'vertical' }

export function paint(c,{value:v,y,scroll:s}) {
  const yy=186+v*341+12*s
  rect(c,wash(c,0,0,0,yy,['#354f56','#75918c','#aab8a4']),0,0,W,yy)
  rect(c,wash(c,0,yy,0,H,['#495e5a','#213c40']),0,yy,W,H-yy)
  line(c,'#d9d5ad',2,[0,yy],[W,yy])
  for(let i=0;i<14;i++) {
    const shift=Math.pow(i/(14-1),1.85)*(H-yy)
    line(c,i%3?'#95a89f45':'#cdd3b078',1,[0,yy+shift],[W,yy+shift+i*y*.55])
  }
}
