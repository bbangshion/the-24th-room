import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { StageOptions } from './arenaSeats'

function part(
  build: (
    shape: (
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      r?: number,
    ) => void,
  ) => void,
  material: T.Material,
) {
  const parts: T.BufferGeometry[] = []
  build((color, x, y, z, w, h, d, r = 0) => {
    const g = new T.SphereGeometry(1, 12, 9),
      c = new T.Color(color)
    g.scale(w, h, d)
    g.rotateZ(r)
    g.translate(x, y, z)
    const rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    parts.push(g)
  })
  const g = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return new T.Mesh(g, material)
}
export function neighbours(scene: T.Scene) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const c = canvas.getContext('2d')!
  c.fillStyle = '#edbdb4'
  c.fillRect(0, 0, 256, 96)
  c.fillStyle = '#502c26'
  c.font = 'bold 41px sans-serif'
  c.textAlign = 'center'
  c.fillText('S21  채원', 128, 64)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  const slogan = new T.Mesh(new T.BoxGeometry(0.58, 0.19, 0.023), new T.MeshBasicMaterial({ map: tex }))
  const warm = new T.Color(0xffeedd)
  const rows = new T.Group()
  scene.add(rows)
  const friends = [0, 1, 2, 3].map((i) => {
    const body = new T.Group(),
      bear = !i
    const hair = [0xbd8156, 0x241f21, 0x3b2620, 0x212027][i],
      skin = bear ? 0xbd8156 : 0xf5c5a9,
      coat = [0xb9774b, 0x424553, 0x765444, 0xb3a99f][i]
    const head = part((s) => {
      s(hair, 0, 0, 0, 0.237, 0.215, 0.212)
      if (bear) {
        for (const a of [-1, 1]) {
          s(hair, a * 0.174, 0.159, 0, 0.089, 0.087, 0.06)
          s(0xedb089, a * 0.174, 0.159, 0.044, 0.052, 0.051, 0.021)
        }
        s(0xffdfb0, 0, -0.058, 0.19, 0.104, 0.078, 0.046)
        s(0x341e1a, 0, -0.03, 0.231, 0.028, 0.019, 0.012)
        for (const a of [-1, 1]) s(0x5a3529, a * 0.015, -0.066, 0.235, 0.018, 0.005, 0.004, a * 0.36)
      } else {
        s(skin, 0, -0.039, 0.061, 0.207, 0.167, 0.162)
        for (const a of [-1, 1]) s(hair, 0.14 * a, 0.094, 0.116, 0.092, 0.142, 0.069, a * 0.54)
        if (i === 2) {
          s(0x837a70, 0, 0.13, 0, 0.25, 0.13, 0.228)
          s(0x6b625d, 0, 0.089, 0.156, 0.248, 0.03, 0.165)
        }
        if (i === 1) s(hair, 0, -0.11, -0.162, 0.202, 0.204, 0.106)
      }
      for (const a of [-1, 1]) {
        s(0x191311, 0.096 * a, 0, 0.203, 0.014, 0.02, 0.012)
        s(0xfff2ca, 0.096 * a + 0.004, 0.006, 0.214, 0.004, 0.005, 0.004)
        s(0xeb9681, 0.132 * a, -0.042, 0.177, 0.038, 0.016, 0.01)
      }
    }, material)
    head.position.y = 0.44
    const trunk = part((s) => {
      s(coat, 0, 0.132, 0, 0.202, 0.231, 0.152)
      s(bear ? 0xefd0a0 : coat, 0, 0.112, 0.077, 0.138, 0.156, 0.083)
      if (!bear) s(coat, 0, 0.254, -0.077, 0.213, 0.098, 0.139)
      for (const a of [-1, 1]) s(bear ? hair : 0x222534, 0.112 * a, 0, 0.128, 0.108, 0.084, 0.15)
    }, material)
    body.add(head, trunk)
    const hands = [-1, 1].map((a) => {
      const arm = part((s) => {
        s(coat, 0, 0.092, 0, 0.061, 0.127, 0.066)
        s(skin, 0, 0.197, 0, 0.058, 0.068, 0.055)
      }, material)
      arm.position.set(0.184 * a, 0.208, 0.063)
      body.add(arm)
      return arm
    })
    if (bear) body.add(slogan)
    const pen = new T.Mesh(new T.OctahedronGeometry(0.065), new T.MeshBasicMaterial({ color: 0xffebc0 }))
    if (!bear) {
      const handle = new T.Mesh(
        new T.CylinderGeometry(0.019, 0.015, 0.205, 7),
        new T.MeshLambertMaterial({ color: 0x464245 }),
      )
      handle.position.y = 0.295
      pen.position.y = 0.423
      hands[0].add(handle, pen)
    } else {
      pen.geometry.dispose()
      pen.material.dispose()
    }
    rows.add(body)
    return { head, hands, body, pen }
  })
  let prev = -1,
    waveAt = -5
  function frame(o: StageOptions, t: number, reduced: boolean, origin: T.Vector3, yaw: number) {
    if (prev !== o.wave) {
      prev = o.wave
      waveAt = o.wave ? t : -5
    }
    const wave = t - waveAt < 2.8
    rows.visible = !o.focus && !o.free && o.seat === 0
    if (!rows.visible) return
    rows.position.copy(origin)
    rows.rotation.y = yaw
    friends.forEach(({ head, hands, body, pen }, i) => {
      const bear = i === 0,
        anim = reduced ? 0 : Math.sin(t * (bear ? 1.6 : 2.2) + i * 2)
      body.visible = bear || (!o.dim && !o.podong)
      body.position.set(
        [1.15, -0.76, -0.35, 0.53][i],
        (bear ? -0.56 : -1.5) +
          (i && o.mood === 3 ? 0.11 : 0) +
          (o.mood === 1 ? Math.max(0, anim) * 0.14 : 0),
        bear ? -0.47 : -1.3,
      )
      body.rotation.y = bear ? -1.04 : Math.PI + i * 0.08
      body.rotation.z = anim * 0.046
      head.rotation.y = bear ? -0.06 : anim * 0.44
      head.rotation.x = bear && !wave && o.mood === 0 ? 0.29 + 0.15 * anim : 0.04 * anim
      hands.forEach((arm, j) => {
        const side = j ? 1 : -1
        arm.rotation.z = bear
          ? wave || o.mood === 3
            ? -side * (0.56 + anim * 0.3)
            : -side * 1.03
          : o.mood === 2
            ? side * 0.8
            : side * (j ? 1.9 : 0.35 + anim * 0.4)
        arm.rotation.x = bear ? 0.65 : o.mood === 2 ? 1.05 : 0.15
        if (!bear) {
          pen.visible = o.mood !== 2
          pen.material.color.set(o.stick).lerp(warm, 0.56)
        }
      })
      if (bear) slogan.position.set(0, wave || o.mood === 3 ? 0.211 : 0.129, 0.265)
    })
  }
  return { frame, target: friends[0].head }
}
