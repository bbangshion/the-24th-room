type Tick = (now: number) => boolean
type Visibility = (visible: boolean) => void
const callbacks = new Map<HTMLElement, Visibility>()
const active = new Map<Tick, { priority: number; discard: () => void }>()
const maximumActive = 3
let observer: IntersectionObserver | undefined
let frame = 0

function paint(now: number) {
  frame = 0
  for (const tick of active.keys()) if (!tick(now)) active.delete(tick)
  if (active.size) frame = requestAnimationFrame(paint)
}

export function cancelOptical(tick: Tick) {
  active.delete(tick)
  if (!active.size && frame) { cancelAnimationFrame(frame); frame = 0 }
}

export function animateOptical(tick: Tick, priority: number, discard: () => void) {
  if (!active.has(tick) && active.size >= maximumActive) {
    const weakest = [...active].sort(([,a],[,b]) => a.priority - b.priority)[0]
    if (weakest[1].priority >= priority) { discard(); return }
    cancelOptical(weakest[0])
    weakest[1].discard()
  }
  active.set(tick, { priority, discard })
  if (!frame) frame = requestAnimationFrame(paint)
}

function idle() {
  if (!document.hidden) return
  for (const [tick, state] of active) {
    cancelOptical(tick)
    state.discard()
  }
}
export function observeOptical(node: HTMLElement, callback: Visibility) {
  if (!callbacks.size) document.addEventListener('visibilitychange', idle)
  callbacks.set(node, callback)
  if (typeof IntersectionObserver === 'function') {
    observer ??= new IntersectionObserver(entries => {
      for (const entry of entries) callbacks.get(entry.target as HTMLElement)?.(entry.isIntersecting)
    })
    observer.observe(node)
  } else callback(true)
  return () => {
    observer?.unobserve(node)
    callbacks.delete(node)
    if (callbacks.size) return
    document.removeEventListener('visibilitychange', idle)
    observer?.disconnect()
    observer = undefined
  }
}
