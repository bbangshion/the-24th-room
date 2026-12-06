import { W,H,rect,plane,wash,line,glow } from './draw.js'

export const placement = { tone:'#986676', grain:.46, pace:270, input:'x', direction:'light' }

export function paint(c,{value:v,x,y,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#66434f','#ba8097','#75525f']),0,0,W,H)
  const labels=['#ad748d','#dfa9ba','#f0ccca']
  labels.forEach((tint,i)=>{
    const xx=95+i*(85+v*47), yy=78+i*45-s*26
    plane(c,wash(c,xx,yy,xx+381,yy+490,[tint,'#9c627a']),[xx,yy],[xx+404,yy+17],[xx+360,yy+437],[xx+22,yy+454])
    const exposure=glow(c,xx+91+x*130,yy+125+y*119,120+v*214,['#f7dfce','#efb6c579','#ffffff00'])
    plane(c,exposure,[xx,yy],[xx+404,yy+17],[xx+360,yy+437],[xx+22,yy+454])
    line(c,'#f3d6cc9c',1.45,[xx,yy],[xx+404,yy+17],[xx+360,yy+437])
  })
  line(c,'#edd1cb80',1,[69,602],[896,600])
}
