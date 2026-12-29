import * as T from 'three'
import { point } from './arenaPath'
import type { seatingBank } from './seatingBank'

// Stackable road cases inside the stage belts, not obstacles on public aisles.
// Small metal parts use the house batches and the existing blackout envelope.
export function floorDetails(
  box: Parameters<typeof seatingBank>[1],
  tube: Parameters<typeof seatingBank>[2],
) {
  const dark = 0x15181f,
    edge = 0x92979f
  function crate(x: number, z: number, a: number, w = 0.75, h = 0.55) {
    const part = (u: number, y: number, v: number, b: number, t: number, d: number, tone: number) =>
      box(x + u * Math.cos(a) + v * Math.sin(a), y, z + v * Math.cos(a) - u * Math.sin(a), b, t, d, tone, a)
    part(0, 0.08 + h * 0.5, 0, w, h, 0.46, 0x141721)
    for (const y of [0.085, h - 0.057, h + 0.075]) part(0, y, 0, w + 0.014, 0.019, 0.477, edge)
    for (const s of [-1, 1]) {
      part(s * w * 0.49, 0.08 + h * 0.5, 0, 0.016, h, 0.478, edge)
      part(s * w * 0.311, h - 0.061, 0.244, 0.054, 0.078, 0.012, edge)
      part(s * w * 0.311, h - 0.059, 0.252, 0.035, 0.044, 0.011, dark)
      part(s * (w * 0.5 - 0.075), 0.042, 0.133, 0.062, 0.085, 0.084, 0x090a0c)
      part(s * (w * 0.5 - 0.075), 0.042, -0.133, 0.062, 0.085, 0.084, 0x090a0c)
    }
    part(0, h * 0.49, 0.234, 0.18, 0.095, 0.014, 0x62646b)
    part(0, h * 0.49, 0.243, 0.15, 0.069, 0.012, dark)
    part(-0.066, h * 0.5, -0.236, 0.157, 0.071, 0.01, 0xc4baaa)
  }
  const foot = (x: number, z: number) => {
    box(x, 0.023, z, 0.21, 0.046, 0.21, dark, 0.26)
    tube(new T.Vector3(x, 0.78, z), new T.Vector3(x, 0.865, z), 0.046, 0x32343b)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) foot(s * 5.11, -6.72 + 1.64 * i)
    for (let i = 1; i < 4; i++) foot(s * i * 1.41, 3.12)
    for (let i = 0; i < 4; i++) crate(s * (4.02 + 0.84 * i), -11.36, i * 0.014 * s, 0.8, 0.54)
    crate(4.625 * s, 0.98, Math.PI * 0.5 * s, 0.89, 0.56)
    crate(4.61 * s, -0.2, Math.PI * 0.5 * s, 0.74, 0.68)
    crate(3.8 * s, 2.64, -s * 0.025, 0.77, 0.46)
    crate(2.83 * s, 2.62, s * 0.032, 0.84, 0.47)
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 10; i++) {
        const p = (t: number) =>
          new T.Vector3(s * (4.53 + 0.045 * Math.sin(t * 1.12) + 0.056 * k), 0.017, -6.35 + 0.579 * t)
        tube(p(i), p(i + 1), 0.017, 0x07080a)
      }
  }
  // Consoles in two runs of the table bank. Black housings, task lamps,
  // faders and isolated meter strips, all on the protected side of the walkway.
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const a = s * (0.793 + j * 0.0283),
        r = 20.18,
        y = 4.605
      const p = point(a, r, y)
      const part = (
        dx: number,
        dy: number,
        dz: number,
        w: number,
        h: number,
        d: number,
        c: number,
        on = false,
      ) =>
        box(
          p.x + dx * Math.cos(a) + dz * Math.sin(a),
          y + dy,
          p.z + dz * Math.cos(a) - dx * Math.sin(a),
          w,
          h,
          d,
          c,
          a,
          on,
        )
      part(0, 0.056, 0, 0.55, 0.111, 0.42, dark)
      part(0, 0.225, -0.141, 0.418, 0.238, 0.038, dark)
      part(0, 0.225, -0.118, 0.389, 0.212, 0.01, j === 2 ? 0x9b785c : 0x314977, true)
      part(-0.136, 0.226, -0.108, 0.075, 0.184, 0.009, 0x203747, true)
      for (let k = 0; k < 9; k++) {
        part(
          -0.066 + 0.027 * k,
          0.145 + (k % 4) * 0.009,
          -0.106,
          0.015,
          0.04 + (k % 4) * 0.018,
          0.009,
          k % 3 ? 0x5eaaac : 0xc2b695,
          true,
        )
        part(
          -0.185 + 0.044 * k,
          0.119,
          0.07 + 0.035 * Math.sin(k),
          0.019,
          0.014,
          0.038,
          k % 3 ? 0xc2c0b2 : 0x9b4b38,
        )
      }
    }
}

// Thin steel bow backs. All floor chairs share one indexed instance draw,
// including the loose sheets on their seats.
export function foldingSeat() {
  const positions: number[] = [],
    colors: number[] = []
  const c = new T.Color()
  const face = (tone: number, ...points: number[][]) => {
    c.setHex(tone)
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(...points[i])
      colors.push(c.r, c.g, c.b)
    }
  }
  const black = 0x242630,
    lip = 0x3d414a
  function bow(t: number, u: number) {
    return [t * 0.207 * u, 0.426 + 0.426 * u - 0.069 * u * t * t, 0.159 + u * (0.069 - 0.06 * t * t)]
  }
  for (let i = -4; i <= 4; i++) {
    const f = i / 4,
      b = bow(f, 1),
      a = [0.176 * f, 0.407, 0.151 - 0.026 * f * f]
    const strip = (pt: number[], s: number) => [pt[0] + s * (i % 4 === 0 ? 0.012 : 0.007), pt[1], pt[2]]
    face(black, strip(a, -1), strip(a, 1), strip(b, 1), strip(b, -1))
    if (i < 4) {
      const next = bow(f + 0.25, 1)
      face(lip, b, next, [next[0], next[1] - 0.034, next[2]], [b[0], b[1] - 0.034, b[2]])
    }
  }
  face(black, [-0.217, 0.418, -0.225], [-0.217, 0.418, 0.164], [0.217, 0.418, 0.164], [0.217, 0.418, -0.225])
  face(lip, [-0.217, 0.418, -0.225], [0.217, 0.418, -0.225], [0.217, 0.386, -0.225], [-0.217, 0.386, -0.225])
  face(
    0xd8d3c5,
    [-0.162, 0.422, -0.152],
    [0.141, 0.423, -0.17],
    [0.154, 0.427, 0.045],
    [-0.151, 0.427, 0.059],
  )
  for (const s of [-1, 1])
    for (const j of [-1, 1]) {
      const p = (l: number, q: number) => [
        s * (0.208 - l * 0.039) + q * 0.014,
        l * 0.415,
        j * (0.203 - 0.061 * l) - 0.029 + q * 0.009,
      ]
      face(black, p(0, -1), p(0, 1), p(1, 1), p(1, -1))
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
