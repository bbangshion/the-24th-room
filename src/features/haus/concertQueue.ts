import catalog from './andless.json'
const programs = catalog.lists
export type Queue = {
  origin?: { list:number; at:number }
  checks?: boolean
  seen?: string[]
  exact?: boolean
  list: number
  at: number
  start: number
  left: number
  retries: number
}
export function forward(q: Queue): Queue | null {
  let {list,at}=q.origin??q
  let left=q.left
  const seen=q.seen && Array.from(new Set([...q.seen,programs[list].ids[at],programs[q.list].ids[q.at]]))
  while (left > 0) {
    at += 1
    if (at >= programs[list].ids.length) {
      if (--left <= 0) return null
      list = (list + 1) % programs.length
      at = q.checks ? 0 : programs[list].opening
    }
    if (!seen?.includes(programs[list].ids[at]))
      return { list, at, left, seen, checks: q.checks, start: 0, retries: 0 }
  }
  return null
}
