import { W,H,rect,oval,plane,wash,ring } from './draw.js'

export const placement = { tone:'#ba977d', grain:.32, pace:318, input:'radius', direction:'vertical' }

export function paint(c,{value:v,y,scroll:s,mobile}) {
  const rx=130+116*v, ry=(mobile?105:190)+70*v
  rect(c,wash(c,0,0,W,H,['#dec7ac','#b38a6e']),0,0,W,H)
  plane(c,'#815d4b',[0,680],[0,412],[498,87],[881,680])
  plane(c,'#e4c7ab',[110,0],[632,0],[412,385],[0,543],[0,114])
  oval(c,'#80574272',640,424,rx+36,ry+20,-0.31)
  oval(c,wash(c,390,120,800,570,['#eddbbc','#bd9878','#a87557']),655,361-s*25,rx,ry,-0.22)
  ring(c,'#f1ddbb',2,655,361-s*25,rx-7,ry-6,-0.22)
  oval(c,'#a67055',858,235+y*71,51+v*30,72,-.24)
}
