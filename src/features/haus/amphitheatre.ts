import { arenaLights } from './arenaLights'
import * as T from 'three'
import { seats, type LightCue, type StageOptions } from './arenaSeats'

const pi = Math.PI
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
type Pt = T.Vector3
type Batch = { transforms: T.Matrix4[]; colors: T.Color[] }
const black = 0x15191f,
  silver = 0x6e7378,
  concrete = 0x40464c
export function bowl(scene: T.Scene, localVideo: () => HTMLVideoElement | null) {
  const cube = new T.BoxGeometry(),
    bulb = new T.PlaneGeometry(1, 1),
    rod = new T.CylinderGeometry(1, 1, 1, 5, 1, true)
  const solid = new T.MeshLambertMaterial(),
    luminous = new T.MeshBasicMaterial({ toneMapped: false })
  // Bake low-frequency spill and occlusion at the vertices of existing instances.
  // The colour still runs through the same light rig and blackout envelope.
  function wash(material: T.MeshLambertMaterial, chair = false) {
    material.customProgramCacheKey = () => (chair ? 'arena-chair' : 'arena-house')
    material.onBeforeCompile = (shader) => {
      const tint = chair
        ? `
        float shade=.65+.35*clamp(position.y*1.55,0.,1.);
        vColor.rgb*=shade*(.97+.13*sin(house.x*.41+house.z*.64));
        vColor.rgb+=vec3(.016,.019,.025)*smoothstep(.73,.82,position.y);
      `
        : `
        float shade=.91+.09*sin(house.x*.47+house.y*.24)*cos(house.z*.73);
        vColor.rgb*=shade;
        float top=smoothstep(10.5,22.,house.y);
        vColor.rgb*=mix(vec3(1.),vec3(.92,.97,1.18),top);
      `
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        `
        #include <color_vertex>
        vec3 house=(instanceMatrix*vec4(position,1.)).xyz;
        float wash=clamp(.7-.037*house.z,0.,1.)*smoothstep(6.,17.,abs(house.x));
        vColor.rgb*=mix(vec3(1.),vec3(.68,.88,1.44),wash);
        ${tint}
      `,
      )
    }
  }
  wash(solid)
  const batches = new Map<T.Material, Map<T.BufferGeometry, Batch>>()
  const batch = (
    geo: T.BufferGeometry,
    mat: T.Material,
    pt: Pt,
    size: Pt,
    tone: number | string,
    rot: T.Quaternion,
  ) => {
    if (!batches.has(mat)) batches.set(mat, new Map())
    const store = batches.get(mat)!
    if (!store.has(geo)) store.set(geo, { transforms: [], colors: [] })
    const mesh = store.get(geo)!
    mesh.transforms.push(new T.Matrix4().compose(pt, rot, size))
    mesh.colors.push(new T.Color(tone))
  }
  const rotation = (yaw = 0) => new T.Quaternion().setFromAxisAngle(v(0, 1, 0), yaw)
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    a = 0,
    lit = false,
  ) {
    batch(cube, lit ? luminous : solid, v(x, y, z), v(w, h, d), col, rotation(a))
  }
  function tube(a: Pt, b: Pt, r: number, c = silver, lit = false) {
    const d = b.clone().sub(a)
    batch(
      rod,
      lit ? luminous : solid,
      a.clone().lerp(b, 0.5),
      v(r, d.length(), r),
      c,
      new T.Quaternion().setFromUnitVectors(v(0, 1, 0), d.normalize()),
    )
  }
  function arc(r: number, y: number, a: number) {
    return v(Math.sin(a) * r, y, Math.cos(a) * r)
  }
  function band(r: number, y: number, h: number, depth: number, c: number, span = pi, n = 96, lit = false) {
    const w = 2 * r * Math.tan(span / n) + 0.024
    for (let i = 0; i < n; i++) {
      const a = ((2 * i + 1) * span) / n - span,
        p = arc(r, y, a)
      box(p.x, y, p.z, w, h, depth, c, a, lit)
    }
  }
  let seed = 171
  function pick() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  // A cool indirect dome and one directional key. No shadow maps or bloom pass.
  const lights = arenaLights(scene, localVideo)
  const sky = new T.Color(0x0a1328),
    fog = new T.FogExp2(0x202c59, 0.0137)
  scene.background = sky
  scene.fog = fog
  const hemi = new T.HemisphereLight(0xe5edff, 0x98a7d0, 1.35),
    key = new T.DirectionalLight(0xd4ddff, 1.65)
  key.position.set(-10, 17, 7)
  scene.add(hemi, key)
  const steel = 0xaeb6c3,
    edge = 0xb2cdff
  const pitch = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    c: number,
    yaw = 0,
  ) => {
    batch(
      cube,
      solid,
      v(x, y, z),
      v(w, h, d),
      c,
      new T.Quaternion().setFromEuler(new T.Euler(r, yaw, 0, 'YXZ')),
    )
  }
  box(0, -0.19, 0, 65, 0.36, 65, 0x646269)
  const arcRange = pi * 0.703
  band(30, 5.64, 11.3, 1, 0x222836)
  // This end stays curved. Straight banks on the flanks leave a level
  // promenade under the upper stand and a flat aisle beside the floor.
  const rear = 1.11
  for (let i = 0; i < 13; i++) {
    band(18.45 + 0.055 * i, 0.16 + i * 0.246, 0.243, 0.85, 0x202635, rear, 26)
    band(18.01 + 0.055 * i, 0.25 + i * 0.246, 0.047, 0.06, 0x98a0b7, rear, 26)
  }
  band(19.14, 3.32, 0.44, 0.64, 0xb5bdcc, rear, 26)
  band(19.02, 3.59, 0.045, 0.25, steel, rear, 26)
  band(19.11, 4.31, 0.045, 0.075, silver, rear, 26)
  for (let i = -24; i <= 24; i++)
    tube(arc(19.11, 3.46, (i * rear) / 24), arc(19.11, 4.31, (i * rear) / 24), 0.024)

  // The two long sides are closed banks. The only change in level at the
  // floor is along the stage wings, parallel to the wall, never up to tier 2.
  function sideStand(side: number) {
    const part = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
      box(side * x, y, z, w, h, d, c)
    const pt = (x: number, y: number, z: number) => v(side * x, y, z)
    const alloy = 0xb0b8cc,
      frame = 0x444d61,
      inner = 16.24,
      start = -11.65, // front edge of the main stage
      end = 8.65,
      length = end - start,
      middle = (start + end) / 2

    // A continuous folded stand behind the wing, including the two former
    // stair openings. The upper concourse and its guardrail stay on level 2.
    const bays = 5,
      bay = length / bays
    part(inner + 0.87, 1.67, middle, 0.31, 3.36, length, black)
    part(inner + 1.7, 3.41, middle, 3.52, 0.26, length, 0x939aaf)
    part(inner - 0.073, 3.48, middle, 0.105, 0.16, length, 0xcdd0d4)
    part(inner - 0.03, 0.087, middle, 0.15, 0.174, length, 0x151928)
    part(inner - 1.45, -0.004, middle, 2.9, 0.015, length, 0x656871)
    part(inner, 1.67, end - 0.26, 0.88, 3.34, 0.64, frame)
    for (let j = 0; j <= bays; j++) {
      const z = start + j * bay
      part(inner + 0.115, 1.67, z, 0.31, 3.34, 0.049, 0x343b4a)
      if (j === bays) break
      for (let i = 0; i < 17; i++) {
        const x = inner + 0.012 * i,
          y = 0.125 + i * 0.196
        part(x + 0.24, y, z + bay / 2, 0.48, 0.191, bay - 0.035, i % 3 === 0 ? 0x191e2b : 0x232736)
        part(x - 0.021, y + 0.074, z + bay / 2, 0.071, 0.045, bay - 0.012, alloy)
      }
    }
    const rail = inner + 0.095
    for (const h of [3.91, 4.36]) tube(pt(rail, h, start), pt(rail, h, end), 0.033, steel)
    for (let i = 0; i <= 21; i++) {
      const z = start + (i * length) / 21
      tube(pt(rail, 3.54, z), pt(rail, 4.36, z), 0.024, frame)
    }

    // A thin cap, clamps and gasket pick up the light along the clear guard.
    part(rail - 0.037, 4.306, middle, 0.014, 0.018, length, 0x9fc5db)
    part(rail - 0.037, 3.623, middle, 0.022, 0.042, length, 0x2b3f54)
    for (let j = 0; j < 21; j++) {
      const z = start + ((j + 0.5) * length) / 21
      part(rail - 0.036, 3.69, z, 0.032, 0.094, 0.062, 0xb6b6be)
      if (j % 3 === 0) part(rail - 0.026, 3.97, z, 0.016, 0.672, 0.014, 0x8baaba)
    }
    // Main stage -> short flight -> flat black side deck -> floor.
    // Keep the outer chair row and the clear aisle on its audience side.
    const stageY = 1.71,
      deckY = 0.86,
      x = 15.18,
      width = 1.82,
      face = x - width / 2,
      going = 0.32,
      first = start + 3 * going,
      last = first + 9.72,
      center = (first + last) / 2,
      span = last - first
    function flight(z0: number, high: number, low: number, steps: number) {
      const rise = (high - low) / (steps + 1)
      for (let j = 0; j < steps; j++) {
        const top = high - (j + 1) * rise,
          z = z0 + (j + 0.5) * going
        part(x, (top + low - 0.034) / 2, z, width, top - low - 0.034, going, 0x10131d)
        part(x, top - 0.017, z, width + 0.018, 0.034, going, 0x30374b)
        part(x, top - 0.012, z + going / 2, width + 0.02, 0.025, 0.035, 0x929cb1)
      }
      for (const sign of [-1, 1]) {
        const w = going * steps
        pitch(
          side * (x + sign * (width / 2 - 0.023)),
          (high + low) / 2 - 0.06,
          z0 + w / 2,
          0.069,
          0.147,
          Math.hypot(w, rise * steps),
          Math.atan2(rise, going),
          0x292e40,
        )
      }
    }
    // Bridge the lip of the existing illuminated stage and give the last
    // floor tread a flush rubber landing, without extending into the aisle.
    part(x, stageY - 0.036, start - 0.09, width, 0.072, 0.18, 0x242b41)
    flight(start, stageY, deckY, 3)
    flight(last, deckY, 0, 4)
    part(x, 0.004, last + 4 * going + 0.15, width, 0.014, 0.3, 0x333949)
    part(x, deckY / 2, (start + first) / 2, width, deckY, first - start, 0x10131d)
    part(x, deckY - 0.042, center, width, 0.084, span, 0x272d42)
    part(x, 0.362, center, width - 0.15, 0.744, span, 0x090d16)
    for (const sign of [-1, 1]) {
      const z = center + sign * (span / 2 - 0.09)
      part(x, deckY + 0.002, z, width - 0.15, 0.005, 0.048, alloy)
      part(x, 0.394, center + sign * (span / 2 - 0.024), width, 0.788, 0.048, black)
      part(x + sign * (width / 2 - 0.074), deckY + 0.002, center, 0.048, 0.005, span - 0.175, alloy)
      part(x + sign * (width / 2 - 0.025), deckY - 0.075, center, 0.058, 0.043, span, 0x6d758b)
    }
    // Modular touring fascia with recessed handles, latches and corner plates.
    const panels = 9,
      panel = span / panels
    for (let j = 0; j < panels; j++) {
      const z = first + (j + 0.5) * panel
      part(face + 0.042, 0.42, z, 0.084, 0.7, panel - 0.012, j % 2 ? 0x10141e : 0x131622)
      part(face - 0.003, 0.445, z, 0.017, 0.115, 0.215, 0x080b11)
      part(face - 0.014, 0.47, z, 0.019, 0.025, 0.157, 0x666f83)
      for (const dir of [-1, 1]) {
        const at = z + dir * (panel / 2 - 0.053)
        part(face - 0.004, 0.428, at, 0.012, 0.67, 0.019, 0x2c3242)
        part(face - 0.012, 0.706, at, 0.024, 0.063, 0.072, 0xa7acb5)
        part(face - 0.012, 0.129, at, 0.024, 0.066, 0.078, 0x657080)
        part(face - 0.008, 0.393, at, 0.019, 0.057, 0.059, 0x626a7b)
      }
    }
  }
  sideStand(-1)
  sideStand(1)
  for (let row = 0; row < 10; row++)
    band(19.85 + row * 0.84, 3.35 + row * 0.45, 0.49, 0.91, row % 2 ? 0x343a48 : concrete, arcRange, 60)
  band(28.3, 8.4, 1.2, 0.72, 0x555966, arcRange, 48)
  band(28.7, 10.89, 0.52, 1.56, 0xaeb2bd)
  band(28.22, 11.28, 0.29, 0.31, 0x757e92)
  // Jangchung's published seating plan groups lettered bays around eight
  // concourse gates. Gates 4 and 5 fall behind the end-stage masking.
  const gates = Array.from({ length: 8 }, (_, i) => ((i + 0.5) * pi) / 4 - pi)
  for (const [gateIndex, a] of gates.entries()) {
    const axis = rotation(a)
    const at = (x: number, y: number, r: number) => v(x, y, r).applyQuaternion(axis)
    const part = (
      x: number,
      y: number,
      r: number,
      w: number,
      h: number,
      d: number,
      col: number,
      lit = false,
    ) => {
      const p = at(x, y, r)
      box(p.x, y, p.z, w, h, d, col, a, lit)
    }
    part(0, 5.14, 20.57, 2.47, 2.49, 1.32, 0x404757)
    part(0, 6.46, 20.55, 2.44, 0.055, 1.42, 0x212937)
    for (const x of [-1.2, 1.2]) {
      part(x, 6.74, 20.55, 0.038, 0.038, 1.41, steel)
      part(x, 6.62, 20.1, 0.034, 0.263, 0.034, steel)
    }
    part(0, 5.07, 19.85, 2.07, 2.52, 0.17, 0x080a14)
    part(0, 6.06, 19.74, 2.03, 0.47, 0.09, 0xc09552, true)
    // Recessed lintel, number and side returns, read from inside the bowl.
    const gate = [4, 3, 2, 1, 8, 7, 6, 5][gateIndex]
    const segments = ['', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg']
    for (const [key, x, y] of [
      ['a', 0, 1],
      ['g', 0, 0],
      ['d', 0, -1],
      ['b', 1, 0.5],
      ['c', 1, -0.5],
      ['e', -1, -0.5],
      ['f', -1, 0.5],
    ] as const) {
      if (segments[gate].includes(key))
        part(-0.063 * x, 6.06 + 0.13 * y, 19.68, x ? 0.031 : 0.151, x ? 0.136 : 0.034, 0.015, 0x141725)
    }
    part(0, 5.69, 19.75, 1.91, 0.087, 0.12, 0x2b313d)
    part(0, 4.18, 19.675, 1.94, 0.038, 0.069, 0x939aae)
    for (const side of [-1, 1]) {
      part(side * 0.953, 4.92, 19.68, 0.095, 1.75, 0.24, 0x1f2431)
      part(side * 0.823, 4.42, 19.54, 0.046, 0.41, 0.029, 0xf7e1a1, true)
      part(side * 0.776, 6.059, 19.67, 0.204, 0.043, 0.02, 0x202738)
    }
    part(0, 5.83, 19.67, 0.37, 0.15, 0.04, 0x66ffcd, true)
    part(0, 5.82, 19.645, 0.076, 0.11, 0.018, 0xffffff, true)
    part(0, 3.85, 19.09, 2.45, 0.32, 1.49, 0xb8c2ca)
    part(0, 4.52, 18.38, 2.32, 0.04, 0.04, steel)
    for (const s of [-1, 1]) {
      part(1.09 * s, 5.05, 19.65, 0.15, 2.68, 0.29, 0x787d8e)
      part(s * 1.1, 4.26, 18.36, 0.052, 0.56, 0.045, steel)
      tube(at(s * 1.18, 4.31, 18.44), at(s * 1.18, 4.61, 20.1), 0.027)
      tube(at(s * 1.17, 4.51, 19.45), at(s * 1.18, 6.67, 23.35), 0.031)
    }
  }
  for (let block = -8; block < 8; block++) {
    for (let k = 0; k < 2; k++) {
      const b = ((block + 0.5) * pi) / 8 + (k * pi) / 16
      const p = arc(28.53, 9.4, b)
      box(p.x, p.y, p.z, 0.45, 2.85, 0.65, 0xafb3bd, b)
      for (const s of [-1, 1]) tube(arc(28.48, 10.04, b), arc(28.48, 10.84, b + s * 0.033), 0.19, 0xb4bcc8)
      const l = arc(28.42, 9.12, b + 0.095)
      box(l.x, l.y, l.z, 0.16, 0.16, 0.14, 0xfff5d8, b, true)
    }
    if (Math.abs((block * pi) / 8) > arcRange) continue
    for (let j = 0; j < 20; j++) {
      const b = (block * pi) / 8,
        p = arc(19.62 + j * 0.42, 3.61 + j * 0.225, b)
      box(p.x, p.y, p.z, 1, 0.24, 0.45, 0x9399a7, b)
    }
  }
  // A suspended, faceted steel hub and the handrails at its access ring.
  band(4.85, 23.46, 0.72, 0.29, 0x454d5f, pi, 48)
  band(4.99, 23.88, 0.062, 0.065, steel, pi, 48)
  band(3.78, 23.33, 0.13, 1.96, 0x343946, pi, 48)
  for (let i = 0; i < 24; i++) {
    tube(arc(4.79, 23.23, (i * pi) / 12), arc(2.71, 23.23, (i * pi) / 12), 0.062, steel)
    tube(arc(2.71, 23.23, (i * pi) / 12), arc(2.71, 23.23, ((i + 1) * pi) / 12), 0.047, steel)
  }
  // Curved truss chords, radial braces and circular maintenance rails.
  const roof = (t: number, a: number, h = 0) => arc(31.6 * Math.sin(t), 10.51 + 13.54 * Math.cos(t) + h, a)
  // Bake the blue bounce and highlights into the frame's instance colours.
  // Keep the house lights and the fade to black common to all the steel.
  const chord = 0xc2d2f5
  for (let i = 0; i < 48; i++) {
    const a = (i * pi) / 24,
      b = a + pi / 24
    for (let j = 1; j <= 10; j++) {
      const t = (j * pi) / 20,
        u = t + pi / 20
      const node = roof(t, a)
      const distance = Math.hypot(Math.abs(node.x) - 4.73, node.z - 5.57)
      const highlight = distance < 5 ? 0xe4edff : distance < 10 ? 0xd1e1ff : chord
      tube(node, roof(t, b), j % 2 ? 0.057 : 0.085, highlight)
      if (j >= 10) continue
      tube(roof(t, a), roof(u, a), 0.096, i % 4 ? 0x97a9d0 : 0xc4d6f8)
      if (i % 2 === 0) {
        tube(roof(t, a, -0.61), roof(u, a, -0.61), 0.052, 0xa1b4dd)
        tube(node, roof((u + t) / 2, a, -0.61), 0.055, highlight)
        tube(roof((u + t) / 2, a, -0.61), roof(u, a), 0.055, chord)
      } else tube(roof(t, a), roof(u, b), 0.041, 0x9cafd6)
    }
    tube(roof(pi * 0.35, a, -1.14), roof(pi * 0.35, b, -1.14), 0.1, chord)
    tube(roof(pi * 0.35, a, -1.14), roof(pi * 0.35, a), 0.04, steel)
  }
  function truss(x1: number, z1: number, x2: number, z2: number, y: number, height: number, c: number) {
    const at = (f: number, dy: number) => v(x1 + (x2 - x1) * f, y + dy, z1 + (z2 - z1) * f)
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.91)
    tube(at(0, 0), at(1, 0), 0.07, c)
    tube(at(0, height), at(1, height), 0.062, c)
    for (let i = 0; i < n; i++) {
      tube(at(i / n, 0), at((i + 0.5) / n, height), 0.034, c)
      tube(at((i + 0.5) / n, height), at((i + 1) / n, 0), 0.034, c)
    }
  }
  // Suspended grated service walkways. Longitudinal rails, cable trays,
  // hangers and sections across the dome, seen edge-on from B2.
  function bridge(z: number, y: number, half: number) {
    for (const side of [-1, 1]) {
      const depth = z + side * 0.88
      box(0, y, depth, 2 * half, 0.22, 0.11, steel)
      for (const h of [0.61, 1.08]) tube(v(-half, y + h, depth), v(half, y + h, depth), 0.041, steel)
      for (let x = -half; x <= half; x += 1.43) {
        tube(v(x, y, depth), v(x, y + 1.08, depth), 0.038, steel)
        if (Math.round((x + half) / 1.43) % 5 === 0) tube(v(x, y, depth), v(x, 23.1, depth), 0.027, 0x424859)
      }
    }
    for (let x = -half; x < half; x += 0.24) box(x, y, z, 0.156, 0.094, 1.74, 0x606777)
    box(0, y + 0.16, z - 0.2, 2 * half, 0.1, 0.42, 0x282b38)
  }
  // Reuse the same instanced beams and treads for a wider, closer crosswalk.
  // The rails stop at the junctions with the perpendicular service aisle.
  const deck = 18.93,
    enamel = 0xfffdf4
  function rail(a: Pt, b: Pt, bays: number) {
    for (const h of [0.59, 1.15])
      tube(v(a.x, deck + h, a.z), v(b.x, deck + h, b.z), h < 1 ? 0.048 : 0.065, enamel)
    for (let i = 0; i <= bays; i++) {
      const post = a.clone().lerp(b, i / bays)
      tube(post, v(post.x, deck + 1.15, post.z), 0.052, enamel)
    }
  }
  const left = -9.33,
    right = -1.22,
    back = 5.74,
    front = 8.38
  const crossX = -4.55,
    width = 2.3
  const atDeck = (x: number, z: number) => v(x, deck, z)
  function suspension(x: number, z: number) {
    const ceiling = 10.51 + 13.54 * Math.sqrt(1 - (x * x + z * z) / (31.6 * 31.6))
    tube(atDeck(x, z), v(x, ceiling, z), 0.042, 0x3b4257)
  }
  const spacing = (right - left) / 40
  for (let i = 0; i < 40; i++)
    box(
      left + (i + 0.5) * spacing,
      deck,
      (back + front) / 2,
      spacing * 0.72,
      0.105,
      front - back,
      i % 5 === 0 ? 0x8c96a8 : 0x75829e,
    )
  for (const z of [back, front]) {
    box((left + right) / 2, deck, z, right - left, 0.24, 0.135, enamel)
    rail(atDeck(left, z), atDeck(crossX - width / 2, z), 3)
    rail(atDeck(crossX + width / 2, z), atDeck(right, z), 3)
    for (const x of [left, right, crossX - width / 2, crossX + width / 2]) suspension(x, z)
  }
  box((left + right) / 2, deck - 0.07, 7.06, right - left, 0.13, 0.13, 0x434d62)
  for (const x of [left, right]) rail(atDeck(x, back), atDeck(x, front), 2)
  for (const [start, end, count] of [
    [0.87, back, 31],
    [front, 16.1, 39],
  ]) {
    const stride = (end - start) / count
    for (let i = 0; i < count; i++)
      box(crossX, deck, start + (i + 0.5) * stride, width, 0.133, stride * 0.8, 0x626d84)
    for (const x of [crossX - width / 2, crossX + width / 2]) {
      rail(atDeck(x, start), atDeck(x, end), 5)
      tube(atDeck(x, start), atDeck(x, end), 0.098, enamel)
      suspension(x, start === front ? end : start)
    }
  }
  bridge(-5.45, 17.05, 18)
  bridge(-14.62, 14.7, 16)
  truss(-13.18, -5.32, 1.63, 2.85, 16.17, 0.92, 0xb9c2d3)
  truss(1.63, 2.85, 14.0, -4.57, 16.17, 0.92, 0xb9c2d3)
  truss(-7.2, 5.4, 7.2, 5.4, 18.21, 0.46, 0x50586b)
  for (const side of [-1, 1]) {
    truss(8 * side, -14.4, 9.95 * side, 6.22, 15.42, 0.9, 0x4f596e)
  }
  function steps(x: number, z1: number, z2: number, y1: number, y2: number, n: number) {
    const d = (z2 - z1) / n
    for (let i = 0; i < n; i++) {
      box(x, y1 + ((i + 0.5) / n) * (y2 - y1), z1 + (i + 0.5) * d, 1.42, 0.08, d * 0.9, 0x8995af)
    }
    for (const sign of [-1, 1])
      for (const h of [0, 1.06])
        tube(v(x + sign * 0.71, y1 + h, z1), v(x + sign * 0.71, y2 + h, z2), 0.053, enamel)
  }
  steps(crossX, -1.36, 0.87, 23.33, deck, 15)
  steps(15.17, -13.74, -6.33, 14.7, 17.05, 25)
  // Rigging beams, rail ends and hang points.
  for (const z of [back, front]) {
    box((right + left) / 2, deck - 0.15, z, right - left, 0.075, 0.205, 0x64718a)
    for (const x of [left, right]) box(x, deck + 0.05, z, 0.215, 0.46, 0.21, 0x868d9c)
  }
  for (const x of [left, right]) box(x, deck, 7.06, 0.135, 0.21, front - back, enamel)
  for (const h of [0.12, 0.6, 1.15]) box(crossX, deck + h, 16.1, width, 0.083, 0.08, enamel)
  for (const x of [-7.15, 7.15]) box(x, 20.73, 5.4, 0.062, 4.93, 0.062, 0x384050)
  for (const side of [-1, 1]) {
    const center = side * 4.28
    for (const z of [-3.6, -2.28]) box(center, 19.75, z, 4.74, 0.09, 0.09, 0x919bad)
    for (const x of [center - 2.37, center + 2.37]) box(x, 19.75, -2.94, 0.09, 0.09, 1.41, 0x919bad)
    box(center, 19.65, -2.94, 4.74, 0.16, 0.2, 0x2d3542)
  }
  // Curved line arrays. Each enclosure is aimed along the arc, with a
  // recessed grille, two side rails and a small gap to the next cabinet.
  // Keep both upper hang points fixed and scale the suspended cabinets down by 30%.
  function hang(x: number, y: number, z: number, base: number, yaw: number, count: number, upper = false) {
    const size = base * (upper ? 1.5 * 0.7 : 1)
    const trim = upper ? 0x1d2029 : 0x272a35
    const axis = rotation(yaw)
    const point = (dx: number, dy: number, dz: number) =>
      v(dx, dy, dz)
        .multiplyScalar(size)
        .applyQuaternion(axis)
        .add(v(x, y, z))
    for (const s of [-1, 1]) {
      const anchor = point(0.52 * s, 3.57, -0.31)
      if (upper) anchor.y = 23.33
      tube(point(0.52 * s, upper ? 0.06 : 0.2, 0), anchor, 0.025, 0x282a30)
    }
    box(x, y + 0.02, z, 1.46 * size, upper ? 0.098 : 0.14, 0.94 * size, 0x11141b, yaw)
    let cy = 0,
      cz = 0
    for (let j = 0; j < count; j++) {
      const bend = upper ? 1.42 * (j / (count - 1)) ** 1.73 : 1.26 * (j / (count - 1)) ** 2
      const rot = new T.Quaternion().setFromEuler(new T.Euler(bend, yaw, 0, 'YXZ'))
      const p = point(0, cy - 0.175 * Math.cos(bend), cz - 0.175 * Math.sin(bend))
      const panel = (dx: number, dz: number, w: number, h: number, d: number, c: number) => {
        const middle = p.clone().add(v(dx, 0, dz).multiplyScalar(size).applyQuaternion(rot))
        batch(cube, solid, middle, v(w, h, d).multiplyScalar(size), c, rot)
      }
      panel(0, 0, 1.27, 0.341, 0.81, 0x11151d)
      panel(0, 0.417, 1.19, 0.305, 0.033, 0x040509)
      panel(0.625, 0, 0.049, 0.29, 0.73, trim)
      panel(-0.625, 0, 0.049, 0.29, 0.73, trim)
      // Fasteners on the front line arrays, keeping the original scale.
      if (upper && j % 2 === 0)
        for (const side of [-1, 1]) panel(0.593 * side, 0.432, 0.029, 0.147, 0.018, 0x434956)
      cy -= 0.35 * Math.cos(bend)
      cz -= 0.35 * Math.sin(bend)
    }
  }
  for (const s of [-1, 1]) {
    hang(5.48 * s, 19.52, -2.74, 1, s * 1.19, 15, true)
    hang(3.08 * s, 19.46, -3.26, 0.77, -s * 0.18, 12, true)
    hang(8.16 * s, 14.33, -11.66, 0.89, -s * 0.06, 17)
  }
  // Low splay truss and the lighting cans beneath the rig.
  for (let i = -10; i <= 10; i++) {
    const x = i * 1.35
    box(x, 14.2, -7.3, 0.098, 1.45, 0.12, 0x131722)
    pitch(x, 13.54, -7.23, 0.35, 0.52, 0.43, -0.37, black)
    pitch(x, 13.43, -7.013, 0.228, 0.225, 0.181, -0.37, 0x354057)
  }
  truss(-14.5, -7.3, 14.5, -7.3, 14.48, 0.44, 0x31384b)
  // Main riser, square thrust, sloping bridge and light strips.
  box(0, 5.29, -17.62, 34, 10.65, 0.78, 0x080a0e)
  box(0, 0.806, -14.74, 32.5, 1.675, 6.18, 0x13151e)
  box(0, 1.71, -11.626, 32.46, 0.036, 0.045, edge, 0, true)
  box(0, 0.516, -2, 8.6, 1.065, 8.6, 0x0d1019)
  box(0, 0.145, -8.98, 3.32, 0.28, 5.42, 0x131826)
  pitch(0, 0.838, -9.04, 3.46, 1.11, 5.416, Math.atan2(0.6, 5.35), 0x121625)
  for (const s of [-1, 1]) {
    tube(v(1.73 * s, 1.71, -11.65), v(1.73 * s, 1.108, -6.3), 0.026, edge, true)
    box(s * 4.3, 1.107, -2, 0.045, 0.043, 8.64, edge, 0, true)
    box(s * 3.02, 1.107, -6.3, 2.56, 0.043, 0.045, edge, 0, true)
    box(s * 4.3, 0.89, -2, 0.04, 0.04, 8.6, 0x4a5165)
    box(s * 11.97, 5.97, -15.53, 8.63, 4.91, 0.73, 0x10121c, -s * 0.15)
    box(s * 11.97, 2.53, -14.97, 8.49, 1.48, 0.63, 0x0038f0, -s * 0.15, true)
    box(s * 11.97, 9.38, -15.14, 8.45, 1.52, 0.39, 0x0028da, -s * 0.15, true)
    for (let i = 0; i < 9; i++) {
      box(s * (7.35 + 0.048 * (i % 2)), 2.16 + i * 1.038, -15.69, 0.12, 1.03, 0.61, black)
      tube(v(s * 7.31, 1.66 + i * 1.04, -15.34), v(s * 7.31, 2.69 + i * 1.04, -15.93), 0.055, 0x515770)
    }
    for (let i = 0; i < 7; i++)
      box(s * 2.55, 0.121 + i * 0.233, -10.21 - i * 0.219, 1.05, 0.24, 0.264, 0x242b41)
    for (let i = 0; i < 6; i++) {
      box(s * (1.1 + 2.15 * i), 1.723, -13.14, 0.022, 0.01, 2.86, 0x77859b)
      box(s * (2.14 + 2.15 * i), 1.723, -14.56, 2.09, 0.01, 0.022, 0x77859b)
    }
    for (const z of [-5.78, 1.91]) {
      const x = s * 3.45
      pitch(x, 1.27, z, 0.76, 0.32, 0.43, -0.42, 0x10131a, -s * 0.35)
      pitch(x, 1.345, z - 0.2, 0.69, 0.25, 0.045, -0.42, 0x05070b, -s * 0.35)
      box(x, 1.39, z + 0.193, 0.19, 0.032, 0.018, 0x9599a9)
    }
    for (let i = 0; i < 4; i++) {
      box(4.31 * s, 0.65, 0.96 - i * 1.89, 0.026, 0.1, 0.21, 0x686b75)
      box(4.27 * s, 0.31, 0.63 - i * 1.79, 0.082, 0.57, 0.089, 0x262931)
    }
    for (let i = 0; i < 7; i++) {
      const p = v(5.11 * s, 0.83, -6.72 + 1.64 * i)
      tube(p, v(p.x, 0, p.z), 0.032, black)
      if (i < 6) tube(p, v(p.x, p.y, p.z + 1.64), 0.017, black)
    }
    tube(v(5.11 * s, 0.83, 3.12), v(0, 0.83, 3.12), 0.022, black)
    for (let k = 1; k < 4; k++) tube(v(1.41 * s * k, 0.83, 3.12), v(1.41 * s * k, 0, 3.12), 0.028, black)
  }
  box(0, 1.11, 2.3, 8.6, 0.043, 0.045, edge, 0, true)
  for (let j = -4; j <= 4; j++) box(j, 0.852, 2.31, 0.161, 0.074, 0.028, 0x858c9a)
  for (let j = -1; j <= 1; j++)
    truss(-16, -12.1 + j * 1.65, 16, -12.1 + j * 1.65, 11.64 + 0.46 * j, 0.63, j ? 0x4a5164 : steel)
  const glow = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: lights.uniforms,
    vertexShader: `varying vec2 coord;varying vec3 tint;
   void main(){
    coord=uv-.5;tint=instanceColor;
    vec4 p=viewMatrix*instanceMatrix[3];
    p.xy+=coord*length(instanceMatrix[0].xyz);
    gl_Position=projectionMatrix*p;
   }`,
    fragmentShader: `varying vec2 coord;varying vec3 tint;
   uniform float base,live,beat;uniform vec3 hue;
   void main(){
     float r=dot(coord,coord);
     float flare=.125*exp(-16.*r)+.48*exp(-98.*r)+1.28*exp(-810.*r);
     gl_FragColor=vec4((tint*base+mix(tint,hue,.51)*live*(.41+.46*beat)),flare);
   }`,
  })
  function pin(x: number, y: number, z: number, color: number, sz: number) {
    box(x, y + 0.14, z - 0.22, 0.39, 0.41, 0.4, black)
    box(x, y, z, 0.26, 0.168, 0.036, color, 0, true)
    batch(bulb, glow, v(x - 0.23, y, z + 0.32), v(sz, sz, 1), color, rotation())
  }
  for (let i = -10; i <= 10; i++) {
    pin(i * 1.49, 11.03, -11.66, 0xfffcec, 4.6)
    if (i % 2 === 0) pin(i * 1.49, 10.39, -13.08, 0x073fff, 6.8)
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) pin(s * (8.3 + k * 1.39), 2.13, -12.36, 0x1d57ff, 3.41)
    for (let k = 0; k < 3; k++) pin(s * (4.2 + k * 0.53), 18.61, 5.57, 0xfff2d4, 4.92)
  }
  // Large, soft blue pools in the stage haze, no fullscreen pass.
  const mist = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: lights.uniforms,
    vertexShader: `varying vec2 v;varying vec3 tint;
      void main(){v=uv-.5;tint=instanceColor;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;varying vec3 tint;uniform float live,base,energy,flash;uniform vec3 hue;
     void main(){float fall=exp(-dot(v,v)*19.);
      gl_FragColor=vec4(tint*base+hue*live*energy*.44+vec3(.045,.07,.31)*flash,fall*.51);}`,
  })
  for (const sign of [-1, 1]) {
    batch(bulb, mist, v(sign * 9, 9.83, -11.4), v(14, 8, 1), 0x154bdb, rotation())
    batch(bulb, mist, v(sign * 10.54, 2.49, -11.45), v(12, 4.77, 1), 0x004cff, rotation())
    batch(bulb, mist, v(sign * 17, 14.2, -6.9), v(15, 12, 1), 0x204ad3, rotation(-sign * 0.54))
  }
  batch(bulb, mist, v(0, 2.7, -11.5), v(16, 5, 1), 0x075eff, rotation())
  // Each folding chair shares the same low-poly profile. In profile the
  // padded back, a distinct top edge, seat, and two supports form a single mesh.
  function chair() {
    const g = new T.BufferGeometry(),
      points: number[] = []
    function quad(a: number[], b: number[], c: number[], d: number[]) {
      points.push(...a, ...b, ...d, ...b, ...c, ...d)
    }
    const profile = [
      [0.411, -0.2],
      [0.419, 0.134],
      [0.774, 0.184],
      [0.82, 0.211],
      [0.797, 0.265],
      [0.39, 0.185],
    ]
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1],
        b = profile[i]
      quad([-0.216, ...a], [0.216, ...a], [0.216, ...b], [-0.216, ...b])
    }
    for (const x of [-0.179, 0.179])
      quad([x - 0.022, 0, 0.053], [x + 0.022, 0, 0.053], [x + 0.022, 0.41, 0.016], [x - 0.022, 0.41, 0.016])
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.computeVertexNormals()
    return g
  }
  const chairShape = chair(),
    seatSurface = new T.MeshLambertMaterial({ side: T.DoubleSide })
  wash(seatSurface, true)
  const contact = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 uv0;
   void main(){uv0=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 uv0;
   void main(){gl_FragColor=vec4(0.,0.,0.,.77*exp(-dot(uv0,uv0)*9.));}`,
  })
  const horizontal = new T.Quaternion().setFromAxisAngle(v(1, 0, 0), -pi / 2)
  function shadow(x: number, y: number, z: number, w: number, h: number) {
    batch(bulb, contact, v(x, y, z), v(w, h, 1), 0xffffff, horizontal)
  }
  shadow(0, 0.006, -2, 14.8, 13.9)
  shadow(0, 0.006, -10.71, 31, 5)
  for (const x of [-3.45, 3.45]) for (const z of [-5.78, 1.91]) shadow(x, 1.126, z, 1.6, 1.04)
  const crowd: { p: Pt; a: number; seed: number }[] = []
  function wave(p: Pt, a: number) {
    if (seats.some((s) => Math.hypot(p.x - s.eye[0], p.z - s.eye[2]) < 1.35)) return
    crowd.push({ p, a, seed: pick() })
    const up = p.y > 1
    if (!up) shadow(p.x, 0.004, p.z, 0.92, 1.01)
    batch(
      chairShape,
      seatSurface,
      p,
      v(up ? 0.88 : 1, up ? 1.098 : 1, 1),
      up ? (crowd.length % 3 ? 0x858b98 : 0x737988) : 0x343540,
      rotation(a),
    )
  }
  for (let i = -6; i < 6; i++)
    for (let row = 0; row < 10; row++) {
      const n = 15 + Math.floor(row * 0.82)
      for (let k = 0; k < n; k++) {
        const a = ((i + 0.087 + (0.826 * (k + 0.5)) / n) * pi) / 8,
          r = 19.84 + row * 0.84
        if (Math.abs(a) > arcRange || (row < 7 && gates.some((g) => Math.abs(a - g) * r < 1.46))) continue
        const p = arc(r, 3.62 + row * 0.45, a)
        wave(p, a)
      }
    }
  for (let row = 0; row < 27; row++) {
    const z = -10.55 + row * 0.94
    for (let k = -21; k <= 21; k++) {
      const x = k * 0.608
      if (
        Math.abs(x) < 0.75 ||
        Math.abs(k) === 11 ||
        Math.hypot(x, z) > 15.72 ||
        (z < 3.81 && Math.abs(x) < (z < -7.5 ? 3.48 : 5.61)) ||
        Math.abs(z - 6.4) < 0.45
      )
        continue
      wave(v(x, 0, z), Math.atan2(x, z + 14))
    }
  }
  // Distant spectators and glow rings use a pair of camera-facing instanced quads.
  // The three neighbours and first-person hand retain full 3D silhouettes.
  const clock = { value: 0 },
    action = { value: 0 },
    lower = { value: 0 },
    density = { value: 1 },
    still = { value: 0 }
  const brightness = { value: 1 },
    energy = { value: 0 },
    galaxy = { value: 0 }
  const rippleRadius = { value: -99 }
  let lastWave = 0,
    waveAt = -Infinity
  const shader = (lit: boolean) =>
    new T.ShaderMaterial({
      uniforms: { rippleRadius, clock, action, lower, density, still, brightness, energy, galaxy },
      transparent: lit,
      depthWrite: !lit,
      vertexShader: `
    ${lit ? 'varying vec2 stick;' : 'varying vec2 silhouette;varying float seed;varying vec2 reach;'}
    attribute float phase;uniform float rippleRadius,clock,action,lower,density,still,brightness,energy,galaxy;
    varying vec3 colorOut;
    void main(){

      vec3 base=instanceMatrix[3].xyz;
      float d=distance(cameraPosition.xz,base.xz);
      if ((phase>density&&(density<.49||d>7.)) || d<.56){gl_Position=vec4(3.,3.,3.,1.);return;}
      float jump=action==1.?max(0.,sin(clock*5.6+phase*2.))*.18:0.;
      float sway=sin(clock*1.65+phase*5.)*.052;
      float signX=phase>.5?1.:-1.;
      vec3 wrist=instanceMatrix[0].xyz*signX*.27;
      vec2 anchor=mat3(viewMatrix)[0].xy*wrist.x+mat3(viewMatrix)[2].xy*wrist.z;
      float ripple=rippleRadius<0.?0.:1.-smoothstep(.0,4.5,abs(length(base.xz-vec2(0.,-11.7))-rippleRadius+phase*.46));
      vec2 raised=anchor+vec2(0.,.041+phase*.24+.22*ripple);
      vec4 eye=viewMatrix*vec4(base+vec3(sway*(1.-still),0.,0.),1.);
      
      float encore=action==3.?(.5+.5*sin(clock*2.35-d*.48))*.26:0.;
      eye.y+=(jump+encore)*(1.-still)-lower*max(0.,1.-d/5.)*.86;

      ${
        lit
          ? `
      // One camera-facing quad per light. Pivot at the raised hand.
      eye.xy+=raised;eye.z+=.061;
      stick=position.xy*vec2(.53,.59)+vec2(0.,.152);
      float a=sway*6.5*(1.-still)+(phase-.5)*.49;
      if(action==2.)a+=(phase>.5?1.03:-1.03);
      eye.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*stick;
      float glint=.5+.5*sin(phase*63.+clock*(2.4+3.*phase));
      colorOut=instanceColor*(energy*(.10+phase*.33+glint*glint*.87+encore)+ripple*1.55);
      gl_Position=projectionMatrix*eye;`
          : `
      reach=raised;seed=phase;
      silhouette=position.xy*vec2(.696,1.11)-vec2(0.,.223);
      eye.xy+=silhouette;
      colorOut=instanceColor*brightness;
      gl_Position=projectionMatrix*eye;`
      }
    }`,
      fragmentShader: lit
        ? `varying vec2 stick;varying vec3 colorOut;uniform float galaxy,brightness;
    void main(){
      vec2 tip=stick-vec2(0.,.203);
      float shell=min(abs(abs(tip.x+.019)+abs(tip.y)-.058),
                      abs(abs(tip.x-.019)+abs(tip.y)-.058));
      float aa=min(.035,max(.0006,.56*(fwidth(tip.x)+fwidth(tip.y))));
      float ring=1.-smoothstep(.006,.009+aa,shell);
      float grip=max(abs(stick.x)-.014-.021*stick.y,abs(stick.y-.045)-.111);
      float body=1.-smoothstep(-.001,aa*.56,grip);
      float coverage=max(ring,body);
      vec3 graphite=mix(vec3(.012,.014,.022),vec3(.35),step(.139,stick.y));
      float knuckles=length((stick-vec2(0.,.003))/vec2(.035,.039));
      if(knuckles<1.){graphite=vec3(.34,.21,.145)*(1.-.46*knuckles);coverage=1.;}
      float halo=galaxy*exp(-dot(tip,tip)*98.);if(coverage+halo<.016)discard;
      if(length(stick-vec2(.001,.106))<.004)graphite=vec3(.75);
      float core=max(ring,halo*.39);
      gl_FragColor=vec4(mix(graphite*brightness,colorOut*1.28,smoothstep(.001,.39,core)),max(coverage,.45*halo));
      #include <colorspace_fragment>
    }`
        : `varying vec2 silhouette; varying vec3 colorOut; varying float seed; varying vec2 reach;
    uniform float brightness;
    void main(){
      vec2 st=silhouette;
      vec2 hair=st*vec2(6.9-seed,5.6-seed*.4);
      float head=length(hair);
      float shoulder=length(vec2(st.x*4.,max(0.,st.y+.316)*5.4));
      vec2 p=st-vec2(.148*sign(reach.x),-.28);
      vec2 d=reach-vec2(.148*sign(reach.x),-.28);
      float arm=length(p-d*clamp(dot(p,d)/max(.01,dot(d,d)),0.,1.));
      if(head>1.&&shoulder>1.&&arm>.047)discard;
      vec3 col=colorOut*(.88-.39*abs(st.x*3.8)+st.y*.48);
      if(head<1.)col=brightness*(vec3(.009,.008,.014)+vec3(.029,.031,.042)*head*max(hair.y,0.)+seed*.008);
      if(arm<.047&&st.y>.014)col=vec3(.22,.154,.138)*brightness;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
    })
  const cloth = shader(false),
    tips = shader(true)
  for (const { p, a, seed } of crowd) {
    const { x, y, z } = p
    const base = v(x, y + 0.986 + seed * 0.18, z)
    batch(
      bulb,
      cloth,
      base,
      v(1, 1, 1),
      [0x464858, 0x625564, 0x242638, 0x82848d, 0x28282c, 0x44454b][Math.floor(seed * 6)],
      rotation(a),
    )
    batch(
      bulb,
      tips,
      base,
      v(1, 1, 1),
      pick() > 0.83 ? 0xffcfa9 : pick() > 0.36 ? 0xe4ebff : 0x9ebbff,
      rotation(a),
    )
  }
  const randomPhase = new T.InstancedBufferAttribute(new Float32Array(crowd.map((x) => x.seed)), 1)
  for (const [mat, geos] of batches)
    for (const [geo, { transforms, colors }] of geos) {
      const people = mat === cloth || mat === tips
      const shape = people ? geo.clone() : geo
      if (people) shape.setAttribute('phase', randomPhase)
      const mesh = new T.InstancedMesh(shape, mat, transforms.length)
      transforms.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, colors[i])
      })
      if (mat === cloth || mat === tips) mesh.frustumCulled = false
      else mesh.computeBoundingSphere()
      scene.add(mesh)
    }

  const fogTint = new T.Color(0x202c59)
  const roofTint = new T.Color(0xf7f6ff),
    cool = new T.Color(0xb7caff)
  return {
    count: crowd.length,
    dispose: lights.dispose,
    frame(o: StageOptions, t: number, reduced: boolean, low: boolean, c: LightCue, dt: number) {
      lights.frame(o, c, dt, reduced)
      if (o.wave !== lastWave) {
        lastWave = o.wave
        waveAt = o.ripple ? performance.now() : -Infinity
      }
      const elapsed = performance.now() - waveAt
      if (reduced || !o.ripple || o.opened != null || o.arrival != null) waveAt = -Infinity
      rippleRadius.value = Number.isFinite(waveAt) && elapsed < 2850 ? elapsed * 0.016 : -99
      clock.value = reduced ? 0 : t
      action.value = o.mood
      lower.value = Number(o.dim)
      density.value = c.fans ? (low ? 0.76 : 1) : 0.16
      still.value = Number(reduced)
      brightness.value = c.level
      energy.value = c.tip
      galaxy.value = c.glow
      const live = lights.uniforms
      hemi.color.copy(roofTint).lerp(live.hue.value, 0.77 * c.ignite)
      key.color.copy(cool).lerp(live.hue.value, 0.32 * c.ignite)
      hemi.intensity = 1.67 * c.wait + 0.045 * c.sweep + 1.35 * c.ignite * live.energy.value
      key.intensity = 2.3 * c.wait + 0.012 * c.sweep + 0.63 * c.ignite * live.energy.value
      luminous.color.setScalar(c.wait + 0.26 * c.ignite + 0.006 * c.sweep)
      fog.color.copy(fogTint).multiplyScalar(c.level)
      sky.copy(fog.color)
    },
  }
}
