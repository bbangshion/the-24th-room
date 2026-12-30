// On a flat floor the horizontal section of the upright player capsule is a disc.
// Low pieces such as tables still block the capsule, overhead fixtures do not.
export type Point = { x: number; z: number }
export type Obstacle = { x: number; z: number; w: number; d: number }
export const radius = 0.22
export const limit = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
export const ease = (u: number) => u * u * (3 - 2 * u)
export const damp = (seconds: number, speed: number) => 1 - Math.exp(-speed * seconds)
export const curve = (r: number) => Math.pow(limit((r - 0.13) / 0.87, 0, 1), 1.55)
export const walkSpeed = 1.4
export function bounds(width: number, depth: number, blocks: Obstacle[]) {
  const side = width / 2 - radius - 0.072,
    end = depth / 2 - radius - 0.072
  function resolve(p: Point) {
    for (let pass = 0; pass < 3; pass++) {
      p.x = limit(p.x, -side, side)
      p.z = limit(p.z, -end, end)
      let touched = false
      for (const o of blocks) {
        const x = p.x - o.x,
          z = p.z - o.z,
          dx = x - limit(x, -o.w / 2, o.w / 2),
          dz = z - limit(z, -o.d / 2, o.d / 2)
        const len2 = dx * dx + dz * dz
        if (len2 >= radius * radius) continue
        touched = true
        if (len2 > 1e-12) {
          const k = radius / Math.sqrt(len2) - 1
          p.x += dx * k
          p.z += dz * k
        } else if (o.w / 2 - Math.abs(x) < o.d / 2 - Math.abs(z)) {
          p.x = o.x + Math.sign(x || 1) * (o.w / 2 + radius)
        } else p.z = o.z + Math.sign(z || 1) * (o.d / 2 + radius)
      }
      if (!touched) break
    }
    p.x = limit(p.x, -side, side)
    p.z = limit(p.z, -end, end)
  }
  function move(p: Point, x: number, z: number) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x, z) / 0.075))
    for (let n = 0; n < steps; n++) {
      p.x += x / steps
      p.z += z / steps
      resolve(p)
    }
  }
  function clear(a: Point, b: Point) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.065)
    for (let i = 1; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n,
        z = a.z + ((b.z - a.z) * i) / n
      const p = { x, z }
      resolve(p)
      if (Math.hypot(p.x - x, p.z - z) > 0.001) return false
    }
    return true
  }
  // Generate only on a floor tap. Join visible, walkable corners around furniture.
  function route(a: Point, b: Point) {
    resolve(b)
    if (clear(a, b)) return [b]
    const points = [a, b]
    for (const o of blocks)
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const p = { x: o.x + (o.w / 2 + radius + 0.03) * sx, z: o.z + (o.d / 2 + radius + 0.03) * sz }
          if (clear(p, { x: p.x + 0.00001, z: p.z })) points.push(p)
        }
    const dist = points.map(() => Infinity),
      from: number[] = [],
      visited = new Set<number>()
    dist[0] = 0
    for (;;) {
      let k = -1,
        best = Infinity
      for (let i = 0; i < points.length; i++)
        if (!visited.has(i) && dist[i] < best) {
          k = i
          best = dist[i]
        }
      if (k < 0) return []
      if (k === 1) break
      visited.add(k)
      const p = points[k]
      points.forEach((q, j) => {
        const v = best + Math.hypot(p.x - q.x, p.z - q.z)
        if (!visited.has(j) && v < dist[j] && clear(p, q)) {
          dist[j] = v
          from[j] = k
        }
      })
    }
    const out = []
    for (let i = 1; i; i = from[i]) out.unshift(points[i])
    return out
  }
  return { move, route, resolve }
}

export function input(
  canvas: HTMLCanvasElement,
  blocked: () => boolean,
  wake: (keep?: boolean) => void,
  tap: (x: number, y: number) => void,
  look: (x: number, y: number) => void,
  zoom: (n: number) => void,
) {
  const keys = new Set<string>(),
    events = new AbortController(),
    opt = { signal: events.signal }
  const pad = document.createElement('div')
  pad.className = 'hsJoystick'
  pad.setAttribute('aria-hidden', 'true')
  const knob = document.createElement('i')
  pad.append(knob)
  canvas.after(pad)
  type Press = { x: number; y: number; px: number; py: number; id: number; moved: boolean }
  let walk: Press | undefined, pan: Press | undefined
  const stick = { x: 0, z: 0 }
  function release() {
    walk = undefined
    stick.x = stick.z = 0
    pad.classList.remove('on')
  }
  function reset() {
    release()
    pan = undefined
    keys.clear()
  }
  const codes = /^(Key[WASD]|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        !codes.test(e.code) ||
        blocked() ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement
      )
        return
      if (!e.code.startsWith('Shift')) e.preventDefault()
      keys.add(e.code)
      wake()
    },
    opt,
  )
  window.addEventListener(
    'keyup',
    (e) => {
      keys.delete(e.code)
    },
    opt,
  )
  window.addEventListener('blur', reset, opt)
  document.addEventListener('visibilitychange', reset, opt)
  const locked=()=>document.pointerLockElement===canvas
  document.addEventListener('pointerlockchange',()=>{reset();canvas.toggleAttribute('data-free',locked());wake()},opt)
  document.addEventListener('mousemove',e=>{
    if(!locked()||blocked()||(!e.movementX&&!e.movementY))return
    look(e.movementX,e.movementY); wake()
  },opt)
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (blocked() || e.button !== 0) return
      if(locked()){
        const b=canvas.getBoundingClientRect()
        tap(b.x+b.width/2,b.y+b.height/2);return
      }
      const rect = canvas.getBoundingClientRect()
      const p = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, moved: false }
      if (e.pointerType !== 'mouse' && e.clientX - rect.left < rect.width * 0.47) {
        if (walk) return
        walk = p
        pad.style.left = e.clientX - rect.left + 'px'
        pad.style.top = e.clientY - rect.top + 'px'
        knob.style.transform = 'none'
        pad.classList.add('on')
      } else {
        if (pan) return
        pan = p
      }
      canvas.setPointerCapture(e.pointerId)
      wake()
    },
    opt,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (blocked()) {
        reset()
        return
      }
      const p = e.pointerId === walk?.id ? walk : e.pointerId === pan?.id ? pan : undefined
      if (!p) return
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y,
        dist = Math.hypot(dx, dy)
      if (dist > 6) p.moved = true
      if (!p.moved) return
      if (p === walk) {
        const r = limit(dist / 48, 0, 1),
          scale = 1 / Math.max(dist, 0.001)
        stick.x = dx * scale * curve(r)
        stick.z = dy * scale * curve(r)
        knob.style.transform = 'translate(' + dx * r * scale * 35 + 'px,' + dy * r * scale * 35 + 'px)'
      } else {
        look(e.clientX - p.px, e.clientY - p.py)
        p.px = e.clientX
        p.py = e.clientY
      }
      wake()
    },
    opt,
  )
  // A canvas tap is resolved on pointerup. Android may otherwise send a
  // compatibility click to the sheet that has just appeared under the finger.
  canvas.addEventListener(
    'touchend',
    (event) => {
      if (event.cancelable) event.preventDefault()
    },
    { ...opt, passive: false },
  )
  function end(e: PointerEvent) {
    const p = e.pointerId === walk?.id ? walk : e.pointerId === pan?.id ? pan : undefined
    if (!p) return
    if (p === walk) release()
    else pan = undefined
    if (e.type === 'pointerup' && !p.moved && !blocked()) tap(e.clientX, e.clientY)
    wake(true)
  }
  for (const name of ['pointerup', 'lostpointercapture', 'pointercancel'] as const)
    canvas.addEventListener(name, end, opt)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!blocked()) {
        e.preventDefault()
        zoom(e.deltaY)
        wake()
      }
    },
    { ...opt, passive: false },
  )
  return {
    keys,
    stick,
    reset,
    looking: () => !!pan?.moved,
    dispose() {
      events.abort()
      reset()
      pad.remove()
    },
  }
}
