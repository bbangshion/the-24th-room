import { PlaneGeometry, type Box3 } from 'three'
import { ease, limit } from './motion'
import type { Light } from './weather'

// Project the actual opening back onto the room. No light texture, extra draw,
// per-pixel branch, shadow pass or dependency on a particular floor plan.
export function aperture(box: Box3, time: Light, rain: boolean) {
  const left = box.max.z - box.min.z > box.max.x - box.min.x
  const cx = (box.max.x + box.min.x) / 2,
    cz = (box.max.z + box.min.z) / 2
  const sign = (left ? cx : cz) < 0 ? 1 : -1
  const width = left ? box.max.z - box.min.z : box.max.x - box.min.x
  const morning = time === 'dawn',
    evening = time === 'dusk',
    night = time === 'night'
  const slope = morning ? 0.54 : evening ? 0.41 : 0.84
  const slant = morning ? -0.61 : evening ? 0.71 : 0.32
  const beam = rain || night ? 0 : evening ? 1.48 : morning ? 1.12 : 0.92
  const edge = (v: number, p: number) => ease(limit(0.5 + v / p, 0, 1))
  return (x: number, y: number, z: number, ny: number) => {
    const d = sign * (left ? x - cx : z - cz)
    if (d < 0 || d > 5.8 || ny < 0.15) return 0
    const u = (left ? z - cz : cx - x) * sign
    const a = u - slant * d
    const h = y + d * slope
    const p = 0.095 + 0.065 * d
    const pane = edge(width * 0.5 - 0.14 - Math.abs(a), p) * edge(Math.min(h - box.min.y, box.max.y - h), p)
    const bar = edge(Math.abs(a - width * 0.082) - 0.062, p) * edge(Math.abs(h - 2.125) - 0.041, p)
    return (
      ny *
      ((night ? 0.065 : rain ? 0.25 : 0.34) * Math.max(0, 1 - 0.26 * d - 0.39 * Math.abs(u)) +
        beam * pane * (0.19 + 0.81 * bar))
    )
  }
}
export function latch(t: number) {
  const ramp = (x: number) => ease(limit(x, 0, 1))
  return { angle: ramp((t - 0.19) / 0.81), press: 0.34 * ramp(t / 0.28) * (1 - ramp((t - 0.34) / 0.52)) }
}

// Continuous folds grow wider towards the hem. Front faces point into the room.
export function folds(side: number, count: number) {
  const g = new PlaneGeometry(1, 1, count * 8, 18)
  const pos = g.attributes.position,
    uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i),
      drop = 1 - uv.getY(i)
    const ripple = u * count * Math.PI * 2 + drop * (0.57 * Math.sin(8 * u + side) + 0.24 * side)
    const s = u - 0.5,
      wave = Math.sin(ripple)
    pos.setXYZ(
      i,
      s * (count * 0.075 + 0.078 * drop * drop) + 0.011 * side * Math.sin(drop * 5),
      -drop * (2.236 + 0.009 * Math.cos(ripple) + 0.007 * Math.sin(15 * u)),
      (0.032 + 0.014 * drop) * wave + 0.008 * Math.sin(ripple * 2) + 0.016 * drop * drop,
    )
    uv.setXY(i, u * count * 0.13, 2.24 * uv.getY(i))
  }
  g.computeVertexNormals()
  return g
}
