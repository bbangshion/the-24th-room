import { W,H,wash,plane,rect,line } from './draw.js'

export const placement = { tone:'#31181b', grain:.28, pace:118, input:'diagonal', direction:'horizontal' }

export function paint(c,{value:v,scroll:s}) {
  rect(c,'#331b1d',0,0,W,H)
  const colors=['#57292a','#73373a','#923d3a','#b85d4f','#d08065']
  colors.forEach((color,i)=>{
    const x=94+i*(71+v*47), y=155-i*18-s*35, lean=20+i*15
    plane(c,wash(c,x,y,x+225,y+480,[color, i<4?'#411e20':'#7f3a36']),[x,y],[x+264,y-34],[x+264-lean,y+489],[x-lean,y+515])
    line(c,i%2?'#b46e62':'#814947',1.5,[x,y],[x+264,y-34],[x+264-lean,y+489])
  })
  line(c,'#ca8a73',1,[46,610],[866,610])
}
