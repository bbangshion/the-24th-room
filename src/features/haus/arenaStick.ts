import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { LightCue, StageOptions } from './arenaSeats'

// A faceted grip and a pair of interlocking acrylic prisms, based on the
// supplied lightstick reference. The origin is the centre of the grasp.
function makeParts() {
  const pieces: T.BufferGeometry[] = []
  function add(shape: T.BufferGeometry, color: number, x: number, y: number, z: number, rz = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    if (g !== shape) shape.dispose()
    g.rotateZ(rz)
    g.translate(x, y, z)
    const c = new T.Color(color),
      rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    pieces.push(g)
  }
  function line(a: number[], b: number[], width: number, depth: number, color: number) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    add(
      new T.BoxGeometry(Math.hypot(dx, dy) + width * 0.4, width, depth),
      color,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      a[2],
      Math.atan2(dy, dx),
    )
  }
  function oval(c: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, angle = 0) {
    add(new T.SphereGeometry(1, 18, 12).scale(sx, sy, sz), c, x, y, z, angle)
  }
  function finish<M extends T.Material>(material: M) {
    const geo = mergeGeometries(pieces)
    pieces.forEach((g) => g.dispose())
    return new T.Mesh(geo, material)
  }
  return { add, line, oval, finish }
}
function wand() {
  const metal = makeParts(),
    prism = makeParts()
  metal.add(new T.CylinderGeometry(0.021, 0.015, 0.216, 32), 0x212328, 0, 0, 0)
  for (const [y, r, h, c] of [
    [-0.105, 0.0157, 0.004, 0x848384],
    [0.106, 0.022, 0.004, 0x85858a],
    [0.11, 0.02, 0.005, 0xe4dfd9],
    [0.115, 0.017, 0.005, 0x797c84],
  ]) {
    metal.add(new T.CylinderGeometry(r, r, h, 28), c, 0, y, 0)
  }
  metal.oval(0x0b0d11, 0, 0.065, 0.02, 0.0069, 0.007, 0.002)
  metal.oval(0xc4c2bd, 0, 0.065, 0.021, 0.005, 0.005, 0.0019)
  for (const y of [0.09, 0.043]) {
    metal.add(new T.BoxGeometry(0.0055, 0.0055, 0.0015), 0xdcd8cd, 0, y, 0.0205, Math.PI / 4)
  }
  const mid = 0.152
  for (const sign of [-1, 1]) {
    const center = sign * 0.0146,
      depth = sign * 0.005
    const points = [
      [0, -0.042],
      [0.042, 0],
      [0, 0.042],
      [-0.042, 0],
    ].map(([x, y]) => [x + center, mid + y, depth])
    for (let i = 0; i < 4; i++) {
      const a = points[i],
        b = points[(i + 1) % 4]
      metal.line(a, b, 0.01, 0.012, 0x83868b)
      const face = depth + 0.0066
      prism.line([a[0], a[1], face], [b[0], b[1], face], 0.0077, 0.002, i % 2 ? 0xeae9e7 : 0xffffff)
      const sx = (b[1] - a[1]) * 0.065,
        sy = (a[0] - b[0]) * 0.065
      metal.line(
        [a[0] + sx, a[1] + sy, face + 0.001],
        [b[0] + sx, b[1] + sy, face + 0.001],
        0.00095,
        0.0015,
        0xffffff,
      )
    }
  }
  for (const sign of [-1, 1]) {
    const t = [0, mid + sign * 0.014, 0.014]
    for (const side of [-1, 1]) {
      metal.line(t, [side * 0.014, mid, 0.014], 0.0052, 0.003, 0xb6b5b4)
      prism.line([0, t[1], 0.016], [side * 0.014, mid, 0.016], 0.003, 0.001, 0xffffff)
    }
  }
  const grip = metal.finish(
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x85858b, fog: false }),
  )
  const light = prism.finish(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }))
  return { grip, light }
}

function glove() {
  const hand = makeParts()
  const skin = 0xd69473,
    knuckle = 0xeab698
  // Palm, wrist, curled fingers and then the opposing thumb, with a ribbed cuff.
  hand.oval(skin, 0.02, -0.005, -0.013, 0.039, 0.052, 0.029, 0.21)
  hand.oval(0xb97959, 0.044, -0.052, -0.011, 0.032, 0.046, 0.029, 0.56)
  for (let i = 0; i < 4; i++) {
    const y = 0.025 - i * 0.0195,
      dx = i * 0.0013
    hand.oval(0xc38264, -0.019 + dx, y, 0.002, 0.015 - i * 0.0006, 0.011, 0.024, -0.07)
    hand.oval(knuckle, -0.014 + dx, y, 0.017, 0.018 - i * 0.001, 0.0105, 0.011, -0.13)
    hand.oval(0xf2c5b1, -0.003 + dx, y - 0.002, 0.024, 0.0055, 0.006, 0.002, -0.14)
  }
  hand.oval(skin, 0.032, -0.003, 0.011, 0.02, 0.032, 0.017, -0.28)
  hand.oval(knuckle, 0.017, 0.017, 0.028, 0.013, 0.032, 0.012, 0.77)
  hand.oval(0xf6cdbb, 0.001, 0.033, 0.036, 0.006, 0.008, 0.002, 0.77)
  const cloth = 0x333742
  hand.oval(cloth, 0.096, -0.124, -0.014, 0.053, 0.101, 0.049, 0.62)
  for (let i = 0; i < 5; i++) {
    hand.oval(
      i % 2 ? 0x4c4c56 : 0x424451,
      0.048 + i * 0.004,
      -0.056 - i * 0.006,
      -0.012,
      0.043,
      0.014,
      0.041,
      0.61,
    )
  }
  return hand.finish(new T.MeshLambertMaterial({ vertexColors: true, fog: false }))
}
export function wrist(camera: T.PerspectiveCamera) {
  const root = new T.Group(),
    { grip, light } = wand()
  root.add(grip, light, glove())
  const halo = new T.Mesh(
    new T.PlaneGeometry(0.274, 0.261),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { tint: { value: new T.Color() }, gain: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform vec3 tint;uniform float gain;
    void main(){gl_FragColor=vec4(tint,gain*exp(-dot(v,v)*24.));}`,
    }),
  )
  halo.position.set(0, 0.152, 0.024)
  root.add(halo)
  camera.add(root)
  const accent = new T.Color()
  const center = new T.Vector3()
  let wave = 0,
    since = -10
  const hit = { x: 0, y: 0, r: 0 }
  function frame(
    o: StageOptions,
    w: number,
    h: number,
    bottom: number,
    right: number,
    t: number,
    reduced: boolean,
    cue: LightCue,
  ) {
    // On landscape screens the audience often has more room at stage right
    // than below the LED. Reserve enough clearance for the entire wave arc.
    const room = Math.max(h - bottom, (w - right - 13) / 0.99)
    root.visible = o.held && !o.focus && room > 75
    if (!root.visible) {
      hit.r = 0
      return
    }
    if (wave !== o.wave) {
      since = t
      wave = o.wave
    }
    const phase = (t - since) / 2.3
    const pulse = reduced ? 0 : phase >= 0 && phase < 1 ? Math.sin(Math.PI * phase) ** 0.75 : 0
    const moving = reduced ? 0 : Math.sin(t * (o.mood === 0 ? 2.3 : 4.2))
    const length = Math.min(h * 0.32, w * (o.media ? 0.43 : 0.32), room * 0.93)
    const px = w - length * 0.27 - 11,
      py = h - 0.047 * length
    // Unproject in the actual (possibly off-axis) camera. The lightstick keeps its
    // apparent size as the user zooms the stage, and never covers the player.
    const pm = camera.projectionMatrix.elements,
      depth = 0.48
    root.position.set(
      (((2 * px) / w - 1 + pm[8]) * depth) / pm[0],
      ((1 - (2 * py) / h + pm[9]) * depth) / pm[5],
      -depth,
    )
    root.scale.setScalar((((2 * depth) / (pm[5] * h)) * length) / 0.252)
    root.rotation.set(
      -0.16 + 0.05 * moving,
      -0.16 + 0.075 * moving,
      0.21 + 0.055 * moving + pulse * 0.23 * Math.sin(phase * 6 * Math.PI),
    )
    accent.set(o.stick)
    light.material.color.set(0xfffcf5).lerp(accent, 0.28 + pulse * 0.28 + 0.05 * moving)
    light.material.color.multiplyScalar(cue.tip * 1.42 + cue.wait * 0.52 + 0.012 * cue.sweep)
    halo.visible = cue.glow > 0
    halo.material.uniforms.gain.value = cue.glow * (0.43 + cue.pulse * 0.42)
    halo.material.uniforms.tint.value.set(0xa9caff).lerp(accent, 0.26)
    root.updateWorldMatrix(true, false)
    center.set(0, 0.15, 0).applyMatrix4(root.matrixWorld).project(camera)
    hit.x = ((center.x + 1) * w) / 2
    hit.y = ((1 - center.y) * h) / 2
    hit.r = Math.max(26, length * 0.29)
  }
  return {
    frame,
    tap(x: number, y: number) {
      return hit.r > 0 && Math.hypot(x - hit.x, y - hit.y) < hit.r
    },
  }
}
