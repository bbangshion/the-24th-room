import type { MemberId, Objekt, Photo } from '../../data/model'

const start = Date.UTC(2026, 11, 28)
const first = [21, 19, 20, 12]
export const order = [
  ...first,
  ...Array.from({ length: 24 }, (_, i) => i + 1).filter((i) => !first.includes(i)),
].map((n) => ('S' + String(n).padStart(2, '0')) as MemberId)
export const issueWeek = (date: string) => Math.max(0, Math.floor((Date.parse(date) - start) / 604800000)) || 0
export const issueDate = (week: number) => new Date(start + week * 604800000).toISOString().slice(0, 10)
export const issueMember = (week: number) => order[week % 24]
export const fileFor = (id: MemberId) => 'portraits/dec26/andless-' + id.toLowerCase() + '-1-hd.webp'
export const editionUrl = (member: MemberId) => '#/home/editions?member=' + member
export const albumUrl = (member?: MemberId) => '#/home/collection' + (member ? '?member=' + member : '')
export const diaryUrl = '#/my/memories'
export const pad = (n: number) => String(n).padStart(2, '0')
export const pocketsPerPage = 6
// Partial releases keep the same 24 numbered slots. Never move a card to fill a gap.
export function seriesStartPage(slots: readonly { id?: MemberId; item?: Objekt }[], member?: MemberId) {
  const target = member ? slots.findIndex((slot) => slot.id === member && !!slot.item) : -1
  const index = target >= 0 ? target : slots.findIndex((slot) => !!slot.item)
  return Math.floor(Math.max(0, index) / pocketsPerPage)
}
export function seriesFor(rows: Objekt[], item: Objekt) {
  const slots = new Map<MemberId, Objekt>()
  for (const o of rows)
    if (
      o.season === item.season &&
      o.serial === item.serial &&
      o.klass === item.klass &&
      o.members.length === 1 &&
      !slots.has(o.members[0])
    )
      slots.set(o.members[0], o)
  return slots
}
export function uniquePhotos(items: Photo[]) {
  const seen = new Set<string>()
  return items.filter((p) => {
    const url = p.original || p.high || p.image
    if (!url || p.unavailable || !p.image || seen.has(url)) return false
    seen.add(url)
    return true
  })
}
export function afterFlip(page: number, count: number, direction: number) {
  return Math.max(0, Math.min(count - 1, page + direction))
}

// One native emoji per member. The name keeps the exact favourite for assistive
// technology, including foods without a dedicated Unicode character.
const glyphs = [
  '🍦','🧀','🍕','🐟','🥛','🍟','🍜','🍪','🥑','☀️','🎳','📷',
  '🥦','📖','🎂','🧋','🍣','🥚','👻','🍞','🍓','🍫','🥭','🍰',
]
export const symbolFor = (id: MemberId) => glyphs[Number(id.slice(1)) - 1]
