import { W,H,rect,line,wash,plane } from './draw.js'

export const placement = { tone:'#12263c', grain:.37, pace:420, input:'y', direction:'light' }

export function paint(c,{value:v,x,scroll:s}) {
  const night=Math.round(74-v*43), horizon=502+s*34
  rect(c,wash(c,0,0,0,H,[`rgb(16,25,${night})`,'#253e60','#839cac','#243447']),0,0,W,H)
  const positions=[65,254,442]
  positions.forEach((start,i)=>{
    const left=start+x*(25+i*14)
    const right=left+266
    plane(c,wash(c,left,0,right,H,['#9aafd045','#11254599','#244e69a8']),[left,80+i*37],[right,32+i*55],[right+36,horizon-26*i],[left+22,horizon+52-i*36])
    line(c,i===2?'#d8e4ecbd':'#9ab0c4a3',i===2?3:1.5,[left,80+i*37],[right,32+i*55],[right+36,horizon-26*i])
  })
  line(c,'#9aadc0bc',1,[0,horizon+36],[W,horizon-17])
}
