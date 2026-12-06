import { W,H,rect,wash,line } from './draw.js'

export const placement = { tone:'#292921', grain:.38, pace:92, input:'steps', direction:'none' }

export function paint(c,{value:v,scroll:s}) {
  const offset=Math.round(v*11)*39
  rect(c,'#24241f',0,0,W,H)
  rect(c,wash(c,0,90,0,590,['#1c1c16','#615c45','#292922']),0,84,W,512)
  for (let i=-1;i<15;i++) {
    const x=i*86+(offset%86)
    rect(c,'#b3a579',x,112,43,19)
    rect(c,'#b3a579',x+17,549,43,19)
  }
  for(let i=-1;i<5;i++) {
    const x=218+i*340-(offset%340)
    rect(c,'#a69b77',x,155,299,370)
    rect(c,wash(c,x,155,x+280,510,['#27271e','#555643','#24241f']),x+9,164,281,352)
    line(c,'#c1b58b66',1,[x+22,221+s*38],[x+276,221+s*38])
  }
}
