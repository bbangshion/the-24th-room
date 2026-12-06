import { rooms } from '../registry.js'

export const points=[
  [104,406],[138,343],[176,298],[201,341],[238,242],[289,210],
  [303,271],[339,180],[383,136],[422,207],[469,143],[510,105],
  [524,174],[565,135],[594,212],[634,171],[664,251],[716,217],
  [755,285],[727,334],[799,374],[845,338],[877,428],[810,491],
]
export const paths=[
  [0,1,2,4,5,7,8,10,11,13,15,17,18,20,22,23],
  [2,3,6,9,12,14,16,19,20],
  [4,6,7,9,10,12,13,14,15,16,17,19,21,22],
  [3,1],[16,18],[20,23],
]

export function coordinates(index) {
  const [x,y]=points[index]
  return [x,y+25]
}

export function starLinks(visited) {
  return paths.flatMap(path=>path.slice(1).map((index,i)=>({
    a:coordinates(path[i]),b:coordinates(index),lit:Boolean(visited[rooms[path[i]].id]&&visited[rooms[index].id]),
  })))
}

export function paintSky(ctx,width,height,visited) {
  const scale=Math.min(width/980,height/575)
  ctx.save()
  ctx.translate((width-980*scale)/2,(height-575*scale)/2)
  ctx.scale(scale,scale)
  ctx.strokeStyle='#f1e9d9'
  for (const {a,b,lit} of starLinks(visited)) {
    ctx.globalAlpha=lit?.64:.19
    ctx.lineWidth=lit?2:1
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
  }
  for (const [i,room] of rooms.entries()) {
    const [x,y]=coordinates(i)
    ctx.globalAlpha=visited[room.id]?1:.45
    ctx.fillStyle=room.accent
    ctx.beginPath();ctx.arc(x,y,visited[room.id]?7:4.4,0,Math.PI*2);ctx.fill()
  }
  ctx.restore()
}
