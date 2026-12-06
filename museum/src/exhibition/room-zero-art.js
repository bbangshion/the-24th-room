export function galleryBands(rooms) {
  return rooms.map((room,i) => {
    const right = i >= 12
    const step = i % 12
    const distance = (12-step)/12
    const x = 500 + (right?1:-1) * (58+distance**1.32*391)
    const top = 268 - distance*201
    const bottom = 366 + distance*180
    const width = 3 + distance*15
    const lean = (right?1:-1)*distance*28
    return {room,points:[[x,top],[x+width,top+3],[x+width+lean,bottom],[x+lean,bottom+9]],opacity:.44+distance*.56}
  })
}

export function paintGallery(ctx,rooms) {
  ctx.fillStyle = '#201f1d'
  ctx.fillRect(0,0,1000,640)
  for (const {room,points,opacity} of galleryBands(rooms)) {
    ctx.save()
    ctx.globalAlpha = opacity
    ctx.fillStyle = room.accent
    ctx.beginPath()
    points.forEach(([x,y],index)=>index ? ctx.lineTo(x,y) : ctx.moveTo(x,y))
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
}
