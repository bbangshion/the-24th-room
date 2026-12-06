import { W,H,rect,plane,line,wash } from './draw.js'

export const placement = { tone:'#514f44', grain:.43, pace:420, input:'diagonal', direction:'vertical' }

export function paint(c,{value:v,x,y,scroll:s}) {
  rect(c,wash(c,0,0,W,H,['#6a6858','#92876a','#494b44']),0,0,W,H)
  const left=174+(v-.5)*149, top=113+y*43, right=left+445
  plane(c,'#363d35',[0,H],[left,top+382],[right+34,top+344],[W,H])
  plane(c,'#424b44',[left,top],[right,top-19],[right,top+345],[left,top+382])
  plane(c,wash(c,left,top,right,top+330,['#b5aa90','#e7dcca','#6e7668']),[left+47,top+44],[right-57,top+8],[right-11,top+312],[left+42,top+345])
  const spine=left+117+x*200
  plane(c,'#889584',[left+48,top+204],[spine,top+111],[right-11,top+311],[left+42,top+346])
  plane(c,'#c7b798',[spine,top+111],[right-56,top+8],[right-11,top+311])
  line(c,'#eee1c696',1.3,[left+44,top+251+s*35],[right-17,top+244-s*24])
  line(c,'#b9ae92',2,[left+5,top+385],[right+50,top+349],[W,H])
}
