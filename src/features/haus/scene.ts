import * as T from 'three'
import { members } from '../../data/catalog'
import { plan, type Room } from './plan'

export type SceneData = {
  theme?: import('./MemberSuite').MemberTheme
  snapshot: import('./Capture').Snapshot
  effects: { tv: boolean; ambient: string; concert: boolean; held: boolean; stickColor: string }
  exhibits: ReturnType<typeof import('./Exhibits').useExhibits>
  room: Room
  day: boolean
  high: boolean
}
export function mount(
  host: HTMLDivElement,
  data: SceneData,
  near: (s: string) => void,
  open: (s: string) => void,
  fail: () => void,
) {
  const { room, day, high } = data,
    hall = room === 'hall' && !data.theme,
    width = hall ? 20 : 10,
    spots = plan(room, data.theme)
  const renderer = new T.WebGLRenderer({ antialias: high, alpha: false })
  const canvas = renderer.domElement
  host.append(canvas)
  renderer.setPixelRatio(Math.min(high ? 1.65 : 1, devicePixelRatio))
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 1, 0.07, 40)
  camera.rotation.order = 'YXZ'
  const cream = day ? '#f3d9b6' : '#c29887',
    wood = '#935b3e',
    dark = '#482e2a',
    gold = '#f8bc64',
    green = '#486052'
  const boxGeometry = new T.BoxGeometry(),
    round = new T.CylinderGeometry(1, 1, 1, 24)
  const materials = new Map<string, T.Material>(),
    textures = new Set<T.Texture>()
  const privateFrames: T.Object3D[] = []
  const interactive: T.Object3D[] = []
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    id = '',
    geo: T.BufferGeometry = boxGeometry,
  ) {
    if (!materials.has(c)) materials.set(c, new T.MeshLambertMaterial({ color: c }))
    const m = new T.Mesh(geo, materials.get(c))
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    scene.add(m)
    if (id) {
      m.userData.id = id
      interactive.push(m)
    }
    return m
  }
  function text(
    label: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    id: string,
    bg = dark,
    reverse = false,
  ) {
    const c = document.createElement('canvas')
    c.width = 768
    c.height = 256
    const ctx = c.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 768, 256)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffedcf'
    ctx.font = 'bold 66px sans-serif'
    ctx.fillText(label, 384, 150, 720)
    const t = new T.CanvasTexture(c)
    textures.add(t)
    t.colorSpace = T.SRGBColorSpace
    const m = box(x, y, z, w, h, 0.035, dark, id)
    m.material = new T.MeshBasicMaterial({ map: t })
    if (reverse) m.rotation.y = Math.PI
    return m
  }
  const light = new T.HemisphereLight(day ? 0xfff2e2 : 0xffe4cd, 0xffc59c, day ? 1.85 : 1.24)
  scene.add(light)
  const lamp = new T.PointLight(0xffc487, day ? 19 : 26, 12, 1.6)
  lamp.position.set(0, 3.55, 0)
  scene.add(lamp)
  const sun = new T.DirectionalLight(0xfff3d5, day ? 1.6 : 0.67)
  sun.position.set(-3, 6, 3)
  scene.add(sun)
  for (let i = 0; i < 19; i++)
    box(0, -0.06, -4 + i * 0.44, width, 0.1, 0.436, ['#9e694a', '#b57e55', '#aa734f'][i % 3])
  box(0, 4.2, 0, width, 0.2, 8, cream)
  for (const side of [-1, 1]) {
    box(0, 2, 4 * side, width, 4.25, 0.12, cream)
    box((width / 2) * side, 2, 0, 0.12, 4.25, 8, cream)
    for (const y of [0.12, 3.75]) {
      box(0, y, 3.9 * side, width, 0.21, 0.13, wood)
      box((width / 2 - 0.11) * side, y, 0, 0.13, 0.21, 8, wood)
    }
    for (let i = 0; i < width / 2; i++) box(-width / 2 + 1 + i * 2, 2, 3.92 * side, 0.055, 3.5, 0.09, '#bc8666')
  }
  for (let x = -width / 2 + 2; x < width / 2; x += 3) {
    box(x, 3.95, 0, 0.04, 0.5, 0.04, dark)
    box(x, 3.6, 0, 0.32, 0.27, 0.32, gold, '', round)
  }
  box(0, 0.015, 0, hall ? 18 : 5.5, 0.035, hall ? 2 : 3.45, '#884537')
  box(0, 0.039, 0, hall ? 17.7 : 5.2, 0.02, hall ? 1.75 : 3.14, '#f4bd86')
  box(0, 0.055, 0, hall ? 17.5 : 5, 0.02, hall ? 1.53 : 2.95, hall ? '#875041' : '#aa5846')
  for (let i = -2; i <= 2; i++) box(i, 0.071, 0, 0.35, 0.012, 0.35, '#efb97c').rotation.y = 0.785
  function plant(x: number, z: number) {
    box(x, 0.29, z, 0.32, 0.58, 0.32, '#aa5030', '', round)
    for (let i = -2; i <= 2; i++)
      box(
        x + i * 0.11,
        0.86,
        z + i * 0.06,
        0.14,
        0.96 - Math.abs(i) * 0.12,
        0.14,
        i % 2 ? green : '#829058',
      ).rotation.z = -i * 0.32
  }
  function door(x: number, z: number, id: string, label: string, color: string) {
    const s = z < 0 ? 1 : -1,
      w = hall ? 1.24 : 1.72
    box(x, 1.5, z, w + 0.15, 3, 0.18, dark, id)
    box(x, 1.44, z + 0.1 * s, w, 2.85, 0.12, color, id)
    box(x, 1.37, z + 0.19 * s, w - 0.25, 2.42, 0.06, wood, id)
    box(x, 1.35, z + 0.24 * s, w - 0.36, 2.26, 0.05, color, id)
    box(x + w * 0.33, 1.22, z + 0.3 * s, 0.095, 0.12, 0.13, gold, id)
    text(label, x, 1.98, z + 0.29 * s, w * 0.79, 0.43, id, dark, z > 0)
  }
  if (data.theme) {
    const t = data.theme
    lamp.color.set(t.color)
    box(0, 1.85, -3.83, 7.2, 3.5, 0.07, t.color)
    text(t.memberId + '  ·  ' + t.name, 0, 2.78, -3.6, 2.75, 0.66, 'portrait')
    for (const spot of spots.slice(0, 3)) {
      box(spot.x, 0.67, -3.18, 1.63, 1.28, 0.84, wood, spot.id)
      box(spot.x, 1.37, -3.18, 1.72, 0.15, 0.89, dark, spot.id)
      text(spot.title, spot.x, 1, -2.72, 1.35, 0.36, spot.id)
      for (let i = 0; i < 5; i++)
        box(
          spot.x + (i - 2) * 0.22,
          1.73,
          -3.1,
          0.19,
          0.55 + (i % 2) * 0.21,
          0.47,
          [cream, t.color, dark, gold, green][i],
          spot.id,
        )
    }
    text(t.prop, 0, 3.41, -3.7, 3.1, 0.4, 'reading')
    plant(3.7, -2.3)
    plant(-3.7, -2.3)
    box(4.82, 1.4, 0, 0.18, 2.82, 1.7, t.color, 'hall')
  }
  if (hall)
    members.forEach((m, i) =>
      door(
        spots[i].x,
        spots[i].z * 0.965,
        m.id,
        m.id + (spots[i].title.includes('준비 중') ? ' · 준비 중' : ' · OPEN'),
        m.color,
      ),
    )
  if (room === 'lobby') {
    door(-2.7, -3.73, 'lounge', 'LOUNGE', green)
    door(2.7, -3.73, 'mine', 'MY ROOM', '#bb675c')
    text('상상을 전부 구현해버리기', 0, 2.38, -3.79, 3, 0.68, 'news')
    text('TODAY   ✦   24', 0, 1.62, -3.79, 1.75, 0.49, 'news', '#8d4931')
    box(0, 0.5, -2.98, 2, 1, 0.74, wood, 'news')
    box(0, 1.03, -2.98, 2.2, 0.11, 0.86, dark, 'news')
    box(4.8, 1.4, 0, 0.2, 2.8, 1.5, green, 'hall')
    plant(-4.2, -2.6)
    plant(4.2, -2.6)
  }
  if (room === 'lounge') {
    box(0, 1.88, -3.77, 4.64, 2.66, 0.2, '#21191b', 'tv')
    text('HAUS   /   TV', 0, 1.88, -3.63, 4.42, 2.46, 'tv', '#392538').name = 'screen'
    box(0, 0.34, -3.35, 5.55, 0.55, 0.79, wood)
    for (const x of [-1.8, 0, 1.8]) box(x, 0.35, -2.93, 1.7, 0.41, 0.05, dark)
    box(0, 0.4, 1.75, 4, 0.69, 1.25, green)
    box(0, 0.91, 2.32, 4.05, 1, 0.38, green)
    for (const x of [-1.25, 0, 1.25]) box(x, 0.78, 1.64, 1.2, 0.19, 1.02, '#80917a')
    for (const x of [-1.94, 1.94]) box(x, 0.78, 1.79, 0.31, 0.64, 1.4, green)
    box(0, 0.4, -0.15, 2.42, 0.15, 0.96, wood)
    box(0, 0.2, -0.15, 1.95, 0.4, 0.66, dark)
    box(0.8, 0.65, -0.15, 0.16, 0.38, 0.16, '#d84f42', '', round)
    for (let i = -1; i <= 1; i++)
      box(0.8 + i * 0.087, 0.85 + (i === 0 ? 0.05 : 0), -0.15, 0.1, 0.11, 0.11, '#ffedbe')
    plant(-3.54, -3.07)
  }
  if (room === 'mine') {
    for (const p of spots) {
      if (p.id === 'delivery') {
        if (data.exhibits.waiting) {
          box(0, 0.39, -1.25, 1, 0.74, 0.83, '#b17c51', 'delivery')
          box(0, 0.78, -1.25, 1.04, 0.14, 0.87, '#daa269', 'delivery')
          box(0, 0.87, -1.25, 0.13, 0.04, 0.9, '#893732', 'delivery')
          text('HAUS', 0, 0.42, -0.823, 0.58, 0.26, 'delivery')
        }
        continue
      }
      if (p.id === 'wall' || p.id === 'frames' || p.id === 'rotation') {
        const count = p.id === 'wall' ? 4 : p.id === 'frames' ? 7 : 1
        for (let i = 0; i < count; i++) {
          const { wall, frames, rotation } = data.exhibits
          const photo = p.id === 'wall' ? wall[i] : undefined
          const card = p.id === 'frames' ? frames[i] : undefined
          const url = p.id === 'rotation' ? rotation : photo?.url || card?.url
          const x = photo
            ? -4.4 + (3.45 * photo.position.x) / 100
            : p.x + ((i % 4) - (count === 1 ? 0 : 1.5)) * 0.79
          const y = photo ? 3.35 - photo.position.y * 0.03 : i >= 4 ? 1.18 : 2.23
          const size = photo ? (i ? 0.73 : 1.65) : 1
          const strip = photo?.frameStyle === '인생네컷'
          const border = photo?.frameStyle === '폴라로이드'
          const frameWidth = strip ? 0.37 : 0.73
          const z = -3.78 + i * 0.018
          box(
            x,
            y,
            z,
            frameWidth * size,
            size,
            0.06,
            card?.grade && ['Double', 'Special', 'Premier', 'Glow', 'Nova'].includes(card.grade)
              ? gold
              : photo
                ? cream
                : dark,
            p.id,
          )
          const target = text(
            card ? 'O' + (i + 1) : photo ? photo.memberId : p.id === 'wall' ? 'WAV' : '★',
            x,
            y + (border ? size * 0.06 : 0),
            z + 0.05,
            (frameWidth - 0.075) * size,
            (border ? 0.78 : 0.91) * size,
            p.id,
            i % 2 ? '#b77e65' : green,
          )
          if (photo) target.userData.id = 'photo-' + photo.memberId
          if (photo && !photo.isPublic) privateFrames.push(target)
          if (url) {
            const loader = new T.TextureLoader()
            const tex = loader.load(
              url,
              (texture) => {
                if (!textures.has(texture)) {
                  texture.dispose()
                  return
                }
                texture.colorSpace = T.SRGBColorSpace
                if (strip) {
                  texture.wrapT = T.RepeatWrapping
                  texture.repeat.y = 4
                }
                const mat = target.material as T.MeshBasicMaterial
                mat.map = texture
                mat.needsUpdate = true
                dirty = true
              },
              undefined,
              () => {},
            )
            textures.add(tex)
          }
        }
      } else if (p.id === 'desk' || p.id === 'drawer') {
        box(-4.42, 0.45, p.z, 1, 0.9, 1.6, wood, p.id)
        box(-4.42, 0.97, p.z, 1.1, 0.1, 1.68, dark, p.id)
        if (p.id === 'desk') {
          box(-4.45, 1.62, p.z, 0.11, 0.83, 1.35, dark, p.id)
          box(-4.36, 1.62, p.z, 0.05, 0.71, 1.2, '#799c99', p.id)
        } else for (const y of [0.23, 0.66]) box(-3.89, y, p.z, 0.08, 0.1, 0.25, gold, p.id)
      } else if (p.id !== 'stick') {
        box(p.x, 1.55, p.z, 0.26, 2, 1.74, wood, p.id)
        for (let i = 0; i < 6; i++)
          box(
            p.x * 0.96,
            1.2 + (i % 2) * 0.81,
            p.z + (Math.floor(i / 2) - 1) * 0.5,
            0.16,
            0.64,
            0.39,
            p.id === 'badges' ? gold : i % 3 ? cream : green,
            p.id,
          )
      }
    }
    box(-2.55, 2, 3.84, 3.5, 2.46, 0.12, day ? '#87bdda' : '#262d58')
    for (const x of [-4.25, -2.55, -0.85]) box(x, 2, 3.69, 0.13, 2.63, 0.12, wood)
    box(-2.55, 2, 3.69, 3.5, 0.1, 0.1, wood)
    plant(-3.55, 3)
  }
  const stand = spots.find((x) => x.id === 'stick')
  if (stand) {
    const x = stand.x,
      z = -3.12
    box(x, 0.48, z, 0.28, 0.94, 0.28, dark, 'stick', round)
    box(x, 1, z, 0.33, 0.12, 0.33, gold, 'stick', round)
    const shaft = box(x, 1.38, z, 0.08, 0.76, 0.08, cream, 'stick')
    shaft.name = 'wand-shaft'
    const head = box(x, 1.83, z, 0.4, 0.4, 0.12, data.effects.stickColor, 'stick')
    head.rotation.z = 0.785
    head.name = 'wand-head'
    head.material = new T.MeshBasicMaterial({ color: data.effects.stickColor })
  }
  const ray = new T.Raycaster(),
    pointer = new T.Vector2(),
    keys = new Set<string>()
  let yaw = 0,
    pitch = -0.08,
    target: T.Vector3 | null = null,
    last = 0,
    raf = 0,
    closest = '',
    dirty = true
  const start = new T.Vector3(0, 1.69, room === 'lounge' ? 1.02 : 2.52)
  camera.position.copy(start)
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    camera.fov = w < h ? 78 : 60
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    dirty = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  const key = (e: KeyboardEvent) => {
    if (
      !/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(e.code) ||
      document.querySelector('.hsSheet') ||
      e.target instanceof HTMLInputElement
    )
      return
    if (e.type === 'keydown') {
      keys.add(e.code)
      target = null
    } else keys.delete(e.code)
  }
  const blur = () => keys.clear()
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  window.addEventListener('blur', blur)
  let drag: { x: number; y: number; a: number; b: number } | null = null
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, a: yaw, b: pitch }
    target = null
  }
  canvas.onpointermove = (e) => {
    if (drag) {
      yaw = T.MathUtils.clamp(drag.a + (e.clientX - drag.x) * 0.005, -Math.PI * 2, Math.PI * 2)
      pitch = T.MathUtils.clamp(drag.b + (e.clientY - drag.y) * 0.004, -0.94, 0.52)
      dirty = true
    }
  }
  canvas.onpointercancel = () => {
    drag = null
  }
  canvas.onpointerup = (e) => {
    const tap = drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8
    drag = null
    if (!tap) return
    const rect = canvas.getBoundingClientRect()
    pointer.set((2 * (e.clientX - rect.left)) / rect.width - 1, 1 - (2 * (e.clientY - rect.top)) / rect.height)
    ray.setFromCamera(pointer, camera)
    const hit = ray.intersectObjects(interactive, false)[0]
    if (hit) {
      open(hit.object.userData.id)
      return
    }
    target = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3())
    if (target) {
      target.y = start.y
      target.x = T.MathUtils.clamp(target.x, -width / 2 + 0.65, width / 2 - 0.65)
      target.z = T.MathUtils.clamp(target.z, -3, 3)
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    camera.zoom = T.MathUtils.clamp(camera.zoom - e.deltaY * 0.001, 0.86, 1.46)
    camera.updateProjectionMatrix()
    dirty = true
  }
  let prior: { p: T.Vector3; a: number; b: number } | undefined
  const sofa = new T.Vector3(0, 1.32, 1.74),
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const tint = new T.Color()
  const shaft = scene.getObjectByName('wand-shaft'),
    head = scene.getObjectByName('wand-head') as T.Mesh<T.BoxGeometry, T.MeshBasicMaterial> | undefined
  let lastColor = ''
  function tick(now: number) {
    if (head && shaft && (head.visible === data.effects.held || lastColor !== data.effects.stickColor)) {
      head.visible = shaft.visible = !data.effects.held
      lastColor = data.effects.stickColor
      head.material.color.set(lastColor)
      dirty = true
    }
    const dt = Math.min(0.06, (now - last) / 1000)
    last = now
    const p = camera.position
    if (data.effects.tv) {
      const screen = scene.getObjectByName('screen')
      if (screen) screen.visible = false
      if (!prior) prior = { p: p.clone(), a: yaw, b: pitch }
      const f = reduced ? 1 : Math.min(1, dt * 7)
      const animating =
        p.distanceToSquared(sofa) > 0.00001 || Math.abs(yaw) > 0.001 || Math.abs(0.1 - pitch) > 0.001
      p.lerp(sofa, f)
      yaw *= 1 - f
      pitch += (0.1 - pitch) * f
      tint.set(data.effects.ambient)
      if (
        animating ||
        Math.abs(lamp.color.r - tint.r) + Math.abs(lamp.color.g - tint.g) + Math.abs(lamp.color.b - tint.b) > 0.005
      ) {
        lamp.color.lerp(tint, f)
        dirty = true
      }
    } else if (prior) {
      const screen = scene.getObjectByName('screen')
      if (screen) screen.visible = true
      p.copy(prior.p)
      yaw = prior.a
      pitch = prior.b
      prior = undefined
      lamp.color.set(0xffc487)
      dirty = true
    }
    if (data.effects.tv || ((keys.size || target) && host.closest('dialog')?.querySelector('.hsSheet'))) {
      keys.clear()
      target = null
    }
    if (keys.size) {
      const k = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
      p.add(
        new T.Vector3(
          k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'),
          0,
          k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'),
        )
          .normalize()
          .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
          .multiplyScalar(dt * 3.8),
      )
      dirty = true
    }
    if (target) {
      p.lerp(target, Math.min(1, dt * 5))
      if (p.distanceTo(target) < 0.035) target = null
      dirty = true
    }
    if (dirty) {
      p.x = T.MathUtils.clamp(p.x, -width / 2 + 0.65, width / 2 - 0.65)
      p.z = T.MathUtils.clamp(p.z, -3, 3)
      camera.rotation.set(pitch, yaw, 0)
      let spot = '',
        nearest = 1.7
      for (const s of spots) {
        if (s.id === 'delivery' && !data.exhibits.waiting) continue
        const distance = Math.hypot(s.x - p.x, s.z - p.z)
        if (distance < nearest) {
          nearest = distance
          spot = s.id
        }
      }
      if (spot !== closest) {
        closest = spot
        near(spot)
      }
      renderer.render(scene, camera)
      dirty = false
    }
    raf = requestAnimationFrame(tick)
  }
  data.snapshot.capture = (c) => {
    try {
      privateFrames.forEach((m) => (m.visible = false))
      renderer.render(scene, camera)
      c.width = canvas.width
      c.height = canvas.height
      c.getContext('2d')!.drawImage(canvas, 0, 0)
    } finally {
      privateFrames.forEach((m) => (m.visible = true))
      dirty = true
    }
  }
  canvas.addEventListener('webglcontextlost', fail)
  raf = requestAnimationFrame(tick)
  return () => {
    delete data.snapshot.capture
    cancelAnimationFrame(raf)
    observer.disconnect()
    window.removeEventListener('keydown', key)
    window.removeEventListener('keyup', key)
    window.removeEventListener('blur', blur)
    canvas.removeEventListener('webglcontextlost', fail)
    const mats = new Set<T.Material>(materials.values())
    const geometries = new Set<T.BufferGeometry>([boxGeometry, round])
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        geometries.add(o.geometry)
        mats.add(o.material)
      }
    })
    geometries.forEach((g) => g.dispose())
    mats.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
    textures.clear()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}
