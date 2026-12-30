import catalog from '../haus/andless.json'
type ClipId = keyof typeof catalog.videos
type Camera = { list: number; at: number; id: string; name: string }
export type Pair = { master: Camera; focus: Camera }
export function pairAt(list: number, at: number): Pair | undefined {
  const program = catalog.lists[list],
    id = program?.ids[at]
  if (!id) return
  const v = catalog.videos[id as ClipId]
  if (!v || /사운드체크|멘트|포토타임|VCR/.test(v.title)) return
  const matches = new Map<string, Camera>()
  catalog.lists.forEach((p, n) => {
    if (p.day !== program.day) return
    p.ids.forEach((key, i) => {
      const b = catalog.videos[key as ClipId]
      if (v.title !== b.title || v.unit !== b.unit) return
      if (!matches.has(key) || list === n) matches.set(key, { list: n, at: i, id: key, name: b.member })
    })
  })
  const master = [...matches.values()].filter((c) => !c.name),
    focus = [...matches.values()].filter((c) => c.name)
  if (master.length === 1 && focus.length === 1) return { master: master[0], focus: focus[0] }
}
export function keyOf(pair: Pair) {
  return 'wav15.camera.' + pair.master.id + '.' + pair.focus.id
}
export function cachedDelay(pair: Pair) {
  try {
    const raw = localStorage.getItem(keyOf(pair))
    return raw !== null && Number.isInteger(Number(raw)) && Math.abs(Number(raw)) <= 180 ? Number(raw) : null
  } catch {
    return null
  }
}
export function timeAt(seconds: number, toFocus: boolean, correction: number) {
  return Math.max(0, Math.floor(seconds) + (toFocus ? correction : -correction))
}
