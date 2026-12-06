export const W = 1000
export const H = 680
export const TAU = Math.PI * 2

export function wash(c, x0, y0, x1, y1, colors) {
  const g = c.createLinearGradient(x0, y0, x1, y1)
  colors.forEach((color, index) => g.addColorStop(index / (colors.length - 1), color))
  return g
}

export function glow(c, x, y, radius, colors) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius)
  colors.forEach((color, index) => g.addColorStop(index / (colors.length - 1), color))
  return g
}

export function plane(c, fill, ...coordinates) {
  c.beginPath()
  c.moveTo(...coordinates[0])
  for (const point of coordinates.slice(1)) c.lineTo(...point)
  c.closePath()
  c.fillStyle = fill
  c.fill()
}

export function line(c, color, weight, ...points) {
  c.beginPath()
  c.moveTo(...points[0])
  for (const point of points.slice(1)) c.lineTo(...point)
  c.strokeStyle = color
  c.lineWidth = weight
  c.stroke()
}

export function rect(c, fill, x, y, width, height) {
  c.fillStyle = fill
  c.fillRect(x, y, width, height)
}

export function oval(c, fill, x, y, rx, ry, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, TAU)
  c.fillStyle = fill
  c.fill()
}

export function ring(c, color, weight, x, y, rx, ry, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, TAU)
  c.strokeStyle = color
  c.lineWidth = weight
  c.stroke()
}

export function trace(c, color, weight, from, to, step, sample) {
  c.beginPath()
  c.moveTo(from, sample(from))
  for (let x = from + step; x <= to; x += step) c.lineTo(x, sample(x))
  c.strokeStyle = color
  c.lineWidth = weight
  c.stroke()
}
