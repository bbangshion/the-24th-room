import { useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { animateOptical, cancelOptical, observeOptical } from './opticalFrames'

const wrap = (angle: number) => (angle % 360 + 360) % 360
const nearBack = (angle: number) => Math.cos(angle * Math.PI / 180) < 0
type Gesture = { pointer: number; startX: number; startY: number; origin: number; width: number; horizontal: boolean }
type Controls = { down: (event: PointerEvent<HTMLButtonElement>) => void; move: (event: PointerEvent<HTMLButtonElement>) => void
  end: (event: PointerEvent<HTMLButtonElement>, cancelled: boolean) => void; turn: (delta: number) => void; click: () => void }

export function useOpticalRotation() {
  const scene = useRef<HTMLButtonElement>(null)
  const controls = useRef<Controls | null>(null)
  const [back, setBack] = useState(false)
  useLayoutEffect(() => {
    const element = scene.current
    if (!element) return
    const node: HTMLButtonElement = element
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let angle = 0, target = 0, last = 0
    let visible = true
    let gesture: Gesture | undefined
    let ignoreClick = false
    const draw = () => {
      const light = Math.sin(angle * Math.PI / 180)
      node.style.setProperty('--optical-spin', `${angle.toFixed(2)}deg`)
      node.style.setProperty('--pointer-x', `${(50 + light * 45).toFixed(1)}%`)
      node.style.setProperty('--lenticular', Math.max(0, (Math.abs(light) - .25) * .96).toFixed(3))
    }
    function settle() {
      cancelOptical(tick)
      angle = target = wrap(target)
      last = 0
      draw()
      node.removeAttribute('data-spinning')
    }
    function tick(now: number) {
      if (document.hidden || !visible || reduced.matches) { settle(); return false }
      const delta = last ? Math.min(40, now - last) : 16
      last = now
      angle += (target - angle) * (1 - Math.exp(-delta / (gesture?.horizontal ? 29 : 76)))
      if (Math.abs(angle - target) < .4) {
        if (!gesture?.horizontal) settle()
        else { angle = target; draw() }
        return false
      }
      draw()
      return true
    }
    function animate() {
      if (reduced.matches || !visible || document.hidden) { settle(); return }
      node.setAttribute('data-spinning', '')
      animateOptical(tick, 3, settle)
    }
    function face(next: number) {
      target = next
      setBack(nearBack(target))
      animate()
    }
    controls.current = {
      down(event) {
        if (!event.isPrimary || event.button !== 0) return
        ignoreClick = false
        if (reduced.matches) return
        gesture = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY,
          origin: angle, width: node.getBoundingClientRect().width || 1, horizontal: false }
      },
      move(event) {
        if (!gesture || gesture.pointer !== event.pointerId) return
        const dx = event.clientX - gesture.startX
        const dy = event.clientY - gesture.startY
        if (!gesture.horizontal) {
          if (Math.abs(dx) < 7 || Math.abs(dx) <= Math.abs(dy)) return
          gesture.horizontal = true
          try { node.setPointerCapture(event.pointerId) } catch { /* A cancelled pointer has no capture */ }
        }
        target = gesture.origin + dx * 360 / gesture.width
        animate()
      },
      end(event, cancelled) {
        if (gesture?.pointer !== event.pointerId) return
        const finished = gesture
        gesture = undefined
        if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId)
        if (!finished.horizontal) return
        ignoreClick = true
        face(Math.round((cancelled ? finished.origin : target) / 180) * 180)
      },
      turn(delta) { face(Math.round(target / 180) * 180 + delta) },
      click() {
        if (ignoreClick) { ignoreClick = false; return }
        face(Math.round(target / 180) * 180 + 180)
      },
    }
    const unobserve = observeOptical(node, next => { visible = next; if (!next) settle() })
    const preferenceChanged = () => {
      if (reduced.matches && gesture) {
        const pointer = gesture.pointer
        gesture = undefined
        if (node.hasPointerCapture(pointer)) node.releasePointerCapture(pointer)
        face(Math.round(target / 180) * 180)
      } else if (reduced.matches) settle()
    }
    reduced.addEventListener('change', preferenceChanged)
    return () => {
      controls.current = null
      unobserve()
      cancelOptical(tick)
      reduced.removeEventListener('change', preferenceChanged)
    }
  }, [])

  return {
    back, flip: () => controls.current?.turn(180),
    button: {
      ref: scene,
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        if (event.detail === 0) controls.current?.turn(180)
        else controls.current?.click()
      },
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => controls.current?.down(event),
      onPointerMove: (event: PointerEvent<HTMLButtonElement>) => controls.current?.move(event),
      onPointerUp: (event: PointerEvent<HTMLButtonElement>) => controls.current?.end(event, false),
      onPointerLeave: (event: PointerEvent<HTMLButtonElement>) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) controls.current?.end(event, true)
      },
      onPointerCancel: (event: PointerEvent<HTMLButtonElement>) => controls.current?.end(event, true),
      onLostPointerCapture: (event: PointerEvent<HTMLButtonElement>) => controls.current?.end(event, true),
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        controls.current?.turn(event.key === 'ArrowLeft' ? -180 : 180)
      },
    },
  }
}
