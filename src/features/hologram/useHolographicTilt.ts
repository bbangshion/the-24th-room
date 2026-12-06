import { useEffect, useRef } from 'react'
import type { PointerEvent } from 'react'
import { observeOrientation } from './orientation'

type Tick = (now: number) => boolean
type Visibility = (visible: boolean) => void
const motion = '(prefers-reduced-motion: reduce)'
const observers = new Map<HTMLElement, Visibility>()
const ticks = new Set<Tick>()
let intersection: IntersectionObserver | undefined
let frame = 0

function step(now: number) {
  frame = 0
  for (const tick of ticks) {
    if (!tick(now)) ticks.delete(tick)
  }
  if (ticks.size) frame = requestAnimationFrame(step)
}

function resume(tick: Tick) {
  ticks.add(tick)
  if (!frame) frame = requestAnimationFrame(step)
}

function stop(tick: Tick) {
  ticks.delete(tick)
  if (frame && !ticks.size) {
    cancelAnimationFrame(frame)
    frame = 0
  }
}

function observe(element: HTMLElement, callback: Visibility) {
  if (typeof IntersectionObserver !== 'function') {
    // Unsupported browsers keep a static foil treatment.
    return () => callback(false)
  }
  intersection ??= new IntersectionObserver(entries => {
    for (const entry of entries) {
      observers.get(entry.target as HTMLElement)?.(entry.isIntersecting && entry.intersectionRatio > 0)
    }
  })
  intersection.observe(element)
  observers.set(element, callback)
  return () => {
    intersection?.unobserve(element)
    observers.delete(element)
    if (!observers.size) {
      intersection?.disconnect()
      intersection = undefined
    }
  }
}

const clamp = (number: number) => Math.min(1, Math.max(-1, number))

export function useHolographicTilt() {
  const root = useRef<HTMLSpanElement>(null)
  const handle = useRef<{ pointer: (event: PointerEvent<HTMLSpanElement>) => void; rest: () => void }>(null)

  useEffect(() => {
    const node = root.current
    if (!node) return
    const preference = window.matchMedia(motion)
    let visible = false
    let hovered = false
    let x = 0, y = 0, targetX = 0, targetY = 0, velocityX = 0, velocityY = 0, previous = 0
    let gyroCleanup: (() => void) | undefined

    function draw() {
      node!.style.setProperty('--pointer-x', `${(x * 50 + 50).toFixed(2)}%`)
      node!.style.setProperty('--pointer-y', `${(y * 50 + 50).toFixed(2)}%`)
      node!.style.setProperty('--tilt-x', `${(-y * 10).toFixed(2)}deg`)
      node!.style.setProperty('--tilt-y', `${(x * 11).toFixed(2)}deg`)
    }

    function animate(now: number) {
      if (!visible || preference.matches || document.hidden) {
        clear()
        return false
      }
      const elapsed = previous ? Math.min((now - previous) / 1000, .032) : 1 / 60
      previous = now
      const steps = Math.max(1, Math.ceil(elapsed / .008))
      const dt = elapsed / steps
      for (let index = 0; index < steps; index++) {
        velocityX += ((targetX - x) * 210 - velocityX * 25) * dt
        velocityY += ((targetY - y) * 210 - velocityY * 25) * dt
        x += velocityX * dt
        y += velocityY * dt
      }
      if (Math.max(Math.abs(x - targetX), Math.abs(y - targetY), Math.abs(velocityX), Math.abs(velocityY)) < .002) {
        x = targetX; y = targetY; velocityX = 0; velocityY = 0; previous = 0
        draw()
        if (!hovered && x === 0 && y === 0) node!.removeAttribute('data-moving')
        return false
      }
      draw()
      return true
    }

    function clear() {
      stop(animate)
      hovered = false
      x = 0; y = 0; targetX = 0; targetY = 0; velocityX = 0; velocityY = 0; previous = 0
      node!.removeAttribute('data-moving')
      draw()
    }

    function aim(nextX: number, nextY: number) {
      if (!visible || preference.matches || document.hidden) return
      targetX = clamp(nextX); targetY = clamp(nextY)
      if (targetX !== 0 || targetY !== 0) node!.setAttribute('data-moving', '')
      if (targetX !== x || targetY !== y || velocityX || velocityY) resume(animate)
      else if (!hovered && x===0 && y===0) node!.removeAttribute('data-moving')
    }

    function syncSensor() {
      gyroCleanup?.()
      gyroCleanup = undefined
      if (!visible || preference.matches) clear()
      else gyroCleanup = observeOrientation(position => { if (!hovered) aim(position.x, position.y) })
    }

    handle.current = {
      pointer(event) {
        if (event.pointerType === 'touch' || !visible || preference.matches) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (!bounds.width || !bounds.height) return
        hovered = true
        aim((event.clientX - bounds.left) * 2 / bounds.width - 1, (event.clientY - bounds.top) * 2 / bounds.height - 1)
      },
      rest() {
        hovered = false
        aim(0, 0)
      },
    }
    const unobserve = observe(node, next => { visible = next; syncSensor() })
    preference.addEventListener('change', syncSensor)
    return () => {
      unobserve()
      gyroCleanup?.()
      preference.removeEventListener('change', syncSensor)
      handle.current = null
      clear()
    }
  }, [])

  return {
    ref: root,
    onPointerMove: (event: PointerEvent<HTMLSpanElement>) => handle.current?.pointer(event),
    onPointerLeave: () => handle.current?.rest(),
    onPointerCancel: () => handle.current?.rest(),
  }
}
