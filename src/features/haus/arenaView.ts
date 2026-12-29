import { concourse, walkMs } from './concourse'
import { wrist } from './arenaStick'
import { projection, led } from './stageScreen'
import * as T from 'three'
import { neighbours } from './neighbours'
import { bowl } from './amphitheatre'
import { cueAt, seats, type StageOptions } from './arenaSeats'
import { Quality } from './quality'
import { damp, limit } from './motion'

export function mountArena(
  el: HTMLDivElement,
  opts: { current: StageOptions },
  fail: () => void,
  onZoom: (value: number, max: number) => void,
  wave: () => void,
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.035, 110)
  const r = new T.WebGLRenderer({ alpha: false, antialias: true, powerPreference: 'low-power' })
  const cv = r.domElement,
    quality = new Quality()
  // Keep the GPU command stream bounded. On a saturated GPU the browser may
  // accept RAFs much faster than it can finish drawing a full audience.
  const gpu = r.getContext() as WebGL2RenderingContext
  let fence: WebGLSync | null = null,
    pendingDraw = false
  function frameBusy() {
    if (!fence) return false
    if (gpu.clientWaitSync(fence, 0, 0) === gpu.TIMEOUT_EXPIRED) return true
    gpu.deleteSync(fence)
    fence = null
    return false
  }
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
  const screen = projection(el.querySelector<HTMLDivElement>('.arPlayer')!)
  const resize = new ResizeObserver(() => {
    changed = true
  })
  let tunnel: ReturnType<typeof concourse> | undefined
  r.info.autoReset = false
  let disposeRig: (() => void) | undefined
  function dispose() {
    if (closed) return
    closed = true
    cancelAnimationFrame(raf)
    events.abort()
    resize.disconnect()
    if (fence && !gpu.isContextLost()) gpu.deleteSync(fence)
    fence = null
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
    tunnel?.dispose()
    disposeRig?.()
    screen.clear()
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
    const house = bowl(scene, () => el.querySelector('video'))
    disposeRig = house.dispose
    const fans = neighbours(scene),
      hand = wrist(camera)
    scene.add(camera)
    cv.tabIndex = 0
    cv.setAttribute('aria-label', '장충 공연장 시야 · 드래그로 둘러보기 · 두 손가락이나 휠로 확대')
    el.append(cv, stats)
    resize.observe(el)
    resize.observe(cv)
    cv.addEventListener('webglcontextlost', lose, { signal })
    let ax = 0,
      ay = 0,
      maxZoom = 3,
      dx = 0,
      dz = 0
    const points = new Map<number, { x: number; y: number; steps: number }>()
    let pendingZoom = 1,
      lastZoom = 0
    function scale(factor: number, reset = false) {
      if (opts.current.focus || opts.current.arrival != null) return
      const value = performance.now()
      const before = value - lastZoom < 80 ? pendingZoom : opts.current.zoom
      pendingZoom = reset ? 1 : limit(before * factor, 0.8, maxZoom)
      lastZoom = value
      onZoom(+pendingZoom.toFixed(3), maxZoom)
      changed = true
    }
    cv.addEventListener(
      'pointerdown',
      (e) => {
        if (opts.current.arrival != null || opts.current.focus || points.size >= 2 || e.button !== 0) return
        cv.focus({ preventScroll: true })
        cv.setPointerCapture(e.pointerId)
        points.set(e.pointerId, { x: e.clientX, y: e.clientY, steps: 0 })
        if (points.size === 2)
          points.forEach((p) => {
            p.steps = Infinity
          })
      },
      { signal },
    )
    cv.addEventListener(
      'pointermove',
      (e) => {
        const p = points.get(e.pointerId)
        if (!p) return
        const x = e.clientX - p.x,
          y = e.clientY - p.y
        if (points.size === 2) {
          for (const b of points.values())
            if (b !== p) {
              const prev = Math.hypot(b.x - p.x, b.y - p.y)
              const next = Math.hypot(b.x - e.clientX, b.y - e.clientY)
              if (prev > 10 && next > 10) scale(next / prev)
            }
        } else {
          ax += ((x / Math.max(w, 300)) * 1.58) / opts.current.zoom
          ay += ((y / Math.max(h, 300)) * 1.27) / opts.current.zoom
        }
        p.steps += Math.abs(x) + Math.abs(y)
        p.x = e.clientX
        p.y = e.clientY
        changed = true
      },
      { signal },
    )
    cv.addEventListener(
      'pointerup',
      (e) => {
        const p = points.get(e.pointerId)
        points.delete(e.pointerId)
        if (p && p.steps < 6) {
          const a = cv.getBoundingClientRect()
          if (hand.tap(e.clientX - a.left, e.clientY - a.top)) wave()
        }
      },
      { signal },
    )
    cv.addEventListener('pointercancel', (e) => points.delete(e.pointerId), { signal })
    cv.addEventListener('lostpointercapture', (e) => points.delete(e.pointerId), { signal })
    cv.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        scale(Math.exp(-limit(e.deltaY * (e.deltaMode ? 16 : 1) * 0.0015, -0.55, 0.55)))
      },
      { signal, passive: false },
    )
    const keys = new Set<string>()
    cv.addEventListener(
      'keydown',
      (e) => {
        if (!e.ctrlKey && !e.metaKey && ['+', '=', '-', '0'].includes(e.key)) {
          e.preventDefault()
          scale(e.key === '-' ? 1 / 1.12 : 1.12, e.key === '0')
          return
        }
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
        points.clear()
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
      const walking = o.arrival != null && !o.media && !reduced.matches && ms - o.arrival < walkMs
      const journey = walking ? Math.max(0, ms - o.arrival!) / 1000 : 0
      if (!walking && tunnel) {
        tunnel.dispose()
        tunnel = undefined
        changed = true
      }
      const high = o.clarity === 'ultra',
        low = o.clarity === 'eco'
      const key = [o.seat, o.reset, o.media, o.free, o.focus, o.opened].join('/')
      const instant = !stamp || reduced.matches
      if (key !== lastReset) {
        cv.tabIndex = o.focus ? -1 : 0
        lastReset = key
        ax = o.media ? (o.pan?.x ?? 0) : 0
        ay = o.media ? (o.pan?.y ?? 0) : 0
        dx = dz = 0
        points.clear()
        lastZoom = 0
        changed = true
      }
      const state = [
        o.seat,
        o.day,
        o.mood,
        o.dim,
        o.media,
        o.held,
        o.zoom,
        o.clarity,
        o.wave,
        o.free,
        o.debug,
        o.playing,
        o.focus,
        o.label,
        o.number,
        o.stick,
        o.reset,
        o.opened,
        o.ignition,
        o.arrival,
        o.ripple,
        o.local,
      ].join(':')
      const gap = prior ? (ms - prior) / 1000 : 0.016
      if (
        !pendingDraw &&
        !changed &&
        !keys.size &&
        stamp === state &&
        ((reduced.matches && !standing && (!o.local || gap < 1 / 24)) || (low && gap < 1 / 31 && !standing))
      )
        return
      const busy = frameBusy()
      // A moved camera still maps the interactive iframe this frame. Only
      // defer the WebGL draw, so the controls do not queue behind the GPU.
      if (busy && !changed && !keys.size && stamp === state) return
      if (!w || changed) {
        w = cv.clientWidth
        h = cv.clientHeight
        aspect = w / h
      }
      if (!w || !h) return
      const dt = Math.min(0.06, gap)
      if (!low && !reduced.matches) quality.sample(gap)
      if (!reduced.matches) quality.elapsed += dt
      prior = ms
      stamp = state
      t += dt
      const profile = quality.profile(w, h, devicePixelRatio, w < 850, !low, o.focus || o.playing)
      if (high)
        profile.ratio = Math.min(
          2,
          devicePixelRatio || 1,
          Math.sqrt((o.playing ? 1700000 : 2800000) / (w * h)),
          Math.max(0.85, Math.floor(quality.scale * 40) / 20),
          [2, 2, 1.85, 1.65][quality.tier],
        )
      if (low) profile.ratio = Math.min(profile.ratio, 1)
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
      if (!o.focus && !walking) {
        ax += yawKey * dt
        ay += pitchKey * dt
        dx = limit(dx + (Number(keys.has('KeyD')) - Number(keys.has('KeyA'))) * dt * 4, -9, 9)
        dz = limit(dz + (Number(keys.has('KeyS')) - Number(keys.has('KeyW'))) * dt * 4, -4, 5)
      }
      ay = limit(ay, -0.64, 0.71)
      ax = limit(ax, -1.7, 1.7)
      if (o.media && !o.focus && o.pan) {
        o.pan.x = ax
        o.pan.y = ay
      }
      const seat = seats[o.seat]
      p.fromArray(seat.eye)
      target.fromArray(seat.look)
      if (o.opened != null && !o.media && o.seat === 0 && !o.free) {
        // The operator's pan takes place during the blackout, before the logo returns.
        const f = T.MathUtils.smoothstep(ms - o.opened, 980, 1940)
        target.x -= 4.8 * f
        target.y -= 4.7 * f
      }
      if (walking) {
        const emergence = T.MathUtils.smoothstep(journey, 6.1, 9.97)
        target.x *= emergence
        target.y += (6 - target.y) * (1 - emergence)
        p.y += 0.32 * (1 - emergence)
        ax = ay = dx = dz = 0
      }
      const yaw = Math.atan2(p.x - target.x, p.z - target.z)
      if (o.media) {
        if (o.focus) p.set(led.x, led.y, led.z + 17)
        target.set(led.x, led.y, led.z)
      } else if (o.free) {
        p.set(Math.sin(ax) * 12 + dx, limit(5 + ay * 7, 1.7, 11), Math.cos(ax) * 10 + 4 + dz)
        target.set(0, 4, -12)
      } else {
        const vec = target.sub(p)
        vec.applyAxisAngle(new T.Vector3(0, 1, 0), ax)
        vec.y += Math.hypot(vec.x, vec.z) * ay
        target.copy(vec.add(p))
      }
      const alpha = instant || walking || o.media ? 1 : damp(dt, 9)
      camera.position.lerp(p, alpha)
      aim.lerp(target, alpha)
      standing = camera.position.distanceToSquared(p) + aim.distanceToSquared(target) > 0.0001
      camera.aspect = aspect
      camera.lookAt(aim)
      let bottom = 0,
        right = w,
        maximum = 3
      if (o.media) {
        const rect = screen.pose(camera, w, h, o.zoom, ax * 0.55, ay * 0.6, o.focus, high, o.local)
        bottom = rect.floor
        right = rect.right
        if (!o.focus) maximum = rect.max
      } else {
        screen.clear()
        if (camera.view?.enabled) camera.clearViewOffset()
        const hfov = seat.name === 'SSS' ? 86 : o.seat === 0 && !o.free ? (aspect < 0.86 ? 45 : 63) : 56
        const vFov = limit(
          (2 * Math.atan(Math.tan((hfov * Math.PI) / 360) / aspect) * 180) / Math.PI,
          46,
          o.seat === 0 && !o.free ? 69 : 86,
        )
        camera.fov = limit(
          (2 * Math.atan(Math.tan((vFov * Math.PI) / 360) / o.zoom) * 180) / Math.PI,
          15,
          104,
        )
        camera.updateProjectionMatrix()
      }
      if (maxZoom !== maximum || o.zoom > maximum) {
        maxZoom = maximum
        onZoom(Math.min(o.zoom, maximum), maximum)
      }
      camera.updateMatrixWorld()
      pendingDraw = busy
      if (busy) return
      const cue = cueAt(o, ms, reduced.matches)
      hand.frame(o, w, h, bottom, right, t, reduced.matches, cue)
      house.frame(
        o,
        t,
        reduced.matches,
        low || (!high && (quality.scale < 0.7 || quality.tier >= 2)),
        cue,
        dt,
      )
      fans.frame(o, t, reduced.matches, baseEye.fromArray(seat.eye), yaw, cue)
      r.info.reset()
      if (!walking || journey >= 4.25) r.render(scene, camera)
      else {
        r.setClearColor(0x648bec)
        r.clear()
        r.setClearColor(0x000000)
      }
      if (walking) {
        tunnel ??= concourse(o.day)
        tunnel.draw(r, journey, aspect)
      }
      if (o.debug) {
        stats.dataset.level = cue.level.toFixed(3)
        stats.dataset.sticks = cue.tip.toFixed(3)
        stats.dataset.laser = cue.rise.toFixed(3)
      }
      if (!reduced.matches || o.local) {
        fence = gpu.fenceSync(gpu.SYNC_GPU_COMMANDS_COMPLETE, 0)
        gpu.flush()
      }
      if (!el.dataset.ready) {
        el.dataset.ready = 'true'
        el.dataset.audience = String(house.count)
      }
      stats.hidden = !o.debug || (o.media && bottom > h - 35)
      if (o.debug && (reduced.matches || ms - latest > 450 || !latest)) {
        const { calls, triangles } = r.info.render
        stats.textContent = [
          reduced.matches ? '정지 화면' : low ? Math.round(1 / gap) + ' FPS' : quality.fps + ' FPS',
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
        points.clear()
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
