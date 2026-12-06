export const papers = ['linen','graphite','umber'] as const
export type Paper = typeof papers[number]
export interface SharedExhibit {
  title: string
  intro: string
  stops: string[]
  paper: Paper
  music: string | null
}
export interface SharedWav {
  version: 1
  owned: string[]
  wish: string[]
  since?: string
  exhibition?: SharedExhibit
}

export const maxCollectionLength = 30_000
export const maxSharedFileBytes = 10_000_000
export const maxShareUrlLength = 4000
const room = /^s(?:0[1-9]|1\d|2[0-4])$/
const identifier = /^[a-zA-Z0-9:_-]{3,145}$/
const isoDay = /^\d{4}-\d{2}-\d{2}$/
const asRecord = (value: unknown): Record<string,unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string,unknown> : undefined
const visible = (text: string, limit: number) =>
  Array.from(text.replace(/[\u0000-\u001f\u007f]/g,' ').trim()).slice(0,limit).join('')

export function validateExhibit(value: unknown): SharedExhibit {
  const data = asRecord(value)
  if (!data || !Array.isArray(data.stops) || !data.stops.length || data.stops.length > 12 ||
      typeof data.title !== 'string' || typeof data.intro !== 'string' ||
      !papers.includes(data.paper as Paper)) throw new Error('Invalid exhibit')
  const stops = data.stops.map(stop=>{
    if (typeof stop !== 'string') throw new Error('Invalid stop')
    const members = stop.split('-')
    if (members.length > 2 || !members.every(id=>room.test(id)) || new Set(members).size!==members.length)
      throw new Error('Invalid stop')
    return members.sort().join('-')
  })
  if (new Set(stops).size !== stops.length) throw new Error('Duplicate stop')
  const music = data.music
  if (music !== null && (typeof music !== 'string' || !stops.some(stop=>stop.split('-').includes(music))))
    throw new Error('Invalid room tone')
  return { title:visible(data.title,60),intro:visible(data.intro,220),stops,paper:data.paper as Paper,music }
}

function ids(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > maxCollectionLength ||
      value.some(id=>typeof id!=='string' || !identifier.test(id))) throw new Error('Invalid collection')
  return [...new Set<string>(value)].sort()
}

export function validateSharedWav(value: unknown): SharedWav {
  const data = asRecord(value)
  if (!data || data.version !== 1) throw new Error('Unknown share version')
  const owned = ids(data.owned), wish = ids(data.wish)
  const since = data.since
  if (since !== undefined) {
    if (typeof since !== 'string' || !isoDay.test(since)) throw new Error('Invalid date')
    const date = new Date(since+'T00:00:00.000Z')
    if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0,10)!==since) throw new Error('Invalid date')
  }
  return { version:1,owned,wish,since,exhibition:data.exhibition===undefined?undefined:validateExhibit(data.exhibition) }
}

export function matchSharedWav(local: Pick<SharedWav,'owned'|'wish'>, guest: Pick<SharedWav,'owned'|'wish'>) {
  const guestOwns = new Set(guest.owned), guestWants = new Set(guest.wish)
  return {
    guestToMe:[...new Set(local.wish)].filter(id=>guestOwns.has(id)),
    meToGuest:[...new Set(local.owned)].filter(id=>guestWants.has(id)),
  }
}
