export function saveFile(download: string, contents: Blob) {
  const url = URL.createObjectURL(contents)
  const anchor = Object.assign(document.createElement('a'), { href: url, download })
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000)
}

export function savePrint(filename: string, heading: string, label: string, lines: readonly [string,string][], footer: string) {
  const width = 1080, height = 1280
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.resolve(false)
  const left = 82
  const ink = '#F5F2EB'
  const clay = '#D9B99A'
  const write = (value: string, x: number, y: number, font: string, colour: string, maxWidth = 915) => {
    ctx.font = font; ctx.fillStyle = colour; ctx.fillText(value, x, y, maxWidth)
  }
  ctx.fillStyle = '#191719'; ctx.fillRect(0,0,width,height)
  ctx.strokeStyle = '#716254'; ctx.lineWidth = 2; ctx.strokeRect(34,34,1012,1212)
  write(label,left,122,'500 28px sans-serif',clay)
  write(heading,left,275,'400 101px Georgia, serif',ink)
  lines.slice(0,6).forEach(([name,value],index)=>{
    const y=410+index*125
    ctx.beginPath();ctx.moveTo(left,y-45);ctx.lineTo(998,y-45);ctx.stroke()
    write(name,left,y,'500 24px sans-serif',clay)
    write(value,left,y+48,'400 36px sans-serif',ink)
  })
  write(footer,left,1195,'500 23px sans-serif',clay)
  return new Promise<boolean>(resolve => canvas.toBlob(blob => {
    if (blob) saveFile(filename,blob)
    resolve(!!blob)
  },'image/png'))
}
