import {
  b2Stair,
  deck,
  door,
  endAngle,
  gateHalf,
  gates,
  lane,
  lip,
  PI,
  point,
  stairHalf,
  stairHeight,
  stairs,
  tableBay,
  topRadius,
} from './arenaPath'
import { curve, damp, limit, walkSpeed } from './motion'

export type StartPoint = 'floor' | 'balcony' | 'b2' | number
export type WalkStart = { from: StartPoint; resume?: { x: number; z: number; yaw: number; pitch: number } }
export type Walker = {
  x: number
  z: number
  y: number
  yaw: number
  pitch: number
  floor: boolean
  speedX: number
  speedZ: number
  length: number
}
export function spawn(start: WalkStart): Walker {
  const { from, resume } = start
  const g = gates.find((g) => g.id === from)?.a ?? gates[0].a
  const floor = from === 'floor'
  const a = from === 'b2' ? b2Stair : from === 'balcony' ? -0.84 : g
  const r = floor ? 16.53 : from === 'b2' ? lane : from === 'balcony' ? 21.47 : 24.475
  const p = point(floor ? 0 : a, r, floor ? 0 : deck)
  return {
    ...p,
    yaw: floor ? 0 : from === 'b2' ? a + PI : from === 'balcony' ? a - 1.15 : a,
    pitch: floor ? 0.11 : from === 'b2' ? 0.27 : -0.18,
    floor,
    speedX: 0,
    speedZ: 0,
    length: 0,
    ...resume,
  }
}
// Grid occupancy is shared with the chair builder. Inspect at most nine cells.
export function floorSeat(k: number, j: number) {
  const x = k * 0.608,
    z = -10.55 + j * 0.94
  return (
    j >= 0 &&
    j < 27 &&
    Math.abs(k) <= 21 &&
    Math.abs(x) >= 0.75 &&
    Math.abs(k) !== 11 &&
    Math.hypot(x, z) <= 15.72 &&
    !(z < 3.81 && Math.abs(x) < (z < -7.5 ? 3.48 : 5.61)) &&
    Math.abs(z - 6.4) >= 0.45
  )
}
export function clearFloor(x: number, z: number) {
  const u = Math.abs(x)
  if (z < -11.06 || Math.hypot(x, z) > 17.52 || u > (z < 2 ? 13.84 : 15.35)) return false
  if ((z < 3.48 && z > -7.09 && u < 5.46) || (z <= -7.09 && u < 3.38)) return false
  const col = Math.round(u / 0.608),
    row = Math.round((z + 10.55) / 0.94)
  for (let k = col - 1; k <= col + 1; k++)
    for (let j = row - 1; j <= row + 1; j++)
      if (floorSeat(k, j) && (u - k * 0.608) ** 2 + (z + 10.55 - j * 0.94) ** 2 < 0.526 ** 2) return false
  return true
}
function advance(w: Walker, dx: number, dz: number) {
  if (w.floor) {
    if (clearFloor(w.x + dx, w.z)) w.x += dx
    if (clearFloor(w.x, w.z + dz)) w.z += dz
    return
  }
  const old = Math.atan2(w.x, w.z),
    previous = Math.hypot(w.x, w.z)
  let a = limit(Math.atan2(w.x + dx, w.z + dz), -endAngle + 0.018, endAngle - 0.018)
  let r = Math.hypot(w.x + dx, w.z + dz)
  // Constrain the capsule to the planar ring, six recessed openings, or
  // the twelve radial stair aisles. Never connect a folded stand to the floor.
  const margin = 0.26
  const stair = stairs.find((v) => Math.abs(old - v) < stairHalf - margin / previous + 0.00001)
  const gate = gates.find((v) => Math.abs(old - v.a) < gateHalf - margin / previous + 0.00001)
  const nearWall = lip - margin
  if (r > nearWall) {
    if (stair !== undefined) {
      r = Math.min(topRadius - 0.215, r)
      const space = stairHalf - margin / r
      a = limit(a, stair - space, stair + space)
      w.y = stairHeight(r)
    } else if (gate) {
      r = Math.min(door - 0.41, r)
      const space = gateHalf - margin / r
      a = limit(a, gate.a - space, gate.a + space)
      w.y = deck
    } else r = nearWall
  }
  if (r <= nearWall) w.y = deck
  const edge = (angle: number) =>
    tableBay(angle - 0.025) || tableBay(angle) || tableBay(angle + 0.025) ? 21.18 : 19.19
  if (previous < edge(a) - 0.001) a = old
  r = Math.max(edge(a), r)
  w.x = r * Math.sin(a)
  w.z = r * Math.cos(a)
}
export function walkFrame(w: Walker, dt: number, right: number, forward: number, run: boolean) {
  const mag = Math.hypot(right, forward)
  const scale = mag > 0 ? curve(Math.min(1, mag)) / mag : 0
  const speed = (run ? 2.52 : walkSpeed) * (w.y > deck ? 0.74 : 1) * scale
  const blend = damp(dt, mag ? 11 : 16)
  const c = Math.cos(w.yaw),
    s = Math.sin(w.yaw)
  w.speedX += ((right * c - forward * s) * speed - w.speedX) * blend
  w.speedZ += ((-right * s - forward * c) * speed - w.speedZ) * blend
  const x = w.x,
    z = w.z
  const pieces = Math.max(1, Math.ceil(dt / 0.018))
  for (let k = 0; k < pieces; k++) advance(w, (w.speedX * dt) / pieces, (w.speedZ * dt) / pieces)
  w.length += Math.hypot(w.x - x, w.z - z)
}
export function area(w: Walker) {
  const a = Math.atan2(w.x, w.z),
    r = Math.hypot(w.x, w.z)
  if (w.floor) return w.z < 3.81 ? '1층 · 무대 옆길' : w.z < 7.1 ? '1층 · 중앙 통로' : '1층 · 플로어'
  if (Math.abs(a - b2Stair) < stairHalf + 0.001 && r > topRadius - 0.98) return 'B2 · 171번 옆'
  if (r > lip - 0.28) {
    const g = gates.find((g) => Math.abs(a - g.a) < gateHalf)
    if (g) return 'GATE ' + g.id + ' · 출입구'
    const s = stairs.find((v) => Math.abs(a - v) < stairHalf + 0.001)
    if (s != null) return String.fromCharCode(65 + ((Math.round((-s * 8) / PI - 0.5) + 16) % 16)) + '2 · 계단'
  }
  return r < 20.92 ? '2층 · 유리 난간' : '2층 · 순환 통로'
}
