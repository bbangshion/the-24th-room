import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { LightCue, StageOptions } from './arenaSeats'

import { lightstick, crownY } from './lightstickModel'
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
  function oval(c: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, angle = 0) {
    add(new T.SphereGeometry(1, 18, 12).scale(sx, sy, sz), c, x, y, z, angle)
  }
  function finish<M extends T.Material>(material: M) {
    const geo = mergeGeometries(pieces)
    pieces.forEach((g) => g.dispose())
    return new T.Mesh(geo, material)
  }
  return { oval, finish }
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
    wand = lightstick()
  root.add(wand.root, glove())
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
  halo.position.set(0, crownY, 0.024)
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
    wand.set(
      accent,
      cue.tip * (1.04 + pulse * 0.15),
      cue.wait * 0.8 + cue.ignite * 0.4 + cue.glow * 0.1 + 0.005,
    )
    halo.visible = cue.glow > 0
    halo.material.uniforms.gain.value = cue.glow * (0.43 + cue.pulse * 0.42)
    halo.material.uniforms.tint.value.set(0xa9caff).lerp(accent, 0.26)
    root.updateWorldMatrix(true, false)
    center.set(0, crownY, 0).applyMatrix4(root.matrixWorld).project(camera)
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
