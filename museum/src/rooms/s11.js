import { W,H,rect,line,wash,plane } from './draw.js'

export const placement = { tone:'#516064', grain:.26, pace:175, input:'x', direction:'horizontal' }

export function paint(c,{value:v,y,scroll:s}) {
  const mid=558+(v-.5)*244, top=39+y*31
  rect(c,wash(c,0,0,W,H,['#384549','#879390','#364347']),0,0,W,H)
  plane(c,wash(c,mid-180,0,mid+152,0,['#5a7278','#c4ccca','#879496','#364c53']),[mid-119,top+70],[mid+142,top],[mid+172,H-95],[mid-88,H-49])
  line(c,'#e6e5d1',1.5,[mid+142,top],[mid+172,H-95],[mid-88,H-49])
  for(let i=0;i<9;i++) {
    const yy=85+i*59+s*21
    line(c,'#bcc4bc5c',1.3,[0,yy+50],[mid-119,yy],[mid+144,yy+((v-.5)*100)],[W,yy-27+i*3])
  }
  line(c,'#e3e4d4',2,[mid-119,top+70],[mid-88,H-49])
}
