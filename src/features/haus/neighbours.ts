import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { LightCue, StageOptions } from './arenaSeats'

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
    const g = new T.SphereGeometry(1, 16, 11),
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
  const cloth = new T.MeshLambertMaterial({ vertexColors: true })
  const rows = new T.Group()
  scene.add(rows)
  const friends = [0, 1, 2].map((i) => {
    const body = new T.Group()
    const hair = [0x241f21, 0x3b2620, 0x212027][i],
      coat = [0x424553, 0x765444, 0xb3a99f][i]
    const head = part((s) => {
      s(hair, 0, 0, 0, 0.199, 0.202, 0.197)
      s(0xd29c78, 0, -0.04, 0.061, 0.17, 0.156, 0.145)
      if (i === 1) {
        s(0x837a70, 0, 0.079, 0, 0.212, 0.152, 0.202)
        s(0x70685e, 0, 0.058, 0, 0.218, 0.029, 0.208)
      } else if (i === 0) s(hair, 0, -0.11, -0.123, 0.179, 0.211, 0.097)
      else s(hair, 0, 0.104, -0.137, 0.112, 0.098, 0.087)
    }, cloth)
    head.position.y = 0.48
    const torso = part((s) => {
      s(coat, 0, 0.082, 0, 0.229, 0.234, 0.168)
      s(coat, 0, 0.233, -0.084, 0.207, 0.096, 0.14)
      s(coat, -0.17, 0.113, 0, 0.074, 0.15, 0.084)
    }, cloth)
    const arm = part((s) => {
      s(coat, 0, 0.108, 0, 0.058, 0.143, 0.063)
      s(0xe5ae8d, 0, 0.215, 0, 0.046, 0.047, 0.054)
      s(0x25272d, 0, 0.276, 0, 0.018, 0.119, 0.018)
    }, cloth)
    arm.position.set(0.202, 0.18, 0.072)
    body.add(head, torso, arm)
    rows.add(body)
    const rig = new T.Group()
    const rails = []
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2 + Math.PI / 4
        const part = new T.BoxGeometry(0.073, 0.011, 0.011)
        part.rotateZ(a)
        part.translate(sign * 0.017 + Math.sin(a) * 0.032, 0.43 - Math.cos(a) * 0.032, sign * 0.005)
        rails.push(part)
      }
    }
    const g = mergeGeometries(rails)
    rails.forEach((a) => a.dispose())
    const lamp = new T.Mesh(g, new T.MeshBasicMaterial({ color: [0xffe6bb, 0xf7fffa, 0xfffdfa][i] }))
    rig.add(lamp)
    arm.add(rig)
    return { body, head, arm, lamp }
  })
  function frame(
    o: StageOptions,
    t: number,
    reduced: boolean,
    origin: T.Vector3,
    yaw: number,
    cue: LightCue,
  ) {
    rows.visible = cue.fans && !o.focus && !o.free && o.seat === 0 && !o.dim
    if (!rows.visible) return
    rows.position.copy(origin)
    rows.rotation.y = yaw
    friends.forEach(({ body, head, arm, lamp }, i) => {
      lamp.material.color.set(0xd2e1ff).multiplyScalar(cue.tip * 0.63)
      const beat = reduced ? 0 : Math.sin(t * (o.mood ? 3.8 : 1.84) + i * 2.1)
      body.position.set(
        [-0.75, -0.33, 0.53][i],
        -1.67 + (o.mood === 3 ? 0.06 : 0) + (o.mood === 1 ? Math.max(0, beat) * 0.13 : 0),
        -1.31,
      )
      body.rotation.y = Math.PI + (i - 1) * 0.1
      body.rotation.z = beat * 0.026
      head.rotation.y = 0.27 * beat
      head.rotation.x = 0.04 * beat
      arm.rotation.z = -0.38 + beat * 0.24
      arm.rotation.x = o.mood === 2 ? 1.05 : 0.18
    })
  }
  return { frame }
}
