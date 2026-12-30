import type { Placement } from './furnishing'
import type { Point } from './motion'

// Metres in the desk's own axes. Keep the monitor, handset and light on the
// same moving furniture transform. The two book rails belong to the wall.
export const writing = {
  monitor: { x: 0.021, y: 1.164, z: 0.216, width: 0.674, height: 0.402, depth: 0.057 },
  lamp: { x: 0.572, z: 0.206 },
  dock: { x: -0.432, z: 0.318 },
  surface: 0.77,
} as const

export function shelfMount(monthly: boolean) {
  // 42 mm boards. The monthly side panels meet the underside of the weekly case.
  const base = 1.545
  return { z: -0.12, lower: base, upper: monthly ? base + 0.38 + 0.046 : 1.73 }
}

// One table transform for woodwork, objects, stacked issues and tap targets.
// The two flat books are 34 mm apart. The monthly copy rests on the top one.
export const coffeeTable = {
  frame: { x: -0.099, z: -0.523, ry: -0.092 },
  books: { x: -0.41, z: 0.066 },
  dock: { x: -0.408, z: -0.213 },
  cup: { x: -0.168, z: 0.141 },
  bowl: { x: 0.036, z: -0.083 },
  remote: { x: 0.139, z: 0.157 },
  weekly: { x: 0.397, z: -0.073, ry: 0.046 },
  gift: { x: 0.397, z: 0.205, ry: -0.092 },
  surface: 0.396,
} as const

// Try the front first. A moved desk may face a wall, so choose the closest
// usable viewing direction after projecting each candidate onto the walkable floor.
export function deskView(desk: Placement, aspect: number, resolve: (point: Point) => void) {
  const angle = desk.q * Math.PI / 2
  const nx = Math.sin(angle), nz = Math.cos(angle)
  const target = { x: desk.x - nx * 0.412, z: desk.z - nz * 0.412 }
  const distance = Math.min(2.69, Math.max(2.13, 1.365 / Math.max(aspect, 0.4)))
  let best = Infinity
  let view = { x: desk.x, z: desk.z, yaw: angle, pitch: -0.125 }
  for (const offset of [0, -0.32, 0.32, -0.68, 0.68, -1.07, 1.07, -1.46, 1.46]) {
    const p = { x: target.x + Math.sin(angle + offset) * distance, z: target.z + Math.cos(angle + offset) * distance }
    resolve(p)
    const dx = p.x - target.x, dz = p.z - target.z
    const length = Math.hypot(dx, dz)
    const error = Math.abs(length - distance) + (1 - (nx * dx + nz * dz) / Math.max(length, 0.001)) * 1.85
    if (error < best) {
      best = error
      view = { ...p, yaw: Math.atan2(dx, dz), pitch: -Math.atan2(0.265, Math.max(length, 0.5)) }
    }
    if (best < 0.001) break
  }
  return view
}
