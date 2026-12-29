import {
  b2Stair,
  deck,
  door,
  endAngle,
  gateHalf,
  gallery,
  galleryHeight,
  rearGates,
  rearCheek,
  gates,
  lane,
  lip,
  PI,
  point,
  stairHalf,
  stairHeight,
  stepGoing,
  stairs,
  tableBay,
  topRadius,
} from './arenaPath'
import { curve, damp, limit, walkSpeed } from './motion'

export type StartPoint = 'thrust' | 'floor' | 'gallery' | 'centre' | 'balcony' | 'b2' | number
export type WalkStart = { from: StartPoint; resume?: { x: number; z: number; yaw: number; pitch: number } }
export type Walker = {
  x: number
  z: number
  y: number
  yaw: number
  pitch: number
  floor: boolean
  thrust: boolean
  speedX: number
  speedZ: number
  length: number
}
export function spawn(start: WalkStart): Walker {
  const { from, resume } = start
  const floor = from === 'floor'
  const thrust = from === 'thrust'
  function pose() {
    switch (from) {
      // The overview starts on the existing square extension, 1.61 m
      // above the finished deck, looking out over all three rear levels.
      case 'thrust':
        return { x: 0, y: 1.12, z: -1.56, yaw: PI, pitch: 0.12 }
      case 'floor':
        return { x: 0, y: 0, z: 16.53, yaw: 0, pitch: 0.11 }
      case 'gallery':
        return { x: 0, y: gallery.height, z: gallery.passage, yaw: -0.13, pitch: 0.02 }
      case 'centre':
        return { ...point(0, lane, deck), yaw: PI, pitch: 0.27 }
      case 'b2':
        return { ...point(b2Stair, lane, deck), yaw: b2Stair + PI, pitch: 0.27 }
      case 'balcony':
        return { ...point(-0.84, 21.47, deck), yaw: -0.84 - 1.15, pitch: -0.18 }
      default: {
        const a = gates.find((g) => g.id === from)?.a ?? gates[0].a
        return { ...point(a, 24.475, deck), yaw: a, pitch: -0.18 }
      }
    }
  }
  return { ...pose(), floor, thrust, speedX: 0, speedZ: 0, length: 0, ...resume }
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
  if (z > 0 && Math.abs(Math.atan2(u, z)) < gallery.end + 0.016 && Math.hypot(u, z) > gallery.front - 0.38)
    return false
  if (z < -11.06 || Math.hypot(x, z) > 17.52 || u > (z < 2 ? 13.84 : 15.35)) return false
  if ((z < 3.48 && z > -7.09 && u < 5.46) || (z <= -7.09 && u < 3.38)) return false
  const col = Math.round(u / 0.608),
    row = Math.round((z + 10.55) / 0.94)
  for (let k = col - 1; k <= col + 1; k++)
    for (let j = row - 1; j <= row + 1; j++)
      if (floorSeat(k, j) && (u - k * 0.608) ** 2 + (z + 10.55 - j * 0.94) ** 2 < 0.526 ** 2) return false
  return true
}
const margin = 0.26
// The gallery has a clear cross aisle behind the desk line. Cross the
// balustrades only via the two stair openings opposite G1 and G8.
function onGallery(w: Walker, old: number, previous: number, a: number, r: number) {
  const centre = old < 0 ? rearGates[0] : rearGates[1]
  const span = gallery.half - margin / Math.min(previous, r)
  const access = Math.abs(old - centre) <= span + 0.0001
  if (
    previous > gallery.far + 1e-5 ||
    previous < gallery.near - 1e-5 ||
    (access && (r > gallery.far || r < gallery.near))
  ) {
    a = limit(a, centre - span, centre + span)
    r = limit(r, gallery.front + 0.36, gallery.back + 0.14)
  } else {
    a = limit(a, -gallery.end + 0.026, gallery.end - 0.026)
    r = limit(r, gallery.near, gallery.far)
  }
  w.x = r * Math.sin(a)
  w.z = r * Math.cos(a)
  w.y = r >= gallery.back ? deck : galleryHeight(r)
}
function advance(w: Walker, dx: number, dz: number) {
  if (w.thrust) {
    // Keep the shoulder inside the deck edge and out of all four wedges.
    const clear = (x: number, z: number) => Math.abs(x) < 2.685 || Math.abs(z + 2) < 3.19
    const x = limit(w.x + dx, -3.96, 3.96),
      z = limit(w.z + dz, -5.96, 1.96)
    if (clear(x, w.z)) w.x = x
    if (clear(w.x, z)) w.z = z
    return
  }
  if (w.floor) {
    if (clearFloor(w.x + dx, w.z)) w.x += dx
    if (clearFloor(w.x, w.z + dz)) w.z += dz
    return
  }
  const old = Math.atan2(w.x, w.z),
    previous = Math.hypot(w.x, w.z)
  let a = limit(Math.atan2(w.x + dx, w.z + dz), -endAngle + 0.018, endAngle - 0.018)
  let r = Math.hypot(w.x + dx, w.z + dz)
  if (w.y < deck) return onGallery(w, old, previous, a, r)
  // Keep upper entrances recessed and separate from the seating stairs.
  // A pair of shorter flights borders each of the rear entrance wells.
  const stair = stairs.find((v) => Math.abs(old - v) < stairHalf - margin / previous + 0.00001)
  const gate = gates.find((v) => Math.abs(old - v.a) < gateHalf - margin / previous + 0.00001)
  const centre = old < 0 ? rearGates[0] : rearGates[1]
  const flank = centre + (old < centre ? -1 : 1) * (gateHalf + rearCheek / 2)
  const byGate = Math.abs(old - flank) < rearCheek / 2 - margin / previous + 0.00001
  const nearWall = lip - margin
  if (r > nearWall) {
    if (stair !== undefined) {
      r = Math.min(topRadius - 0.215, r)
      const space = stairHalf - margin / r
      a = limit(a, stair - space, stair + space)
      w.y = stairHeight(r)
    } else if (byGate) {
      r = Math.min(lip + 15 * stepGoing - margin, r)
      const space = rearCheek / 2 - margin / r
      a = limit(a, flank - space, flank + space)
      w.y = stairHeight(r)
    } else if (gate) {
      r = Math.min(door - 0.41, r)
      const space = gateHalf - margin / r
      a = limit(a, gate.a - space, gate.a + space)
      w.y = deck
    } else r = nearWall
  }
  if (r <= nearWall) w.y = deck
  const opening = Math.abs(old - centre) <= gallery.half - margin / Math.min(r, previous)
  if (opening && r < gallery.back) return onGallery(w, old, previous, a, r)
  const edge = (angle: number) =>
    Math.abs(angle) < gallery.end + 0.014
      ? rearGates.some((g) => Math.abs(angle - g) <= gallery.half - margin / gallery.back)
        ? gallery.back
        : gallery.back + margin
      : tableBay(angle - 0.025) || tableBay(angle) || tableBay(angle + 0.025)
        ? 21.18
        : 19.19
  if (previous < edge(a) - 0.001) a = old
  r = Math.max(edge(a), r)
  w.x = r * Math.sin(a)
  w.z = r * Math.cos(a)
}
export function walkFrame(w: Walker, dt: number, right: number, forward: number, run: boolean) {
  const mag = Math.hypot(right, forward)
  const scale = mag > 0 ? curve(Math.min(1, mag)) / mag : 0
  const speed =
    (run ? 2.52 : walkSpeed) *
    (w.y > deck || (!w.floor && w.y > gallery.height && w.y < deck) ? 0.74 : 1) *
    scale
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
  if (w.thrust) return '돌출 무대 · 객석 전경'
  if (w.floor && w.z < 4.1 && Math.abs(w.x) < 3.8) return '1층 · 돌출 무대 앞'
  if (w.y < deck && !w.floor)
    return r > gallery.foot
      ? '중층 · 연결 계단'
      : r < gallery.near - 1e-5
        ? '중층 · 유리 난간'
        : '중층 · 조정석 통로'
  if (w.floor) return w.z < 3.81 ? '1층 · 무대 옆길' : w.z < 7.1 ? '1층 · 중앙 통로' : '1층 · 플로어'
  if (Math.abs(a - b2Stair) < stairHalf + 0.001 && r > topRadius - 0.98) return 'B2 · 171번 옆'
  if (r > lip - 0.28) {
    const g = gates.find((g) => Math.abs(a - g.a) < gateHalf)
    if (g) return 'GATE ' + g.id + ' · 출입구'
    const s = stairs.find((v) => Math.abs(a - v) < stairHalf + 0.001)
    if (s === 0) return '2층 · 중앙 계단'
    if (rearGates.some((t) => Math.abs(a - t) < gateHalf + rearCheek)) return '2층 · 객석 계단'
    if (s != null) return String.fromCharCode(65 + ((Math.round((-s * 8) / PI - 0.5) + 16) % 16)) + '2 · 계단'
  }
  return r < 20.92 ? '2층 · 유리 난간' : '2층 · 순환 통로'
}
