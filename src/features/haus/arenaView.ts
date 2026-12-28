import * as T from 'three'
import { neighbours } from './neighbours'
import { bowl } from './amphitheatre'
import { seats, type StageOptions } from './arenaSeats'
import { Quality } from './quality'
import { damp, limit } from './motion'

export function mountArena(
  el: HTMLDivElement,
  opts: { current: StageOptions },
  fail: () => void,
  bear: () => void,
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.035, 110)
  const r = new T.WebGLRenderer({ alpha: false, antialias: true, powerPreference: 'low-power' })
  const cv = r.domElement,
    quality = new Quality()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let raf = 0,
    closed = false
  const events = new AbortController(),
    { signal } = events
  const stats = document.createElement('output')
  stats.className = 'arStats'
  stats.hidden = true
  let aspect = 1,
    w = 0,
    h = 0,
    dpr = 0,
    changed = true
  const resize = new ResizeObserver(() => {
    changed = true
  })
  function dispose() {
    if (closed) return
    closed = true
    cancelAnimationFrame(raf)
    events.abort()
    resize.disconnect()
    const used = new Set<T.BufferGeometry | T.Material | T.Texture | T.InstancedMesh>()
    scene.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      if (m instanceof T.InstancedMesh) used.add(m)
      used.add(m.geometry)
      for (const mat of [m.material].flat()) {
        used.add(mat)
        if (mat.map) used.add(mat.map)
      }
    })
    used.forEach((g) => g.dispose())
    scene.clear()
    r.dispose()
    r.forceContextLoss()
    cv.remove()
    stats.remove()
    delete el.dataset.ready
  }
  const lose = () => {
    dispose()
    fail()
  }
  try {
    const house = bowl(scene),
      fans = neighbours(scene)
    cv.tabIndex = 0
    cv.setAttribute('aria-label', '장충 공연장 시야 · 드래그 또는 방향키로 둘러보기')
    el.append(cv, stats)
    resize.observe(el)
    resize.observe(cv)
    cv.addEventListener('webglcontextlost', lose, { signal })
    let ax = 0,
      ay = 0,
      zoom = 1,
      dx = 0,
      dz = 0
    let drag: { x: number; y: number; id: number; steps: number } | undefined
    cv.addEventListener(
      'pointerdown',
      (e) => {
        if (drag || opts.current.focus) return
        cv.focus({ preventScroll: true })
        cv.setPointerCapture(e.pointerId)
        drag = { x: e.clientX, y: e.clientY, id: e.pointerId, steps: 0 }
      },
      { signal },
    )
    cv.addEventListener(
      'pointermove',
      (e) => {
        if (drag?.id !== e.pointerId) return
        const x = e.clientX - drag.x,
          y = e.clientY - drag.y
        ax += ((x / Math.max(w, 300)) * 1.58) / zoom
        ay += ((y / Math.max(300, h)) * 1.27) / zoom
        drag.steps += Math.abs(x) + Math.abs(y)
        drag.x = e.clientX
        drag.y = e.clientY
        changed = true
      },
      { signal },
    )
    cv.addEventListener(
      'pointerup',
      (e) => {
        if (drag?.id !== e.pointerId) return
        if (drag.steps < 6 && opts.current.seat === 0 && !opts.current.free && !opts.current.focus) {
          const a = cv.getBoundingClientRect(),
            ray = new T.Raycaster()
          ray.setFromCamera(
            new T.Vector2(((e.clientX - a.left) * 2) / a.width - 1, 1 - ((e.clientY - a.top) * 2) / a.height),
            camera,
          )
          if (ray.intersectObject(fans.target).length) bear()
        }
        drag = undefined
      },
      { signal },
    )
    cv.addEventListener(
      'lostpointercapture',
      () => {
        drag = undefined
      },
      { signal },
    )
    cv.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        zoom = limit(zoom - e.deltaY * 0.001, 0.8, 1.75)
        changed = true
      },
      { signal, passive: false },
    )
    const keys = new Set<string>()
    cv.addEventListener(
      'keydown',
      (e) => {
        if (!/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(e.code)) return
        e.preventDefault()
        keys.add(e.code)
      },
      { signal },
    )
    cv.addEventListener('keyup', (e) => keys.delete(e.code), { signal })
    cv.addEventListener(
      'blur',
      () => {
        keys.clear()
      },
      { signal },
    )
    const baseEye = new T.Vector3(),
      p = new T.Vector3(),
      target = new T.Vector3(),
      aim = new T.Vector3()
    let stamp = '',
      prior = 0,
      t = 0,
      latest = 0,
      lastReset = '',
      standing = false
    const loop = (ms: number) => {
      if (closed || document.hidden) return
      raf = requestAnimationFrame(loop)
      const o = opts.current
      const key = [o.seat, o.reset, o.podong, o.free, o.focus].join('/')
      const instant = !stamp || reduced.matches
      if (key !== lastReset) {
        cv.tabIndex = o.focus ? -1 : 0
        lastReset = key
        ax = ay = dx = dz = 0
        zoom = 1
        drag = undefined
        changed = true
      }
      const state = Object.values(o).join(':')
      const gap = prior ? (ms - prior) / 1000 : 0.016
      if (
        !changed &&
        !keys.size &&
        stamp === state &&
        ((reduced.matches && !standing) || (o.low && o.focus && gap < 1 / 31 && !standing))
      )
        return
      if (!w || changed) {
        w = cv.clientWidth
        h = cv.clientHeight
        aspect = w / h
      }
      if (!w || !h) return
      const dt = Math.min(0.06, gap)
      if (!(o.focus && o.low) && !reduced.matches) quality.sample(gap)
      if (!reduced.matches) quality.elapsed += dt
      prior = ms
      stamp = state
      t += dt
      const profile = quality.profile(w, h, devicePixelRatio, w < 850, o.high && !o.low, o.focus || o.playing)
      if (
        dpr !== profile.ratio ||
        cv.width !== Math.floor(w * profile.ratio) ||
        cv.height !== Math.floor(h * profile.ratio)
      ) {
        dpr = profile.ratio
        r.setDrawingBufferSize(w, h, dpr)
      }
      changed = false
      const yawKey = Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight')),
        pitchKey = Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown'))
      if (!o.focus) {
        ax += yawKey * dt
        ay += pitchKey * dt
        dx = limit(dx + (Number(keys.has('KeyD')) - Number(keys.has('KeyA'))) * dt * 4, -9, 9)
        dz = limit(dz + (Number(keys.has('KeyS')) - Number(keys.has('KeyW'))) * dt * 4, -4, 5)
      }
      ay = limit(ay, -0.64, 0.71)
      ax = limit(ax, -1.7, 1.7)
      const seat = seats[o.seat]
      p.fromArray(seat.eye)
      target.fromArray(seat.look)
      const yaw = Math.atan2(p.x - target.x, p.z - target.z)
      if (o.free) {
        p.set(Math.sin(ax) * 12 + dx, limit(5 + ay * 7, 1.7, 11), Math.cos(ax) * 10 + 4 + dz)
        target.set(0, 4, -12)
      } else if (o.podong) {
        target
          .set(1.15, -0.19, -0.47)
          .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
          .add(p)
        p.add(new T.Vector3(0.24, 0, 0.22).applyAxisAngle(new T.Vector3(0, 1, 0), yaw))
      } else if (!o.focus) {
        const vec = target.sub(p)
        vec.applyAxisAngle(new T.Vector3(0, 1, 0), ax)
        vec.y += Math.hypot(vec.x, vec.z) * ay
        target.copy(vec.add(p))
      }
      const hfov = o.podong ? 53 : seats[o.seat].name === 'SSS' ? 86 : 56
      let fov = limit(
        T.MathUtils.radToDeg(2 * Math.atan(Math.tan((hfov * Math.PI) / 360) / aspect)),
        46,
        o.podong ? 76 : 86,
      )
      if (o.focus) {
        const width = Math.min(w * 0.96, Math.max(356, h * 1.24), 1100)
        const height = Math.max(200, Math.min(h, (width * 9) / 16))
        const scale = width / 14
        const dist = 17
        p.set(0, 6.4, -15.9 + dist)
        target.set(0, 6.4, -15.9)
        fov = T.MathUtils.radToDeg(2 * Math.atan(h / (2 * dist * scale)))
        if (
          el.style.getPropertyValue('--sw') !== width + 'px' ||
          el.style.getPropertyValue('--sh') !== height + 'px'
        ) {
          el.style.setProperty('--sw', width + 'px')
          el.style.setProperty('--sh', height + 'px')
        }
      }
      const alpha = instant || o.focus ? 1 : damp(dt, 9)
      camera.position.lerp(p, alpha)
      aim.lerp(target, alpha)
      standing = camera.position.distanceToSquared(p) + aim.distanceToSquared(target) > 0.0001
      camera.aspect = aspect
      camera.fov = o.focus ? fov : limit(fov / zoom, 27, 93)
      camera.updateProjectionMatrix()
      camera.lookAt(aim)
      house.print(o)
      house.frame(o, t, reduced.matches, o.low || quality.scale < 0.7 || quality.tier >= 2)
      fans.frame(o, t, reduced.matches, baseEye.fromArray(seat.eye), yaw)
      r.render(scene, camera)
      if (!el.dataset.ready) {
        el.dataset.ready = 'true'
        el.dataset.audience = String(house.count)
      }
      stats.hidden = !o.debug || (o.focus && h < 330)
      if (o.debug && (reduced.matches || ms - latest > 450 || !latest)) {
        const { calls, triangles } = r.info.render
        stats.textContent = [
          reduced.matches ? '정지 화면' : o.focus ? Math.round(1 / gap) + ' FPS' : quality.fps + ' FPS',
          calls + ' calls',
          triangles + ' tris',
          dpr.toFixed(2) + '×',
        ].join(' · ')
        Object.assign(stats.dataset, { calls, triangles, textures: r.info.memory.textures })
        latest = ms
      }
    }
    document.addEventListener(
      'visibilitychange',
      () => {
        cancelAnimationFrame(raf)
        prior = 0
        keys.clear()
        changed = true
        if (!document.hidden) raf = requestAnimationFrame(loop)
      },
      { signal },
    )
    loop(performance.now())
    return dispose
  } catch (e) {
    dispose()
    throw e
  }
}
