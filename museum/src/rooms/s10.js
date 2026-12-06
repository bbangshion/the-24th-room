import { W,H,rect,plane,line,wash } from './draw.js'

export const placement = { tone:'#c3a879', grain:.29, pace:129, input:'diagonal', direction:'horizontal' }

export function paint(c,{value:v,y,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#c5aa78','#e1cb9e','#a1855d']),0,0,W,H)
  rect(c,'#e8d5ab',54,56,892,567)
  const shift=(v-.50)*203
  const rise=(y-.50)*75-s*16
  c.save()
  c.globalCompositeOperation='multiply'
  plane(c,'#d4664c',[157+shift,114],[619+shift,123],[639+shift,480],[155+shift,509])
  plane(c,'#d3ac54',[241,207+rise],[825,147+rise],[781,549+rise],[249,561+rise])
  plane(c,'#5c8a7f',[334-shift,76],[868-shift,219],[841-shift,533],[312-shift,410])
  c.restore()
  line(c,'#372e24',2,[69,87],[116,87])
  line(c,'#372e24',2,[91,65],[91,107])
  line(c,'#372e24',2,[892,589],[937,589])
}
