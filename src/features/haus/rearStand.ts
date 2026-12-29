import type { Vector3 } from 'three'
import { deck, gallery as g, galleryRise, galleryStep, guard, lip, rearGates } from './arenaPath'
import type { seatingBank } from './seatingBank'

type Section = {
  arc: (radius: number, y: number, a: number) => Vector3
  at: (a: number, r: number, y: number, w: number, h: number, d: number, col: number, lit?: boolean) => void
  tube: Parameters<typeof seatingBank>[2]
  quad: (a: Vector3, b: Vector3, c: Vector3, d: Vector3, col: number, k?: number) => void
  tread: (
    a: number,
    b: number,
    r1: number,
    r2: number,
    y: number,
    y0: number,
    col: number,
    nose?: boolean,
  ) => void
  railRun: (a: Vector3, b: Vector3, glass: boolean) => void
  railArc: (a: number, b: number, r: number, y: number) => void
  tableSeats: { p: Vector3; a: number }[]
}

// Section looking back from the thrust. The wooden service wall carries the
// press gallery. A separate concrete edge carries the upper seating bowl.
// All parts feed the house batches, including the small console lights.
export function rearStand({ arc, at, tube, quad, tread, railRun, railArc, tableSeats }: Section) {
  const { front, height, upper, end, back, foot, half } = g
  const iron = 0x292e39,
    shadow = 0x131722,
    sill = 0x747682
  function wall(a: number, b: number, r: number, low: number, high: number, color: number, shade = 0.62) {
    quad(arc(r, low, a), arc(r, low, b), arc(r, high, b), arc(r, high, a), color, shade)
  }
  function corner(a: number, r: number, R: number, low: number, high: number, c: number) {
    quad(arc(r, low, a), arc(R, low, a), arc(R, high, a), arc(r, high, a), c, 0.55)
  }
  // Veneer joints, recessed black kick plates and inlaid horizontal transoms.
  const panel = end / 14
  for (let i = -14; i < 14; i++) {
    const a = (i + 0.5) * panel
    const outside = Math.abs(a) > 0.52
    const wood = i % 3 === 0 ? 0xc49d6b : 0xbe9769
    wall(i * panel, (i + 1) * panel, front, 0, height, outside ? 0x234e9d : wood, 0.75)
    at(i * panel, front - 0.009, height * 0.5, 0.022, height, 0.018, outside ? 0x162c54 : 0x77563a)
    if (outside) continue
    at(a, front - 0.032, 0.09, front * panel + 0.014, 0.18, 0.07, iron)
    at(a, front - 0.017, 2.187, front * panel + 0.012, 0.026, 0.036, 0x705c43)
  }
  for (const a of [-0.254, 0, 0.254]) {
    at(a, front - 0.012, 1.048, 1.92, 2.096, 0.108, 0x322e2b)
    for (const sign of [-1, 1]) {
      at(a + sign * 0.024, front - 0.076, 1.025, 0.824, 2.016, 0.052, 0x928679)
      at(a + sign * 0.024, front - 0.107, 1.625, 0.61, 0.543, 0.021, 0x3b4451)
      at(a + sign * 0.024, front - 0.12, 1.612, 0.565, 0.498, 0.01, 0x4c5660)
      at(a + sign * 0.024, front - 0.118, 0.222, 0.8, 0.319, 0.022, sill)
      at(a + sign * 0.024, front - 0.144, 1.015, 0.708, 0.055, 0.049, 0xbeb7a6)
      at(a + sign * 0.0045, front - 0.169, 1.053, 0.027, 0.315, 0.031, iron)
    }
    at(a, front - 0.116, 2.205, 0.32, 0.14, 0.087, iron)
    at(a, front - 0.163, 2.204, 0.255, 0.099, 0.011, 0x96caae, true)
  }
  for (const sign of [-1, 1]) {
    const card = sign * 0.107
    at(card, front - 0.056, 1.44, 0.226, 0.355, 0.069, 0x5e636c)
    at(card, front - 0.1, 1.475, 0.139, 0.101, 0.051, 0x273744)
    at(card, front - 0.13, 1.402, 0.029, 0.021, 0.009, 0x8ec5c8, true)
    // The cyan and indigo diagonal panels are closed cheek walls, not
    // a stair from the floor that would cut through the retractable banks.
    const r = front - 0.043
    for (let k = 0; k < 7; k++) {
      const a = sign * (0.318 + (0.207 * k) / 7),
        b = sign * (0.318 + (0.207 * (k + 1)) / 7)
      const low = 2.252 - (2.08 * k) / 7,
        high = 2.252 - (2.08 * (k + 1)) / 7
      quad(arc(r, 0, a), arc(r, 0, b), arc(r, high, b), arc(r, low, a), 0x83bbc5, 0.85)
      quad(arc(r, low, a), arc(r, high, b), arc(r, 2.325, b), arc(r, 2.325, a), 0x26365a, 0.8)
      tube(arc(r - 0.012, low, a), arc(r - 0.012, high, b), 0.021, iron)
    }
    for (const a of [0.346, 0.369]) at(sign * a, r - 0.022, 1.1, 0.144, 0.24, 0.035, 0x495361)
    at(sign * 0.601, front - 0.027, 1.211, 1.701, 2.419, 0.159, shadow)
    for (let j = -3; j <= 3; j++) {
      at(sign * (0.601 + 0.012 * j), front - 0.111, 1.174, 0.203, 2.344, 0.044, j % 2 ? 0x1b1f2a : 0x11141e)
    }
    corner(sign * end, front, 18.81, 0, 3.54, 0x314268)
    corner(sign * end, 18.79, back, 0, deck, 0x687081)
    railRun(arc(front + 0.047, height, sign * end), arc(18.79, 3.54, sign * end), false)
    railRun(arc(18.79, 3.54, sign * end), arc(back, deck, sign * end), false)
  }
  // Each front desk has clearance for a chair and a public cross aisle
  // behind it. The second row sits on its own low plinth.
  function desk(a: number, row: number, w: number, controls: boolean) {
    const h = row ? upper : height,
      r = row ? 19.62 : front + 0.309
    const top = h + 0.743
    at(a, r, top, w - 0.011, 0.052, 0.409, 0xb7b4ab)
    at(a, r - 0.161, top - 0.149, w - 0.012, 0.254, 0.056, 0x535663)
    at(a, r, h + 0.353, 0.056, 0.706, 0.138, iron)
    at(a, r, h + 0.025, 0.209, 0.049, 0.292, iron)
    tableSeats.push({ p: arc(r + 0.391, h, a), a })
    if (!controls) {
      if (Math.cos(a * 53 + row) > 0.67) {
        at(a, r, top + 0.034, 0.237, 0.017, 0.256, 0xcac7c0)
        at(a + 0.004, r - 0.021, top + 0.049, 0.013, 0.013, 0.176, iron)
      }
      return
    }
    at(a, r, top + 0.07, w * 0.91, 0.094, 0.35, 0x1a1c27)
    at(a, r - 0.056, top + 0.194, 0.055, 0.177, 0.049, iron)
    at(a, r - 0.083, top + 0.323, 0.464, 0.29, 0.046, shadow)
    at(a, r - 0.054, top + 0.322, 0.424, 0.243, 0.014, 0x273347, true)
    const meter = Math.sin(87 * a + row) > 0.03
    // Low-contrast multiview monitors, channel strips, front cable lugs.
    at(a, r - 0.112, top + 0.311, 0.18, 0.122, 0.027, 0x23272d)
    at(a, r - 0.119, top + 0.224, 0.039, 0.22, 0.034, 0x171920)
    if (!meter) {
      for (let j = 0; j < 4; j++)
        at(
          a + ((j % 2) - 0.5) * 0.0107,
          r - 0.042,
          top + (j < 2 ? 0.267 : 0.378),
          0.19,
          0.094,
          0.01,
          [0x37495f, 0x635654, 0x455963, 0x44547b][j],
          true,
        )
      at(a, r + 0.08, top + 0.122, 0.335, 0.016, 0.094, 0x454750)
    } else {
      for (let j = 0; j < 7; j++) {
        const rise = 0.029 + 0.064 * Math.abs(Math.sin(j + 31 * a))
        const t = a + (j - 3) * 0.00275
        at(t, r - 0.043, top + 0.239 + rise / 2, 0.018, rise, 0.012, j === 5 ? 0xb08c58 : 0x558f93, true)
        at(t, r + 0.079 + 0.027 * Math.sin(j + a * 48), top + 0.124, 0.025, 0.015, 0.04, sill)
      }
    }
  }
  railArc(-end, end, front + 0.047, height)
  const edges = [-end, ...rearGates.flatMap((a) => [a - half, a + half]), end]
  for (let k = 1; k < edges.length; k++) {
    const u = edges[k - 1],
      v = edges[k],
      flight = k % 2 === 0
    const n = Math.ceil(((v - u) * front) / 0.92)
    for (let j = 0; j < n; j++) {
      const a = u + (j * (v - u)) / n,
        b = u + ((j + 1) * (v - u)) / n
      wall(a, b, front - 0.025, height - 0.136, height, iron, 0.52)
      tread(a, b, front, foot, height, height, 0x777981)
      tread(a, b, back, lip + 0.01, deck, deck, 0x999da3)
      if (flight) continue
      tread(a, b, foot, back, upper, height, 0x747984)
      wall(a, b, back, upper, deck, 0xcccaba, 0.57)
      // Double-faced low parapet with a cap instead of a single paper edge.
      wall(a, b, back, deck, deck + 0.43, 0xd5d3c4, 0.88)
      wall(a, b, back + 0.078, deck, deck + 0.43, 0xcccabc, 0.78)
      quad(
        arc(back, deck + 0.43, a),
        arc(back, deck + 0.43, b),
        arc(back + 0.078, deck + 0.43, b),
        arc(back + 0.078, deck + 0.43, a),
        0xe6e3d4,
      )
      if (j === 0) corner(a, back, back + 0.078, deck, deck + 0.43, 0xbbb9ae)
      if (j === n - 1) corner(b, back, back + 0.078, deck, deck + 0.43, 0xbbb9ae)
      wall(a, b, back - 0.01, deck - 0.053, deck + 0.04, 0xaca89e)
      wall(a, b, back - 0.018, deck + 0.428, deck + 0.46, 0xe9e4d6)
    }
    if (flight) {
      for (let j = 0; j < g.count; j++) {
        const r = foot + j * galleryStep,
          y = height + (j + 1) * galleryRise
        tread(u, v, r, r + galleryStep, y, y - galleryRise, 0x969998, true)
        for (const a of [u, v]) {
          corner(a, r, r + galleryStep, Math.min(upper, y), y + 0.107, 0x646977)
          if (j % 3 === 0) {
            const side = a === u ? 0.005 : -0.005
            at(a + side, r - 0.011, y - 0.07, 0.119, 0.062, 0.033, shadow)
            at(a + side, r - 0.03, y - 0.069, 0.077, 0.019, 0.007, 0xdbcba2, true)
          }
        }
      }
      for (const a of [u, v]) {
        railRun(arc(foot + 0.5 * galleryStep, height + galleryRise, a), arc(back + 0.026, deck, a), false)
      }
    } else {
      railArc(u, v, back + 0.026, deck)
      for (let row = 0; row < 2; row++) {
        const count = Math.floor(((v - u - 0.023) * (row ? 19.62 : 17.84)) / 0.611)
        const step = (v - u - 0.023) / count
        for (let j = 0; j < count; j++) {
          const a = u + 0.0115 + step * (j + 0.5)
          if (row && Math.abs(a) < 0.056) continue
          desk(a, row, step * (row ? 19.62 : 17.84), Math.abs(a) < (row ? 0.238 : 0.17))
        }
      }
    }
  }
}
