import { W, H } from './rooms/draw.js'
import { artDirection, clamp, controlPosition, controlValue } from './art-direction.js'

export async function loadRoom(id) {
  return import(`./rooms/${id}.js`)
}

const motionPreference = () => matchMedia('(prefers-reduced-motion: reduce)')
const narrowScreen = () => matchMedia('(max-width: 700px)')
const lowPower = () => (navigator.deviceMemory && navigator.deviceMemory <= 2) || navigator.connection?.saveData

function surfaceValue(kind, x, y) {
  switch (kind) {
    case 'y': return y
    case 'lift': return 1 - y
    case 'diagonal': return clamp(x * .68 + (1 - y) * .32)
    case 'radius': return clamp(Math.hypot(x - .5, y - .5) * 1.58)
    case 'angle': return ((Math.atan2(y - .5, x - .5) / (Math.PI * 2)) + 1) % 1
    default: return x
  }
}

export function attachStage({area, range, room, scene, signal, onError, onValue}) {
  const canvas = area.querySelector('canvas')
  const handle = area.querySelector('.stage-handle')
  const print = area.querySelector('.stage-picture')
  const c = canvas.getContext('2d', {alpha:false})
  if (!c) return onError()

  const motion = motionPreference()
  const narrow = narrowScreen()
  const save = lowPower() || document.body.hasAttribute('data-less') || document.body.hasAttribute('data-still')
  const {placement, paint} = scene
  const direction = artDirection[room.id]
  const steps = direction.gesture === 'steps'
  const max = steps ? 11 : 100
  const cycle = direction.gesture === 'orbit'
  const exposure = direction.gesture === 'exposure'

  area.style.setProperty('--room-ground', placement.tone)
  area.style.setProperty('--grain-strength', placement.grain)
  area.dataset.reveal = placement.direction
  handle.hidden = false

  let visible = true, frame = 0, invalid = true, readScroll = true
  let last = 0, failed = false, bounds, drag, moved = false
  const now = {value:steps ? Math.round(room.rest * max) / max : room.rest,x:.5,y:.5,scroll:0}
  const target = {...now}
  const keys = Object.keys(now)

  function invalidate() {
    if (frame || !visible || document.hidden || signal.aborted || failed) return
    frame = requestAnimationFrame(draw)
  }

  function draw(time) {
    frame = 0
    if (!visible || document.hidden || signal.aborted || failed) return
    if (invalid || readScroll) bounds = area.getBoundingClientRect()
    if (invalid) {
      const width = Math.max(1,bounds.width)
      const height = Math.max(1,bounds.height)
      const scale = Math.min(save ? 1 : 1.55, devicePixelRatio || 1, 1400 / width, 1000 / height)
      const pixels = [Math.max(1,Math.round(width * scale)),Math.max(1,Math.round(height * scale))]
      if (canvas.width !== pixels[0] || canvas.height !== pixels[1]) {
        canvas.width = pixels[0]
        canvas.height = pixels[1]
      }
      invalid = false
    }
    if (readScroll) {
      target.scroll = motion.matches || save ? 0 : clamp(-bounds.top / Math.max(bounds.height * .7,1))
      readScroll = false
    }

    const elapsed = Math.min(50,time - (last || time - 16))
    const step = motion.matches || save ? 1 : 1 - Math.exp(-elapsed / (placement.pace / 3))
    let moving = false
    for (const key of keys) {
      const circular = cycle && key === 'value'
      let delta = target[key] - now[key]
      if (circular && Math.abs(delta) > .5) delta -= Math.sign(delta)
      if (Math.abs(delta) > .002) {
        now[key] += delta * step
        if (circular) now[key] = (now[key] + 1) % 1
        moving = true
      } else now[key] = target[key]
    }

    c.setTransform(canvas.width / W,0,0,canvas.height / H,0,0)
    try {
      paint(c,{...now,mobile:narrow.matches})
      const control = controlPosition(direction,now.value,narrow.matches)
      handle.style.transform = `translate3d(${control.x * bounds.width}px,${control.y * bounds.height}px,0) translate(-50%,-50%)`
      if (print && !motion.matches && !save) {
        print.style.setProperty('--picture-x',`${(now.x - .5) * 5}px`)
        print.style.setProperty('--picture-y',`${(now.y - .5) * 4}px`)
      }
      if (moving && step !== 1) {
        last = time
        invalidate()
      } else last = 0
    } catch {
      failed = true
      handle.hidden = true
      onError()
    }
  }

  function stop() {
    cancelAnimationFrame(frame)
    last = frame = 0
  }

  function resize() {
    invalid = readScroll = true
    invalidate()
  }

  function setValue(value, source) {
    const scaleValue = Math.round(clamp(value) * max)
    target.value = steps ? scaleValue / max : clamp(value)
    range.value = scaleValue
    range.style.setProperty('--fill',`${target.value * 100}%`)
    handle.setAttribute('aria-valuenow',scaleValue)
    if (source) onValue?.(target.value,source)
    invalidate()
  }

  function point(event) {
    if (!bounds || readScroll) bounds = area.getBoundingClientRect()
    const x = clamp((event.clientX - bounds.left) / Math.max(1,bounds.width))
    const y = clamp((event.clientY - bounds.top) / Math.max(1,bounds.height))
    target.x = x
    target.y = y
    return {x,y}
  }

  function applyHandle(event) {
    const {x,y} = point(event)
    setValue(controlValue(direction,x,y,narrow.matches),'gesture')
  }

  range.addEventListener('input',() => setValue(Number(range.value) / max,'range'),{signal})
  handle.addEventListener('pointerdown',event => {
    if (event.button !== 0 || !event.isPrimary) return
    event.stopPropagation()
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY}
    moved = false
    handle.setPointerCapture?.(event.pointerId)
  },{signal})
  handle.addEventListener('pointermove',event => {
    if (drag?.id !== event.pointerId) return
    event.stopPropagation()
    if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y) > 4) moved = true
    if (moved) applyHandle(event)
  },{signal})
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    handle.addEventListener(type,event => {
      if (drag?.id === event.pointerId) drag = null
    },{signal})
  }
  handle.addEventListener('click',event => {
    event.stopPropagation()
    if (!moved) {
      const next = target.value + (steps ? 1 / max : exposure ? .22 : .12)
      setValue(next > 1.001 ? 0 : next,'gesture')
    }
    moved = false
  },{signal})
  handle.addEventListener('keydown',event => {
    const key = event.key
    if (!['ArrowLeft','ArrowDown','ArrowUp','ArrowRight','Home','End'].includes(key)) return
    event.preventDefault()
    const delta = steps ? 1 / max : .05
    const value = key === 'Home' ? 0 : key === 'End' ? 1 :
      target.value + (key === 'ArrowLeft' || key === 'ArrowDown' ? -delta : delta)
    setValue(value,'keys')
  },{signal})

  area.addEventListener('pointermove',event => {
    if (drag || event.pointerType !== 'mouse' || motion.matches || save || event.target === handle) return
    const {x,y} = point(event)
    if (exposure) setValue(surfaceValue(placement.input,x,y),'light')
    else invalidate()
  },{passive:true,signal})

  area.addEventListener('click',event => {
    if (!event.detail || event.target.closest('button,[role="slider"]')) return
    const {x,y} = point(event)
    setValue(steps ? controlValue(direction,x,y,narrow.matches) : surfaceValue(placement.input,x,y),'gesture')
  },{signal})

  window.addEventListener('scroll',() => {
    if (!visible || motion.matches || save) return
    readScroll = true
    invalidate()
  },{passive:true,signal})
  window.addEventListener('resize',resize,{passive:true,signal})
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) stop()
    else resize()
  },{signal})
  motion.addEventListener('change',() => {
    if (motion.matches) {
      target.scroll = 0
      print?.style.removeProperty('--picture-x')
      print?.style.removeProperty('--picture-y')
    }
    invalidate()
  },{signal})
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
  const sightline = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) resize()
    else stop()
  }) : null
  observer?.observe(area)
  sightline?.observe(area)
  signal.addEventListener('abort',() => {
    observer?.disconnect()
    sightline?.disconnect()
    stop()
  },{once:true})
  document.fonts?.ready.then(invalidate)
  setValue(now.value)
}

export function attachSwipe(host, move, signal) {
  let start = null
  host.addEventListener('pointerdown',event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return
    start = {x:event.clientX,y:event.clientY,id:event.pointerId,t:performance.now()}
  },{passive:true,signal})
  host.addEventListener('pointercancel',() => { start = null },{passive:true,signal})
  host.addEventListener('pointerup',event => {
    if (!start || event.pointerId !== start.id) return
    const dx = event.clientX - start.x, dy = event.clientY - start.y
    const elapsed = performance.now() - start.t
    start = null
    if (elapsed < 850 && Math.abs(dx) >= 52 && Math.abs(dx) > Math.abs(dy) * 1.65) move(dx > 0 ? -1 : 1)
  },{passive:true,signal})
}
