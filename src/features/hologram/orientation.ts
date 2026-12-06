import { useSyncExternalStore } from 'react'

type SensorState = 'off' | 'pending' | 'on' | 'denied' | 'unavailable'
type Position = { x: number; y: number }
type Sensor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<PermissionState> }

let state: SensorState = 'off'
let request = 0
let listening = false
let centre: Position | undefined
const observers = new Set<() => void>()
const receivers = new Set<(position: Position) => void>()
const clamp = (number: number) => Math.max(-1, Math.min(1, number))

function orientation(event: DeviceOrientationEvent) {
  const { beta, gamma } = event
  if (beta === null || gamma === null || !Number.isFinite(beta) || !Number.isFinite(gamma)) return
  const angle = (window.screen.orientation?.angle ?? (typeof window.orientation === 'number' ? window.orientation : 0)) * Math.PI / 180
  const x = gamma * Math.cos(angle) + beta * Math.sin(angle)
  const y = beta * Math.cos(angle) - gamma * Math.sin(angle)
  centre ??= { x, y }
  const position = { x: clamp((x - centre.x) / 28), y: clamp((y - centre.y) / 28) }
  for (const receiver of receivers) receiver(position)
}

function updateListener() {
  const next = state === 'on' && receivers.size > 0 && !document.hidden
  if (next === listening) return
  listening = next
  centre = undefined
  if (next) window.addEventListener('deviceorientation', orientation, { passive: true })
  else {
    window.removeEventListener('deviceorientation', orientation)
    for (const receiver of receivers) receiver({ x: 0, y: 0 })
  }
}

function publish(next: SensorState) {
  state = next
  updateListener()
  for (const observer of observers) observer()
}

export function observeOrientation(receiver: (position: Position) => void) {
  if (receivers.size === 0) document.addEventListener('visibilitychange', updateListener)
  receivers.add(receiver)
  updateListener()
  return () => {
    receivers.delete(receiver)
    if (receivers.size === 0) document.removeEventListener('visibilitychange', updateListener)
    updateListener()
  }
}

export async function toggleOrientation() {
  const token = ++request
  if (state === 'on' || state === 'pending') {
    publish('off')
    return
  }
  const api = window.DeviceOrientationEvent as Sensor | undefined
  if (!window.isSecureContext || !api) {
    publish('unavailable')
    return
  }
  publish('pending')
  try {
    const permission = api.requestPermission ? await api.requestPermission() : 'granted'
    if (token === request) publish(permission === 'granted' ? 'on' : 'denied')
  } catch {
    if (token === request) publish('denied')
  }
}

function subscribe(observer: () => void) {
  observers.add(observer)
  return () => { observers.delete(observer) }
}
const snapshot = () => state
export const useOrientation = () => useSyncExternalStore(subscribe, snapshot, snapshot)
