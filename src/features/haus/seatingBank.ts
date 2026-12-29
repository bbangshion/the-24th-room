import * as T from 'three'
import { rearStand } from './rearStand'
import {
  deck,
  gallery,
  rearGates,
  rearCheek,
  alongPortal,
  guard,
  baysFor,
  apronBays,
  door,
  endAngle,
  gateHalf,
  gates,
  isWell,
  lip,
  PI,
  point,
  rowHeight,
  seatRows,
  stairCount,
  stairHalf,
  stairs,
  stepGoing,
  stepRise,
  tableBay,
} from './arenaPath'

type Box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  col: number,
  a?: number,
  lit?: boolean,
) => void
type Tube = (a: T.Vector3, b: T.Vector3, r: number, c?: number, lit?: boolean) => void
const arc = (r: number, h: number, a: number) => new T.Vector3(r * Math.sin(a), h, r * Math.cos(a))
const steel = 0xafb5bd,
  basalt = 0x3e4553
// Cast-in-place terraces. Cut real openings in the seating instead of putting
// flat doors in front of continuous steps. This also lets the camera pass through.
export function seatingBank(scene: T.Scene, box: Box, tube: Tube) {
  const pos: number[] = [],
    rgb: number[] = []
  const sheet: number[] = []
  function quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, tone: number, dark = 1) {
    const col = new T.Color(tone)
    for (const p of [a, b, c, a, c, d]) {
      pos.push(p.x, p.y, p.z)
      const k = (p === a || p === b ? dark : 1) * (0.96 + 0.04 * Math.cos(3.4 * p.x + p.z))
      rgb.push(col.r * k, col.g * k, col.b * k)
    }
  }
  function tread(
    a: number,
    b: number,
    inner: number,
    outer: number,
    y: number,
    base: number,
    tone: number,
    nose = false,
  ) {
    const a0 = arc(inner, y, a),
      a1 = arc(inner, y, b),
      b0 = arc(outer, y, a),
      b1 = arc(outer, y, b)
    quad(b0, b1, a1, a0, tone, 0.71)
    if (base < y) quad(arc(inner, base, a), arc(inner, base, b), a1, a0, 0x646974, 0.45)
    if (nose)
      quad(
        arc(inner, y + 0.003, a),
        arc(inner, y + 0.003, b),
        arc(inner + 0.034, y + 0.003, b),
        arc(inner + 0.034, y + 0.003, a),
        0xc8c5b6,
      )
  }
  function at(a: number, r: number, y: number, w: number, h: number, d: number, tone: number, on = false) {
    const p = point(a, r, y)
    box(p.x, p.y, p.z, w, h, d, tone, a, on)
  }
  // Flat and sloped sections use the same tube, saddle and post. The
  // transparent infill, including the wings, stays in one two-sided draw.
  function railRun(start: T.Vector3, end: T.Vector3, glass: boolean, last = true) {
    const count = baysFor(Math.hypot(end.x - start.x, end.z - start.z))
    const sample = (index: number, h: number) => {
      const p = start.clone().lerp(end, index / count)
      p.y += h
      return p
    }
    const top = guard.height
    tube(sample(0, top), sample(count, top), guard.grip, guard.finish)
    if (glass) {
      const a = sample(0, 0.08),
        b = sample(count, 0.08),
        c = sample(count, top - 0.04),
        d = sample(0, top - 0.04)
      for (const p of [a, b, c, a, c, d]) sheet.push(p.x, p.y, p.z)
      tube(c, d, 0.008, 0x82a7b2)
      tube(sample(0, 0.055), sample(count, 0.055), 0.022, basalt)
    }
    for (let j = 0; j < count + Number(last); j++) {
      tube(sample(j, glass || start.y === end.y ? 0 : -0.108), sample(j, top), guard.post, guard.finish)
      if (!glass) continue
      const base = sample(j, 0.032)
      const yaw = Math.atan2(start.z - end.z, end.x - start.x)
      box(base.x, base.y, base.z, 0.106, 0.064, 0.098, basalt, yaw)
      for (const y of [0.18, top - 0.16])
        box(base.x, start.y + y, base.z, 0.074, 0.041, 0.053, guard.finish, yaw)
    }
  }
  function railArc(a: number, b: number, r: number, y: number) {
    const count = baysFor((b - a) * r)
    const pos = (j: number) => arc(r, y, a + ((b - a) * j) / count)
    for (let j = 0; j < count; j++) railRun(pos(j), pos(j + 1), true, j === count - 1)
  }
  // Front apron and two narrow press/table rows, interrupted by open landings.
  // The aisle, its glass front and all thresholds are continuous at the same datum.
  const n = apronBays
  const tableSeats: { p: T.Vector3; a: number }[] = []
  rearStand({ at, tube, arc, tread, quad, railArc, railRun, tableSeats })
  let run = -endAngle,
    prevFace = deck
  function finishRail(stop: number, next: number) {
    if (stop > run + 1e-5) {
      railArc(run, stop, 18.835, prevFace)
      if (next !== prevFace) {
        tube(
          arc(18.835, prevFace + guard.height, stop),
          arc(18.835, next + guard.height, stop),
          guard.post,
          guard.finish,
        )
        railRun(arc(18.835, Math.min(prevFace, next), stop), arc(20.91, deck, stop), false)
      }
    }
    run = stop
    prevFace = next
  }
  for (let i = 0; i < n; i++) {
    const u = endAngle * ((2 * i) / n - 1),
      v = endAngle * ((2 * (i + 1)) / n - 1),
      a = (u + v) / 2
    if (Math.abs(a) < gallery.end) {
      if (run < u - 1e-6) finishRail(u, prevFace)
      run = v
      prevFace = tableBay(v + 0.00001) ? 3.54 : deck
      continue
    }
    const tables = tableBay(a)
    const slope = 0x949598
    const inner = 18.79
    const face = tables ? 3.54 : deck
    tread(u, v, inner, 19.87, face, 3.27, slope)
    tread(u, v, 19.87, 20.91, tables ? 3.835 : deck, face, slope)
    tread(u, v, 20.91, lip + 0.01, deck, tables ? 3.835 : 3.88, 0x9c9e9e)
    if (face !== prevFace) finishRail(u, face)
    if (i > 0 && tableBay(a - (v - u)) !== tables) {
      for (const [x, y, h] of [
        [inner, 19.87, 3.54],
        [19.87, 20.91, 3.835],
      ]) {
        quad(arc(x, h, u), arc(y, h, u), arc(y, deck, u), arc(x, deck, u), 0x6c727f, 0.56)
      }
    }
    // Row edges have a faded yellow safety line and a dark rubber strip.
    for (const r of [tables ? 20.98 : 19.02]) {
      const a0 = arc(r, deck + 0.009, u),
        a1 = arc(r, deck + 0.009, v)
      quad(a0, a1, arc(r + 0.077, deck + 0.009, v), arc(r + 0.077, deck + 0.009, u), 0x262830)
      for (let k = 0; k < 2; k++) {
        const b = u + (v - u) * (0.05 + 0.5 * k)
        quad(
          arc(r, deck + 0.012, b),
          arc(r, deck + 0.012, b + 0.006),
          arc(r + 0.077, deck + 0.012, b + 0.009),
          arc(r + 0.077, deck + 0.012, b + 0.003),
          0xdeb540,
        )
      }
    }
    if (tables) {
      for (let row = 0; row < 2; row++) {
        const r = 19.15 + 1.03 * row,
          h = 3.54 + 0.295 * row
        const length = (v - u) * r - 0.008
        at(a, r, h + 0.739, length, 0.058, 0.41, 0xc0bdb4)
        at(a, r + 0.204, h + 0.733, length, 0.039, 0.009, 0x989ea4)
        at(a, r - 0.09, h + 0.659, length, 0.088, 0.075, basalt)
        tube(arc(r, h, a), arc(r, h + 0.716, a), 0.036, 0x848b92)
        at(a, r, h + 0.022, 0.18, 0.044, 0.31, basalt)
        tableSeats.push({ p: arc(r + 0.444, h, a), a })
      }
    }
  }
  finishRail(endAngle, deck)
  // Long side platforms bridge the gap under the aisle to the folded banks.
  for (const sign of [-1, 1]) {
    const end = (z: number) => new T.Vector3(sign * 16.335, 3.54, z)
    railRun(end(-11.65), end(8.65), true)
    for (let i = 0; i < 21; i++) {
      const z1 = -11.65 + (20.3 * i) / 21,
        z2 = z1 + 20.3 / 21
      const outer = (z: number) =>
        new T.Vector3(sign * Math.max(16.3, Math.sqrt(19.4 ** 2 - z ** 2)), 3.54, z)
      quad(
        new T.Vector3(sign * 16.32, 3.54, z1),
        new T.Vector3(sign * 16.32, 3.54, z2),
        outer(z2),
        outer(z1),
        0x818694,
        0.8,
      )
    }
  }
  const edges = [-endAngle, endAngle]
  for (const { a } of gates) edges.push(a - gateHalf, a + gateHalf)
  for (const a of stairs) edges.push(a - stairHalf, a + stairHalf)
  for (const a of rearGates) edges.push(a - gateHalf - rearCheek, a + gateHalf + rearCheek)
  edges.sort((a, b) => a - b)
  for (let i = 1; i < edges.length; i++) {
    const min = edges[i - 1],
      max = edges[i],
      mid = (min + max) * 0.5
    const flank = alongPortal(mid) && !isWell(mid, 0)
    if (flank || stairs.some((a) => Math.abs(a - mid) < stairHalf)) {
      const treads = flank ? 15 : stairCount
      for (let j = 0; j < treads; j++) {
        const r = lip + j * stepGoing,
          y = deck + (j + 1) * stepRise
        tread(min, max, r, r + stepGoing, y, y - stepRise, 0x94999f, true)
        if (j % 3 === 1)
          for (const a of [min + 0.0024, max - 0.0024]) {
            at(a, r - 0.004, y - 0.073, 0.094, 0.059, 0.013, 0x242732)
            at(a, r - 0.013, y - 0.064, 0.066, 0.022, 0.01, 0xffdfad, true)
          }
      }
      for (const a of [min, max]) {
        // Leave access to the back row, including the path into B2 171.
        const last = flank ? 14 : stairCount - 4
        const hand = (j: number) => arc(lip + (j + 0.5) * stepGoing, deck + (j + 1) * stepRise, a)
        if (!flank || !rearGates.some((g) => Math.abs(a - g) < gateHalf + 0.001))
          railRun(hand(0), hand(last), false)
        for (let j = 0; j < treads; j++) {
          const start = lip + j * stepGoing,
            end = start + stepGoing
          const y = deck + (j + 1) * stepRise,
            hi = deck + Math.ceil((j + 1) / 3) * 3 * stepRise
          if (hi > y)
            quad(arc(start, y, a), arc(end, y, a), arc(end, hi, a), arc(start, hi, a), 0x696f78, 0.58)
        }
      }
      if (!flank) continue
    }
    const sections = Math.ceil((max - min) / 0.045)
    for (let row = 0; row < seatRows; row++) {
      if (isWell(mid, row) || (flank && row < 5)) continue
      const r = lip + row * stepGoing * 3
      for (let j = 0; j < sections; j++) {
        const a = min + (j * (max - min)) / sections,
          b = min + ((j + 1) * (max - min)) / sections
        tread(
          a,
          b,
          r,
          r + stepGoing * 3,
          rowHeight(row),
          rowHeight(row) - 3 * stepRise,
          row % 2 ? 0x747981 : 0x7d8389,
        )
      }
    }
  }
  for (const { id, a } of gates) {
    const soffit = lip + stepGoing * 15
    const back = id === 1 ? door : door + 0.06
    // The portal lives five rows back in a well. The stairs are in a separate bay.
    for (let j = 0; j < 3; j++) {
      const u = a - gateHalf + (2 * j * gateHalf) / 3
      tread(u, u + (2 * gateHalf) / 3, lip, back + 0.08, deck, deck, 0x70757f)
    }
    for (const s of [-1, 1]) {
      const side = a + s * gateHalf
      const split = rearGates.includes(a)
      if (split) {
        for (let step = 0; step < 15; step++) {
          const start = lip + step * stepGoing,
            end = start + stepGoing
          const y = deck + (step + 1) * stepRise
          quad(
            arc(start, deck, side),
            arc(end, deck, side),
            arc(end, y, side),
            arc(start, y, side),
            step > 9 ? 0xc68a42 : 0x898786,
            0.47,
          )
        }
      } else
        for (let j = 0; j < 5; j++) {
          const start = lip + j * 3 * stepGoing,
            end = start + 3 * stepGoing
          const y = rowHeight(j)
          quad(
            arc(start, deck, side),
            arc(end, deck, side),
            arc(end, y, side),
            arc(start, y, side),
            j >= 3 ? 0xbd874c : 0x898786,
            0.49,
          )
        }
      railRun(
        arc(lip + 0.5 * stepGoing, deck + stepRise, side),
        arc(soffit - 0.5 * stepGoing, deck + 15 * stepRise, side),
        false,
      )
      quad(
        arc(soffit, deck, side),
        arc(back + 0.05, deck, side),
        arc(back + 0.05, 6.8, side),
        arc(soffit, 6.8, side),
        0x5f6065,
        0.38,
      )
      at(a + s * 0.049, soffit - 0.042, deck + 1.14, 0.17, 2.28, 0.26, 0x5b6474)
      at(a + s * 0.0465, soffit - 0.178, deck + 0.46, 0.044, 0.59, 0.05, 0xd6c3a7, true)
      tube(
        arc(lip + 0.17, deck + guard.height, side),
        arc(soffit - 0.19, deck + guard.height, side),
        guard.grip,
        guard.finish,
      )
    }
    // Narrow illuminated enamel lintel flush with the cut and an escape lamp.
    at(a, soffit + 0.108, deck + 2.484, 2 * soffit * gateHalf, 0.36, 0.45, 0x777266)
    at(a, soffit - 0.142, deck + 2.48, 2.29, 0.331, 0.061, 0xb08e52, true)
    at(a, soffit - 0.182, deck + 2.264, 0.422, 0.167, 0.088, 0x171f23)
    at(a, soffit - 0.232, deck + 2.264, 0.361, 0.122, 0.046, 0x84e1b1, true)
    at(a, soffit - 0.26, deck + 2.265, 0.058, 0.081, 0.022, 0xfffdeb, true)
    for (const s of [-1, 1]) {
      at(a + s * 0.051, soffit - 0.51, deck + 1.253, 0.039, 1.96, 0.813, 0xb77943)
      at(a + s * 0.05, soffit - 0.24, deck + 1.76, 0.033, 0.732, 0.056, 0xfdd7a1, true)
    }
    if (id !== 1) {
      at(a, back, deck + 1.19, 3.12, 2.42, 0.076, 0x131724)
      for (const s of [-1, 1]) {
        at(a + s * 0.0206, back - 0.045, deck + 1.088, 1.04, 2.172, 0.07, 0x212736)
        at(a + s * 0.02, back - 0.102, deck + 1.62, 0.219, 0.58, 0.055, 0x776249)
        at(a + s * 0.02, back - 0.119, deck + 0.98, 0.786, 0.046, 0.078, 0x575b62)
      }
    }
  }
  // Back wall under the retained suspended structural ring.
  for (let i = 0; i < 128; i++) {
    const a = ((i + 0.5) * PI) / 64 - PI
    const cut = Math.abs(a + PI / 8) < 0.087
    at(a, 30, cut ? 9.22 : 5.64, 1.51, cut ? 4.18 : 11.3, 1, 0x222836)
    if (cut) at(a, 30, 2.03, 1.51, 4.06, 1, 0x222836)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geometry.computeVertexNormals()
  const slab = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  slab.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 slabP;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n slabP=position;')
    s.fragmentShader =
      'varying vec3 slabP;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
  #include <color_fragment>
  float nearWeight=1.-smoothstep(2.,12.,length(cameraPosition-slabP));
  vec3 hash=fract(floor(slabP*95.)*vec3(.1031,.1030,.0973));
  hash+=dot(hash,hash.yxz+33.33);
  float fine=fract((hash.x+hash.y)*hash.z)-.5;
  float bounce=exp(-abs(slabP.x+.05*slabP.z)*.16);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.89,1.24),bounce);
  diffuseColor.rgb*=1.+nearWeight*(.089*fine+.029*sin(slabP.z*2.5));
  `,
      )
  }
  scene.add(new T.Mesh(geometry, slab))
  const glass = new T.BufferGeometry()
  glass.setAttribute('position', new T.Float32BufferAttribute(sheet, 3))
  glass.computeVertexNormals()
  const windowPane = new T.MeshLambertMaterial({
    color: 0x87b6db,
    transparent: true,
    opacity: 0.132,
    depthWrite: false,
    side: T.DoubleSide,
  })
  windowPane.forceSinglePass = true
  scene.add(new T.Mesh(glass, windowPane))
  // One draw for the closed reverse of the G1 portal after unloading the corridor.
  const shut = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), 7)
  let part = 0
  function plate(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    shut.setMatrixAt(part, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z))
    shut.setColorAt(part++, new T.Color(tint))
  }
  plate(0, 0, 0, 3.16, 2.4, 0.12, 0x141926)
  for (const side of [-1, 1]) {
    plate(0.54 * side, -0.07, -0.088, 1.05, 2.19, 0.07, 0x2e3848)
    plate(0.54 * side, 0.423, -0.131, 0.238, 0.528, 0.03, 0x857054)
    plate(0.54 * side, -0.19, -0.16, 0.79, 0.06, 0.072, 0xa7a29a)
  }
  const loc = point(gates[0].a, door + 0.114, deck + 1.17)
  shut.rotation.y = gates[0].a
  shut.position.set(loc.x, loc.y, loc.z)
  scene.add(shut)
  return { tableSeats, shut }
}
