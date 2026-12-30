import type { Moment } from '../haus/moments'
let pending: Moment | undefined
let timer: number
export function queueMemory(m: Moment) {
  pending = m
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    pending = undefined
  }, 12000)
}
export const pendingMemory = () => pending
