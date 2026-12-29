import { seats } from './arenaSeats'
import atlas from './andless.json'
import type { Moment } from './moments'

export const programs = atlas.lists
export function admission(program: number, seat: number): Moment {
  const list = programs[program] ?? programs[1]
  const video = list.ids[list.opening]
  return {
    seat: (seats[seat] ?? seats[0]).name,
    video,
    seconds: 0,
    date: '',
    list: list.id,
    title: atlas.videos[video as keyof typeof atlas.videos].title,
  }
}
// Keep duplicate pack pulls, but an owned edition shown in a pack occupies one sleeve only.
export function sleeves<T extends { objektId: string }>(packs: readonly T[], owned: Record<string, string>) {
  const ids = new Set(packs.map((r) => r.objektId))
  return [...packs.map((p) => p.objektId), ...Object.keys(owned).filter((k) => !ids.has(k))]
}
