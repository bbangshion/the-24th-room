import { useEffect, useRef } from 'react'
import type { PointerEvent } from 'react'
import { observeOrientation } from './orientation'

import { animateOptical, cancelOptical, observeOptical } from './opticalFrames'

const motion = '(prefers-reduced-motion: reduce)'
const clamp = (number: number) => Math.min(1, Math.max(-1, number))

export function useHolographicTilt() {
  const root = useRef<HTMLSpanElement>(null)
  const bounds = useRef<DOMRect | null>(null)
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
      node!.style.setProperty('--lenticular', `${Math.max(0,(Math.abs(x)-.24)*.92).toFixed(3)}`)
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
        node!.removeAttribute('data-interpolating')
        draw()
        if (!hovered && x === 0 && y === 0) node!.removeAttribute('data-moving')
        return false
      }
      draw()
      return true
    }

    function clear() {
      cancelOptical(animate)
      hovered = false
      x = 0; y = 0; targetX = 0; targetY = 0; velocityX = 0; velocityY = 0; previous = 0
      node!.removeAttribute('data-moving')
      node!.removeAttribute('data-interpolating')
      draw()
    }

    function aim(nextX: number, nextY: number) {
      if (!visible || preference.matches || document.hidden) return
      targetX = clamp(nextX); targetY = clamp(nextY)
      if (targetX !== 0 || targetY !== 0) node!.setAttribute('data-moving', '')
      if (targetX !== x || targetY !== y || velocityX || velocityY) {
        node!.setAttribute('data-interpolating','')
        animateOptical(animate,hovered?2:0,clear)
      }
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
        if (event.pointerType === 'touch' || preference.matches) return
        const rect = bounds.current ??= event.currentTarget.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        if (!visible) { visible=true; syncSensor() }
        hovered = true
        aim((event.clientX - rect.left) * 2 / rect.width - 1, (event.clientY - rect.top) * 2 / rect.height - 1)
      },
      rest() {
        bounds.current=null
        hovered = false
        aim(0, 0)
      },
    }
    const unobserve = observeOptical(node, next => { visible = next; bounds.current=null; syncSensor() })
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
