import * as T from 'three'
import { gates, PI, point, deck, stairHeight, topRadius } from './arenaPath'
import { ease, limit } from './motion'

// Two-way paths through the actual cuts in the concrete. Each side of a gate
// feeds a different stair. On the way down the walker takes the other lane.
export function preShowRoute(i: number, time: number) {
  const side = i % 2 ? 1 : -1
  const tier = i < gates.length * 2
  const travel = tier ? 15.5 : i < 14 ? 23 : i < 16 ? 7 : 12
  const hold = 2.55 + (i % 5) * 0.6
  const half = travel + hold
  const local =
    (time * (0.86 + ((i * 7) % 13) * 0.022) + i * 7.97 + (i === 0 ? 20.1 : i === 1 ? 9.9 : 1.35)) % (half * 2)
  const returning = local >= half
  const phase = local % half
  const s = Math.min(phase, travel)
  const t = returning ? travel - s : s
  const turn = ease(limit((phase - travel - 0.23) / (hold - 0.54), 0, 1))
  const facing = (returning ? 1 : 0) + turn
  const dir = Math.PI * facing
  const lateral = Math.cos(dir)
  const walk = Math.min(1, Math.min(phase, travel - phase) * 3.5)
  const pace = Math.max(0, walk)
  if (tier) {
    const start = gates[Math.floor(i / 2)].a
    const smooth = (t: number, edge: number) => ease(limit((t - edge + 0.61) / 1.22, 0, 1))
    const a = smooth(t, 4.15),
      b = smooth(t, 8.63)
    const radial = Math.max(0, 4.15 - t),
      rise = Math.max(0, t - 8.63)
    const r =
      21.72 +
      radial * 0.976 +
      rise * ((topRadius - 0.28 - 21.72) / (travel - 8.63)) +
      0.22 * side * lateral * (a - b)
    const angle = start + ((side * PI) / 16) * limit((t - 4.15) / 4.48, 0, 1) + lateral * 0.0125 * (1 - a - b)
    const y = rise ? stairHeight(r) : deck
    const yaw = angle - side * PI * 0.5 * (a + b) + dir
    return { ...point(angle, r, y), yaw, pace, stair: rise > 0.7, stride: s * (rise > 0.7 ? 11.74 : 5.83) }
  }
  const k = i - 12
  if (k === 2 || k === 3)
    return {
      x: side * (0.51 + 0.94 * t),
      z: 15.34,
      y: 0,
      yaw: dir - side * PI * 0.5,
      pace,
      stair: false,
      stride: s * 5.8,
    }
  const inner = k < 2
  const column = inner ? 6.688 * side : k <= 5 ? 0.27 * side : k <= 7 ? 13.59 * side : 0
  const cross = k >= 8
  const x = cross ? side * (0.54 + t * 1.01) : column
  const z = cross
    ? 6.37 + 0.19 * side
    : inner
      ? 12.72 - 0.984 * t
      : k <= 5
        ? 16.29 - 0.999 * t
        : 6 - 0.994 * t
  return { x, y: 0, z, yaw: dir + (cross ? -side * PI * 0.5 : 0), pace, stair: false, stride: s * 5.77 }
}

const jackets = [
  0x262939, 0x373539, 0x252833, 0x6a5b59, 0x938e81, 0x4c5063, 0x282a34, 0x424859, 0x8c8393, 0x484849,
  0x303647, 0x4d3f41,
]
type Patron = { p: T.Vector3; a: number; seed: number }
export const nearCrowd = 5.8
// Shared geometry for coats, heads, sleeves and articulated legs. One draw for
// all walkers and the row closest to the camera. The pre-show pass sleeps at lights out.
export function waitingFans(scene: T.Scene, crowd: Patron[]) {
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshLambertMaterial(), 1800)
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  scene.add(mesh)
  const still = crowd.filter((p) => p.seed <= 0.16)
  const m = new T.Matrix4(),
    rot = new T.Quaternion(),
    pos = new T.Vector3(),
    d = new T.Vector3(),
    scale = new T.Vector3(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0)
  let count = 0
  let ox = 0,
    oy = 0,
    oz = 0,
    cs = 1,
    sn = 0,
    height = 1
  function link(
    tone: number,
    w: number,
    thick: number,
    x: number,
    y: number,
    z: number,
    u: number,
    h: number,
    v: number,
  ) {
    const px = (x + u) * 0.5,
      pz = (z + v) * 0.5,
      dx = u - x,
      dz = v - z
    pos.set(ox + px * cs + pz * sn, oy + height * (y + h) * 0.5, oz - px * sn + pz * cs)
    d.set(dx * cs + dz * sn, (h - y) * height, dz * cs - dx * sn)
    scale.set(w, 0.5 * d.length() + w * 0.36, thick)
    rot.setFromUnitVectors(up, d.normalize())
    m.compose(pos, rot, scale)
    mesh.setMatrixAt(count, m)
    mesh.setColorAt(count++, color.setHex(tone))
  }
  function person(
    id: number,
    x: number,
    y: number,
    z: number,
    a: number,
    dist: number,
    t: number,
    sitting: boolean,
    stride = 0,
    pace = 0,
    stair = false,
  ) {
    if (dist < 0.52 || count >= 1766) return
    ox = x
    oy = y
    oz = z
    sn = Math.sin(a)
    cs = Math.cos(a)
    height = 0.936 + (id % 11) * 0.011
    const jacket = jackets[id % jackets.length],
      denim = id % 3 === 0 ? 0x3d4759 : 0x22232d
    const hair = id % 5 === 0 ? 0x443838 : 0x191920,
      skin = id % 2 ? 0xb8917e : 0xb39180
    const detailed = dist < 8
    const sway = Math.sin(t * 0.85 + id) * 0.012
    const swing = Math.sin(stride) * pace
    const hip = sitting ? 0.51 : 0.863 + 0.024 * swing * swing
    const lean = (sitting ? -0.052 : stair ? -0.086 : -0.02) + sway
    link(jacket, 0.19, 0.147, 0, hip - 0.052, 0.012, sway, hip + 0.5, lean)
    if (detailed) {
      link(jacket, 0.185, 0.148, 0, hip - 0.063, 0.019, 0, hip + 0.13, 0)
      link(denim, 0.15, 0.096, 0, hip - 0.045, 0.02, 0, hip + 0.002, 0)
    }
    link(hair, 0.113, 0.128, 0, hip + 0.594, lean, 0, hip + 0.79, lean - 0.002)
    if (detailed) {
      link(skin, 0.092, 0.081, 0, hip + 0.563, lean - 0.063, 0, hip + 0.694, lean - 0.068)
      link(jacket, 0.195, 0.131, 0, hip + 0.36, lean, 0, hip + 0.48, lean)
      link(hair, 0.112, 0.087, 0, hip + (id % 3 ? 0.593 : 0.396), lean + 0.041, 0, hip + 0.725, lean + 0.046)
      link(jacket, 0.16, 0.131, 0, hip + 0.453, lean + 0.064, 0, hip + 0.522, lean + 0.071)
      if (dist < 4.75) {
        // Small anonymous figures in caps and masks. No performer likenesses.
        link(
          id % 3 ? 0x3a3b46 : 0xb8b9c0,
          0.093,
          0.046,
          0,
          hip + 0.557,
          lean - 0.104,
          0,
          hip + 0.603,
          lean - 0.111,
        )
        for (const s of [-1, 1]) {
          link(
            0x302323,
            0.009,
            0.008,
            s * 0.027,
            hip + 0.652,
            lean - 0.142,
            s * 0.048,
            hip + 0.652,
            lean - 0.137,
          )
          link(hair, 0.037, 0.058, s * 0.072, hip + 0.673, lean - 0.074, s * 0.038, hip + 0.759, lean - 0.056)
          if (!sitting)
            link(
              0x2c2d34,
              0.025,
              0.025,
              s * 0.136,
              hip + 0.21,
              lean - 0.102,
              s * 0.117,
              hip + 0.508,
              lean - 0.037,
            )
        }
        if (sitting && id % 3 === 0)
          link(0xcfc7af, 0.065, 0.012, 0.15, hip + 0.02, -0.269, 0.16, hip + 0.157, -0.289)
      }
      if (id % 4 === 2)
        link(0x333345, 0.117, 0.182, 0, hip + 0.753, lean - 0.056, 0, hip + 0.766, lean - 0.056)
      if (!sitting) {
        link(id % 2 ? 0x343440 : 0x5a5054, 0.161, 0.098, 0, hip + 0.065, 0.175, 0, hip + 0.387, 0.14)
        if (!stair) link(0x292930, 0.16, 0.226, 0, 0.003, 0, 0, 0.006, 0)
      }
    }
    for (const side of [-1, 1]) {
      const h = side * 0.083,
        k = side * 0.2
      const step = swing * side * (stair ? 0.126 : 0.255)
      const lift = Math.max(0, side * Math.cos(stride)) * pace * (stair ? 0.168 : 0.098)
      const foot = sitting ? -0.316 : step
      const ankleY = 0.092 + lift
      if (detailed) {
        const knee = sitting ? -0.323 : step * 0.48 - 0.078 - lift * 0.63
        const ky = sitting ? 0.47 : 0.453 + lift * 0.67
        link(denim, 0.099, 0.093, h, hip, 0.01, h, ky, knee)
        link(denim, 0.076, 0.077, h, ky, knee, h, ankleY, foot)
        link(
          id % 3 ? 0x8a8888 : 0x292931,
          0.061,
          0.063,
          h,
          ankleY - 0.037,
          foot + 0.044,
          h,
          ankleY - 0.044,
          foot - 0.132,
        )
      } else if (!sitting) link(denim, 0.097, 0.093, h, hip, 0, h, ankleY, foot)
      const ez = sitting ? -0.039 : -step * 0.52 + 0.032
      const wrist = sitting ? -0.25 : -step - 0.057
      const wy = sitting ? hip + 0.087 : hip - 0.086 + Math.abs(step) * 0.24
      if (detailed) {
        link(jacket, 0.078, 0.077, k * 0.84, hip + 0.423, lean, k, hip + 0.136, ez)
        link(jacket, 0.064, 0.067, k, hip + 0.135, ez, k * 0.85, wy, wrist)
        link(skin, 0.043, 0.047, k * 0.85, wy, wrist, k * 0.8, wy - 0.055, wrist - 0.008)
      } else link(jacket, 0.074, 0.071, k, hip + 0.42, lean, k, wy, wrist)
    }
  }
  let last = -1
  const anchor = new T.Vector3(0, 900, 0)
  return (t: number, eye: T.Vector3, enabled: boolean, low: boolean, entry?: number) => {
    mesh.visible = enabled
    if (!enabled) {
      last = -1
      return
    }
    if (last >= 0 && t - last < (low ? 1 / 24 : 1 / 63) && anchor.distanceToSquared(eye) < 0.0001) return
    last = t
    anchor.copy(eye)
    count = 0
    for (let i = 0; i < 22; i++) {
      if (low && i >= 16) continue
      // Keep the B2 aisle free while walking in, including on the second visit.
      const p = preShowRoute(i, i < 2 && entry != null ? entry : t)
      const dist = Math.hypot(eye.x - p.x, eye.z - p.z)
      if (dist > 42 || Math.abs(eye.y - p.y) > 10) continue
      person(i + 16, p.x, p.y, p.z, p.yaw, dist, t, false, p.stride, p.pace, p.stair)
    }
    for (const { p, a, seed } of still) {
      const dist = (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2
      if (dist >= nearCrowd ** 2) continue
      person(Math.floor(seed * 1e5), p.x, p.y, p.z, a, Math.sqrt(dist), t, true)
    }
    mesh.count = count
    for (const attribute of [mesh.instanceMatrix, mesh.instanceColor])
      if (attribute) {
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0, count * attribute.itemSize)
        attribute.needsUpdate = true
      }
  }
}
