import { W,H,rect,trace,wash,line } from './draw.js'

export const placement = { tone:'#1d3230', grain:.26, pace:150, input:'diagonal', direction:'horizontal' }

export function paint(c,{value:v,x,y,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#172a29','#2c4740','#121c1f']),0,0,W,H)
  const wave=37+v*94
  for(let i=0;i<30;i++) {
    const baseline=50+i*20
    trace(c,i%6===0?'#b3bba3a9':'#7b9e886a',i%6===0?2.1:1.05,0,1000,8,t=>{
      const envelope = Math.exp(-Math.pow((t-550-x*120)/313,2))
      return baseline + Math.sin(t/wave + i*.155 + s*1.5)*envelope*(31+y*34)
    })
  }
  line(c,'#b2c1a4',1,[683,69],[950,69])
}
