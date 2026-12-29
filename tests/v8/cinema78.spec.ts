import { it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { cinemaLibrary, programs, keys, clockLabel } from '../../src/features/haus/cinemaLibrary'
import { members } from '../../src/data/catalog'
import type { Video } from '../../src/data/model'
import type { BadgeSeason } from '../../src/data/competitions'
const read = (name: string) => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf-8'))
const episodes: BadgeSeason[] = read('badge-war').seasons
const videos: Video[] = read('videos').items
const all = cinemaLibrary(videos, episodes)
it('routes programmes once and respects the catalogue and publisher exclusions', () => {
  const sets = Object.fromEntries(keys.map((k) => [k, programs(all, k, '', '', false, []).length]))
  expect(new Set(all.map((v) => v.id)).size).toBe(all.length)
  expect(sets.badge).toBeGreaterThanOrEqual(16)
  expect(sets.debut).toBe(24)
  for (const k of ['signal', 'chaeyeon', 'hayeon', 'naseojiyu']) expect(sets[k]).toBeGreaterThan(0)
  const official = new Set(
    videos.filter((v) => v.kind === 'signal' && v.official && !v.unavailable).map((v) => v.id),
  )
  expect(all.filter((f) => f.series === 'signal').every((f) => official.has(f.id))).toBe(true)
  const v = videos.find((v) => v.kind === 'signal' && v.official)!
  const filtered = cinemaLibrary(
    [
      v,
      { ...v, official: false, id: 'xyZwxabc123' },
      { ...v, id: 'xxxyyyzzz12', kind: 'stage' },
      v,
      { ...v, unavailable: true },
    ],
    [],
  )
  expect(filtered.filter((f) => f.series === 'signal')).toHaveLength(0)
})
it('filters screenings by member, date, saved order and season', () => {
  const list = programs(all, 'badge', 's1', '', false, [])
  expect(list[0].episode).toBe(1)
  expect(list.every((f) => f.season === 's1')).toBe(true)
  expect(programs(all, 'saved', '', '', true, [list[1].id, list[0].id])).toEqual([list[1], list[0]])
  for (const m of members)
    expect(programs(all, 'members', m.id, m.ko, false, []).some((f) => f.series === 'debut')).toBe(true)
  expect(
    programs(all, 'signal', '', '', false, [])[0].date <= programs(all, 'signal', '', '', true, [])[0].date,
  ).toBe(true)
  expect(clockLabel(65)).toBe('1:05')
})
it('keeps a small local cinema backdrop', () => {
  const file = readFileSync('public/media/haus/salon78.webp')
  expect(file.toString('ascii', 8, 12)).toBe('WEBP')
  expect(file.length).toBeLessThan(260000)
})
