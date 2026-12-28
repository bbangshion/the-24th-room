import { led } from './stageScreen'
import * as T from 'three'
import { seats, type StageOptions } from './arenaSeats'

const pi = Math.PI
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
type Pt = T.Vector3
type Batch = { transforms: T.Matrix4[]; colors: T.Color[] }
const black = 0x15191f,
  silver = 0x6e7378,
  concrete = 0x40464c,
  edge = 0xd7c5a9
export function bowl(scene: T.Scene) {
  const cube = new T.BoxGeometry(),
    bulb = new T.PlaneGeometry(1, 1),
    ball = new T.IcosahedronGeometry(1, 0),
    shoulders = new T.LatheGeometry(
      [new T.Vector2(0.46, -0.5), new T.Vector2(0.5, 0.32), new T.Vector2(0.238, 0.51)],
      7,
    ),
    rod = new T.CylinderGeometry(1, 1, 1, 6)
  // Smooth the silhouettes at close range without multiplying the number
  // of vertices in every tier.
  ball.setAttribute('normal', ball.attributes.position.clone())
  const solid = new T.MeshLambertMaterial(),
    luminous = new T.MeshBasicMaterial({ toneMapped: false })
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
  scene.background = new T.Color(0x10141b)
  scene.fog = new T.FogExp2(0x171b23, 0.013)
  scene.add(new T.HemisphereLight(0xfff6e6, 0x73778a, 1.26))
  const light = new T.DirectionalLight(0xffebdf, 1.66)
  light.position.set(-9, 12, -13)
  scene.add(light)
  box(0, -0.19, 0, 65, 0.36, 65, 0x282d34)
  // The circular stand is separated from the retractable lower seating by a fascia and handrail.
  for (let row = 0; row < 10; row++) {
    band(19.85 + row * 0.84, 3.35 + row * 0.45, 0.49, 0.91, row % 2 ? 0x323842 : concrete, 2.06, 68)
    if (row < 7) band(14.9 + row * 0.69, 0.14 + row * 0.44, 0.48, 0.77, 0x252b34, 1.93, 66)
  }
  band(19.33, 3.23, 0.79, 0.26, 0x73747a, 2.06, 70)
  band(19.17, 3.65, 0.09, 0.1, edge, 2.06, 70, true)
  band(19.2, 4.36, 0.052, 0.05, silver, 2.06, 70)
  for (let n = -48; n < 49; n++) tube(arc(19.2, 3.6, n * 0.042), arc(19.2, 4.37, n * 0.042), 0.029)
  band(28.96, 8.5, 17, 0.44, 0x383944)
  for (let row = 0; row < 6; row++) band(28.56, 10 + row * 0.49, 0.13, 0.22, 0x171e28, pi, 72)
  band(28.45, 9.5, 0.16, 0.16, 0x92806a, pi, 72, true)
  for (let n = -5; n <= 5; n++) {
    const a = (n * pi) / 8,
      p = arc(28, 8.73, a)
    box(p.x, p.y, p.z, 2.55, 2, 0.46, black, a)
    box(p.x, 9.59, p.z, 0.52, 0.19, 0.51, 0x8db896, a, true)
    for (let i = 0; i < 19; i++) {
      const q = arc(19.65 + i * 0.42, 3.6 + i * 0.225, a)
      box(q.x, q.y, q.z, 1.08, 0.16, 0.46, 0x737581, a)
      if (i % 3 === 0) box(q.x, q.y + 0.085, q.z, 0.76, 0.025, 0.04, 0xe9bb76, a, true)
    }
  }
  // Vault, radial ribs, catwalks, flown rectangular truss and line arrays.
  const canopy = new T.Mesh(
    new T.SphereGeometry(1, 48, 12, 0, 2 * pi, 0, pi / 2),
    new T.MeshBasicMaterial({ color: 0x161b24, side: T.BackSide }),
  )
  canopy.scale.set(30, 5, 30)
  canopy.position.y = 13.1
  scene.add(canopy)
  for (const r of [2.9, 5.2, 9.5, 14, 18.5, 23, 27.7]) {
    const y = 17.85 - r * r * 0.0055
    band(r, y, 0.17, 0.13, silver, pi, 54)
    band(r, y - 0.47, 0.11, 0.12, 0x424a55, pi, 54)
  }
  for (let i = 0; i < 40; i++) {
    const a = (pi * 2 * i) / 40
    for (let x = 0; x < 7; x++) {
      const r = 2.8 + x * 3.64,
        end = r + 3.64,
        y = 17.85 - r * r * 0.0055,
        y1 = 17.85 - end * end * 0.0055
      tube(arc(r, y, a), arc(end, y1, a), 0.089, 0x747e8a)
      tube(arc(r, y - 0.55, a), arc(end, y1 - 0.55, a), 0.06, 0x485059)
      tube(arc(r, y, a), arc(end, y1 - 0.55, a), 0.042)
    }
    if (i % 2 === 0) {
      const p = arc(24, 13.8, a)
      box(p.x, p.y, p.z, 2.9, 0.08, 0.12, 0xab8b73, a, true)
    }
  }
  for (const z of [-16.4, -10.4, -3.7, 5.2]) {
    const y = z > 0 ? 13.7 : 12.3
    for (const h of [y, y + 0.53]) for (const d of [z, z + 0.48]) tube(v(-13, h, d), v(13, h, d), 0.056)
    for (let i = -13; i < 13; i++) {
      tube(v(i, y, z + 0.48), v(i + 0.5, y + 0.53, z + 0.48), 0.038)
      tube(v(i + 0.5, y + 0.53, z + 0.48), v(i + 1, y, z + 0.48), 0.038)
      box(i, y - 0.17, z + 0.21, 0.33, 0.37, 0.45, black)
      box(i, y - 0.29, z + 0.45, 0.19, 0.095, 0.02, i % 3 === 0 ? 0xffead1 : 0x726555, 0, true)
      if (i % 5 === 0) tube(v(i, y, z), v(i, 16.5, z), 0.026)
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      box(side * 10.15, 11.68 - 0.475 * i, -10.4 + i * i * 0.01, 1, 0.445, 0.86, 0x111316, -side * 0.22)
      box(side * 10.15, 11.51 - 0.475 * i, -9.95 + i * i * 0.01, 0.9, 0.04, 0.036, 0x494c4d, -side * 0.22)
    }
    for (let i = 0; i < 14; i++)
      box(side * (7.35 + i * 0.57), 5.8, -17.3, 0.61, 11.6, 0.42, i % 2 ? 0x19181d : 0x101015)
    for (let k = 0; k < 4; k++) {
      box(side * (7.4 + k * 1.83), 5.9, -16.68, 0.075, 8.9, 0.06, k % 2 ? 0xbb8960 : 0xe7bf94, 0, true)
    }
    for (let j = 0; j < 6; j++) {
      const x = side * (7.9 + j * 1.05)
      box(x, 1.79, -12, 0.59, 0.53, 0.61, black)
      box(x, 1.79, -11.686, 0.31, 0.115, 0.04, 0xffe4be, 0, true)
    }
  }
  for (let i = 0; i < 5; i++) {
    const depth = 6 - i * 0.44
    box(0, 0.15 + 0.3 * i, -14.6, 26, 0.3, depth, 0x232327)
    box(0, 0.28 + 0.3 * i, -14.6 + depth / 2, 25.95, 0.045, 0.08, 0xbca38a, 0, true)
  }
  box(0, 0.51, -8, 3.36, 1.03, 10, 0x36363c)
  box(0, 0.5, -2.91, 8.9, 1, 4.3, 0x303039)
  for (const side of [-1, 1]) {
    box(side * 1.65, 1.05, -8.95, 0.069, 0.035, 7.8, 0xffcda0, 0, true)
    box(side * 4.4, 1.02, -2.91, 0.06, 0.04, 4.3, edge, 0, true)
    box(side * 3.04, 1.02, -5, 2.78, 0.04, 0.06, edge, 0, true)
  }
  box(0, 1, -0.77, 8.87, 0.062, 0.081, 0xffdfb7, 0, true)
  for (let i = -5; i <= 5; i++) box(i * 0.77, 0.49, -0.735, 0.21, 0.095, 0.08, 0xffcf9e, 0, true)
  for (let i = -10; i <= 10; i++)
    for (const z of [-0.4, 6.4, 13.55]) {
      const x = i * 1.18
      if (z === -0.4 && Math.abs(x) > 4.7) continue
      if (z > 0 && Math.abs(x) > 10) continue
      tube(v(x, 0.07, z), v(x, 0.85, z), 0.025)
      tube(v(x, 0.85, z), v(x + 1.18, 0.85, z), 0.027)
    }
  // Three LED surfaces share one small canvas atlas.
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 768
  const ctx = canvas.getContext('2d')!
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 4
  tex.generateMipmaps = true
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    a: number,
    u: number,
    y0: number,
    dw: number,
    dh: number,
  ) {
    box(x, y, z - 0.17, w + 0.23, h + 0.22, 0.29, black, a)
    const g = new T.PlaneGeometry(w, h),
      uv = g.attributes.uv
    for (let i = 0; i < 4; i++)
      uv.setXY(i, (u + uv.getX(i) * dw) / 1024, 1 - (y0 + (1 - uv.getY(i)) * dh) / 768)
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }))
    m.position.set(x, y, z)
    m.rotation.y = a
    scene.add(m)
  }
  panel(led.x, led.y, led.z, led.width, led.height, 0, 0, 0, 1024, 576)
  for (const i of [-1, 1])
    panel(i * 10.2, 6.26, -15.86, 4.5, 6.7, -i * 0.17, i === -1 ? 0 : 128, 576, 128, 192)
  let content = ''
  function print(o: StageOptions) {
    const id = [o.media, o.day, o.label, o.number].join('/')
    if (content === id) return
    content = id
    const g = ctx.createLinearGradient(0, 0, 340, 590)
    g.addColorStop(0, '#1e232b')
    g.addColorStop(0.58, '#38272a')
    g.addColorStop(1, '#a45d42')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1024, 768)
    ctx.strokeStyle = '#ffe5b373'
    for (let i = 0; i < 14; i++) {
      ctx.beginPath()
      ctx.ellipse(540, 298, 383 + i * 12, 143 + i * 8, -0.38, 0, 2 * pi)
      ctx.stroke()
    }
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fff0d7'
    ctx.font = 'bold 30px sans-serif'
    ctx.fillText('2026   tripleS   WORLD TOUR', 512, 132)
    ctx.font = 'italic 184px Georgia, serif'
    ctx.fillText('ANDLESS', 512, 358, 920)
    ctx.font = 'bold 34px sans-serif'
    ctx.fillText('S E O U L     /     D A Y   ' + o.day, 512, 471)
    for (const x of [64, 192]) {
      ctx.fillStyle = '#392526'
      ctx.fillRect(x - 64, 576, 128, 192)
      ctx.fillStyle = '#edbc81'
      ctx.font = 'bold 10px sans-serif'
      ctx.fillText(x === 64 ? 'tripleS' : 'SEOUL', x, 610)
      ctx.font = 'italic 48px Georgia'
      ctx.fillText(x === 64 ? 'D' + o.day : o.number || '24', x, 684, 113)
      ctx.font = 'bold 11px sans-serif'
      ctx.fillText(x === 64 ? 'A N D L E S S' : o.label || 'W A V', x, 738, 119)
    }
    if (o.media) {
      ctx.fillStyle = '#080808'
      ctx.fillRect(0, 0, 1024, 576)
    }
    tex.needsUpdate = true
  }
  // Thin translucent shafts, with intensity falling off towards the audience.
  const beams = new T.Group()
  const cone = new T.CylinderGeometry(0.085, 1.6, 1, 16, 1, true)
  const opacity = new Float32Array(cone.attributes.position.count)
  for (let i = 0; i < opacity.length; i++) opacity[i] = cone.attributes.position.getY(i) > 0.1 ? 0.16 : 0.008
  cone.setAttribute('strength', new T.BufferAttribute(opacity, 1))
  const haze = new T.ShaderMaterial({
    vertexShader:
      'attribute float strength; varying float s; void main(){s=strength;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float s;void main(){gl_FragColor=vec4(1.,.84,.65,s);}',
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const shafts = new T.InstancedMesh(cone, haze, 12)
  for (let i = 0; i < 12; i++) {
    const a = v((i - 5.5) * 2.23, 12, -10.22),
      b = v((5.5 - i) * 1.4, 1, i % 3 === 1 ? 1 : -6)
    shafts.setMatrixAt(
      i,
      new T.Matrix4().compose(
        a.clone().lerp(b, 0.5),
        new T.Quaternion().setFromUnitVectors(v(0, 1, 0), a.clone().sub(b).normalize()),
        v(1, a.distanceTo(b), 1),
      ),
    )
  }
  beams.add(shafts)
  scene.add(beams)
  const crowd: { p: Pt; a: number; seed: number }[] = []
  function wave(p: Pt, a: number) {
    if (seats.some((s) => Math.hypot(p.x - s.eye[0], p.z - s.eye[2]) < 1.35)) return
    crowd.push({ p, a, seed: pick() })
  }
  for (let i = -5; i < 5; i++)
    for (let row = 0; row < 10; row++) {
      const n = 15 + row
      for (let k = 0; k < n; k++) {
        const a = ((i + 0.087 + (0.826 * (k + 0.5)) / n) * pi) / 8,
          r = 19.84 + row * 0.84
        if (Math.abs(a) > 1.85) continue
        const p = arc(r, 3.62 + row * 0.45, a)
        wave(p, a)
      }
    }
  for (let row = 0; row < 25; row++) {
    const z = -10.55 + row * 0.94
    for (let k = -20; k <= 20; k++) {
      const x = k * 0.608
      if (
        Math.abs(x) < 0.75 ||
        Math.abs(k) === 11 ||
        Math.hypot(x, z) > 14.3 ||
        (z < 0.47 && Math.abs(x) < (z < -5.7 ? 2.63 : 5.3)) ||
        Math.abs(z - 6.4) < 0.45
      )
        continue
      wave(v(x, 0, z), Math.atan2(x, z + 14))
    }
  }
  // A single GPU animation for each of the two body shapes and the luminous tips.
  const clock = { value: 0 },
    action = { value: 0 },
    lower = { value: 0 },
    density = { value: 1 },
    still = { value: 0 }
  const shader = (lit: boolean) =>
    new T.ShaderMaterial({
      uniforms: { clock, action, lower, density, still },
      alphaToCoverage: lit,
      vertexShader: `
    ${lit ? 'varying vec2 stick;' : ''}
    uniform float clock,action,lower,density,still;
    varying vec3 colorOut;
    void main(){
      vec4 p=${lit ? 'instanceMatrix[3]' : 'instanceMatrix*vec4(position,1.)'};
      vec3 base=instanceMatrix[3].xyz;
      float d=distance(cameraPosition.xz,base.xz);
      float phase=fract(sin(floor(base.x*3.)*11.+floor(base.z*3.)*9.)*322.54);
      if ((phase>density&&d>7.) || d<.56){gl_Position=vec4(3.,3.,3.,1.);return;}
      float jump=action==1.?max(0.,sin(clock*5.6+phase*2.))*.18:0.;
      float sway=sin(clock*1.65+phase*5.)*.052;
      float encore=action==3.?(.5+.5*sin(clock*2.35-d*.48))*.26:0.;
      p.y+=(jump+encore)*(1.-still)-lower*max(0.,1.-d/5.)*.86;
      p.x+=sway*(1.-still);
      ${
        lit
          ? `
      // One camera-facing quad per light. Pivot at the raised hand.
      vec4 eye=viewMatrix*vec4(base+vec3(sway*(1.-still),p.y-base.y,0.),1.);
      stick=position.xy*vec2(.225,.375)+vec2(0.,.114);
      float a=sway*6.5*(1.-still)+(phase-.5)*.49;
      if(action==2.)a+=(phase>.5?1.03:-1.03);
      eye.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*stick;
      colorOut=instanceColor*(.88+encore*1.35+.08*sin(clock*1.75+base.x));
      gl_Position=projectionMatrix*eye;`
          : `
      colorOut=instanceColor*(.68+.32*dot(normal,vec3(.15,.5,.45)));
      gl_Position=projectionMatrix*viewMatrix*vec4(p.xyz,1.);`
      }
    }`,
      fragmentShader: lit
        ? `varying vec2 stick;varying vec3 colorOut;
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
      if(coverage<.035)discard;
      if(length(stick-vec2(.001,.106))<.004)graphite=vec3(.75);
      gl_FragColor=vec4(mix(graphite,colorOut,smoothstep(.01,.50,ring)),coverage);
      #include <colorspace_fragment>
    }`
        : `varying vec3 colorOut;void main(){gl_FragColor=vec4(colorOut,1.);
    #include <colorspace_fragment>
    }`,
    })
  const cloth = shader(false),
    tips = shader(true)
  for (const { p, a, seed } of crowd) {
    const { x, y, z } = p,
      height = 0.94 + seed * 0.16,
      dir = seed > 0.5 ? 1 : -1
    const cos = Math.cos(a),
      sin = Math.sin(a)
    batch(
      shoulders,
      cloth,
      v(x, y + height - 0.414, z),
      v(0.45, 0.603, 0.317),
      [0x4a4b53, 0x685559, 0x252839, 0x88888a, 0x28282c, 0x44454b][Math.floor(seed * 6)],
      rotation(a),
    )
    batch(
      ball,
      cloth,
      v(x, y + height, z),
      v(0.185 + seed * 0.019, 0.202 + seed * 0.044, 0.19),
      [0x201c21, 0x392d2a, 0x292933, 0x40323b, 0x16191e][Math.floor(seed * 5)],
      rotation(a),
    )
    const x1 = x + cos * dir * 0.27,
      z1 = z - sin * dir * 0.27
    batch(cube, cloth, v(x1, y + height - 0.054, z1), v(0.054, 0.51, 0.058), 0x827977, rotation(a))
    batch(
      bulb,
      tips,
      v(x1, y + height + 0.19, z1),
      v(0.24, 0.62, 0.24),
      pick() > 0.76 ? 0xffce93 : pick() > 0.29 ? 0xfff7ea : 0xc4dedb,
      rotation(a),
    )
  }
  // Soft falloff baked into one tiny radial map, never a post-process.
  const lamp = document.createElement('canvas')
  lamp.width = lamp.height = 64
  const brush = lamp.getContext('2d')!,
    shine = brush.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [at, color] of [
    [0, '#fff'],
    [0.05, '#ffefdb'],
    [0.17, '#ffd7927a'],
    [0.38, '#e5a86534'],
    [1, '#e5a86500'],
  ] as const)
    shine.addColorStop(at, color)
  brush.fillStyle = shine
  brush.fillRect(0, 0, 64, 64)
  const glowMap = new T.CanvasTexture(lamp)
  glowMap.generateMipmaps = false
  glowMap.minFilter = T.LinearFilter
  const glow = new T.MeshBasicMaterial({
    map: glowMap,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.6,
  })
  const plane = new T.PlaneGeometry()
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      batch(plane, glow, v(side * (7.9 + i * 1.05), 1.79, -11.62), v(3.3, 3.3, 1), 0xffca9c, rotation())
    for (const z of [-10.4, -3.7])
      for (let i = 1; i <= 4; i++)
        batch(plane, glow, v(side * 3 * i, 12, z + 0.56), v(3.8, 3.8, 1), 0xffdaa9, rotation())
  }
  for (const [mat, geos] of batches)
    for (const [geo, { transforms, colors }] of geos) {
      const mesh = new T.InstancedMesh(geo, mat, transforms.length)
      transforms.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, colors[i])
      })
      mesh.computeBoundingSphere()
      scene.add(mesh)
    }
  return {
    count: crowd.length,
    print,
    frame(o: StageOptions, t: number, reduced: boolean, low: boolean) {
      clock.value = reduced ? 0 : t
      action.value = o.mood
      lower.value = Number(o.dim)
      density.value = low ? 0.65 : 1
      still.value = Number(reduced)
      beams.visible = !low
      glow.opacity = low ? 0.36 : o.playing ? 0.8 : 0.55
    },
  }
}
