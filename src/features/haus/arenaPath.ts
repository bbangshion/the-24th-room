import { seats } from './arenaSeats'
import { ease, limit } from './motion'

// Shared by the geometry, walking surfaces, staged entrance and background extras.
// All dimensions here are a photo match in metres, not a measured venue survey.
export const PI = Math.PI
export const gate1 = -PI / 8
export const b2Stair = gate1 - PI / 16
export const endAngle = PI * 0.703
export const deck = 4.13,
  lip = 22.52,
  lane = 21.6,
  door = 26.14
export const gateHalf = 0.055,
  stairHalf = 0.032
export const stairCount = 24,
  seatRows = 8
export const stepRise = (8.39 - deck) / stairCount
const [X, Y, Z] = seats[0].eye
export const seatAngle = Math.atan2(X, Z),
  seatRadius = Math.hypot(X, Z)
export const topRadius = seatRadius + 0.36
export const stepGoing = (topRadius - lip) / stairCount
export const gates = [1, 2, 3, 6, 7, 8].map((id) => ({
  id,
  a: gate1 - ((id - 1) * PI) / 4 + (id > 5 ? 2 * PI : 0),
}))
// Centre gangway between the rear portals, independent of their access tunnels.
export const stairs = [...Array.from({ length: 12 }, (_, i) => ((i - 5.5) * PI) / 8), 0]
export const rearGates = gates.filter((g) => g.id === 1 || g.id === 8).map((g) => g.a)
export const rearCheek = 0.043
export const alongPortal = (a: number, extra = 0) =>
  rearGates.some((t) => Math.abs(a - t) < gateHalf + rearCheek + extra)

// One section for the lower doors, press gallery and the upper concourse.
// Keep the edge on a seam of the existing radial slab grid.
export const apronBays = 156
export const gallery = {
  end: (48 * endAngle) / apronBays,
  front: 17.53,
  height: 2.51,
  upper: 2.87,
  passage: 18.93,
  near: 18.71,
  far: 19.025,
  back: 20.84,
  foot: 19.13,
  half: 0.044,
  count: 9,
} as const
export const galleryStep = (gallery.back - gallery.foot) / gallery.count
export const galleryRise = (deck - gallery.height) / gallery.count
export const galleryHeight = (r: number) =>
  gallery.height + (deck - gallery.height) * limit((r - gallery.foot) / (gallery.back - gallery.foot), 0, 1)
export const guard = { height: 0.98, grip: 0.026, post: 0.02, spacing: 1.06, finish: 0xb4bdc5 } as const
export const baysFor = (metres: number) => Math.max(1, Math.round(metres / guard.spacing))

export function stairHeight(r: number) {
  // Finish the ramp on the last tread, before the capsule reaches the rear rail.
  const run = limit((r - lip) / stepGoing + 0.5, 0, stairCount)
  const last = stairCount - 1.5
  return deck + stepRise * (run <= last ? run : last + 1.5 * limit(run - last, 0, 1))
}
export const point = (a: number, r: number, y: number) => ({ x: r * Math.sin(a), y, z: r * Math.cos(a) })
export const rowRadius = (row: number) => seatRadius - (seatRows - row - 1) * 3 * stepGoing
export const rowHeight = (row: number) => deck + (row + 1) * 3 * stepRise
export const isWell = (a: number, row: number) => row < 5 && gates.some((g) => Math.abs(a - g.a) < gateHalf)
export const tableBay = (angle: number) =>
  Math.abs(angle) >= gallery.end &&
  Math.abs(angle) < 1.09 &&
  !gates.some((g) => Math.abs(angle - g.a) < 0.089) &&
  !stairs.some((a) => Math.abs(a - angle) < 0.047)
export const arrivalMs = 25000
export const walkLabels = [
  'GATE 1 · 입장 통로',
  '2층 · 유리 난간길',
  'B2 · 객석 계단',
  'B2 · 171번 찾기',
  '171번 · 착석',
]
export function arrivalPhase(seconds: number) {
  return seconds < 8.5 ? 0 : seconds < 14.5 ? 1 : seconds < 20.35 ? 2 : seconds < 23.45 ? 3 : 4
}
// Trapezoidal velocity in each straight. The corners are rounded by
// overlapping the tangential and radial components, avoiding camera cuts.
const run = (t: number, a: number, b: number, edge = 0.18) => {
  const f = limit((t - a) / (b - a), 0, 1)
  if (f < edge) return (f * f) / (2 * edge * (1 - edge))
  if (f > 1 - edge) return 1 - (1 - f) ** 2 / (2 * edge * (1 - edge))
  return (f - edge / 2) / (1 - edge)
}
export function entrance(seconds: number) {
  const t = limit(seconds, 0, arrivalMs / 1000)
  const fade = (a: number, b: number) => ease(limit((t - a) / (b - a), 0, 1))
  const hall = run(t, 0, 10.02, 0.14),
    turn = run(t, 9.86, 14.65),
    climb = run(t, 14.33, 20.52, 0.145)
  const row = run(t, 20.48, 22.96),
    sit = fade(23.48, 24.93)
  const theta = gate1 - 0.009 * (1 - hall) + (b2Stair - gate1) * turn + (seatAngle - b2Stair) * row
  const r =
    door +
    8.45 -
    (door + 8.45 - lane) * hall -
    // Keep left of the fan returning towards the portal before turning.
    0.395 * (fade(8.8, 10.17) - fade(11, 12.87)) +
    (topRadius - 0.117 - lane) * climb -
    0.522 * fade(20.34, 21.26) +
    0.279 * sit
  const foot = climb ? Math.max(stairHeight(r), deck + (8.39 - deck) * fade(19.48, 20.3)) : deck
  const pace = 12.99 * hall + 4.24 * turn + 5.8 * climb + 2 * row
  const weight = fade(0, 0.65) * (1 - fade(22.37, 22.95))
  const bob =
    (0.011 * Math.sin(pace * 10) +
      0.011 * Math.sin(((r - lip) * 2 * PI) / stepGoing) * climb * (1 - climb) * 4) *
    weight
  const y = foot + 1.61 + bob - (8.39 + 1.61 - Y) * sit - 0.037 * Math.sin(sit * PI)
  const p = point(theta, r, y)
  const gaze = seats[0].look
  const finalYaw = Math.atan2(X - gaze[0], Z - gaze[2]) + 2 * PI
  const finalPitch = Math.atan2(gaze[1] - Y, Math.hypot(gaze[0] - X, gaze[2] - Z))
  const sideYaw = PI / 2 + (gate1 + b2Stair) / 2
  const yaw =
    gate1 +
    0.135 * (1 - fade(0, 2.6)) +
    (sideYaw - gate1) * fade(9.45, 11.85) +
    (b2Stair + PI - sideYaw) * fade(13.08, 15.34) +
    (PI / 2) * fade(17.57, 20.5) +
    (finalYaw - b2Stair - 1.5 * PI) * fade(21.78, 24.35)
  const pitch =
    0.12 * fade(1.5, 4.42) -
    0.12 * fade(4.42, 6.54) -
    0.205 * fade(7.35, 10.3) +
    0.508 * fade(13.54, 15.56) -
    0.99 * fade(17.86, 20.57) +
    (0.687 + finalPitch) * fade(21.9, 24.85)
  return { ...p, yaw, pitch, sit, theta, r, phase: arrivalPhase(t) }
}
