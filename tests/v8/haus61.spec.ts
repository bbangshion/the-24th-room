import { expect, test } from 'vitest'
import { forward, type Queue } from '../../src/features/haus/concertQueue'
import { sight, suggest, findSpot, type Moment } from '../../src/features/haus/moments'
import { cueAt, type StageOptions } from '../../src/features/haus/arenaSeats'
import catalog from '../../src/features/haus/andless.json'
const lists = catalog.lists
test('four lists, configurable openers and deduplication by video ID only', () => {
  for (const checks of [true, false])
    for (const unique of [true, false])
      for (let first = 0; first < lists.length; first++) {
        const expected = lists
          .map((_, i) => lists[(first + i) % lists.length])
          .flatMap((l) => l.ids.slice(checks ? 0 : l.opening))
        let q: Queue | null = {
          list: first,
          at: checks ? 0 : lists[first].opening,
          retries: 0,
          left: 4,
          start: 0,
          checks,
          seen: unique ? [] : undefined,
        }
        const ids: string[] = []
        while (q && ids.length < 150) {
          ids.push(lists[q.list].ids[q.at])
          q = forward(q)
        }
        expect(ids).toEqual(unique ? [...new Set(expected)] : expected)
      }
})
test('pin wins over later resume, missing IDs never become another clip, invalid views are bounded', () => {
  const m: Moment = {
    seat: 'B2 · 171',
    list: lists[1].id,
    video: 'qdRzNrGKsGg',
    seconds: 84,
    pinned: true,
    date: '2026-12-29',
    title: 'Intro + Baby Flower',
  }
  const home = { moments: [m], concerts: { [m.list]: { ...m, seconds: 120 } } }
  expect(suggest(home)?.m.seconds).toBe(84)
  expect(findSpot(m)?.at).toBe(lists[1].ids.indexOf(m.video))
  expect(findSpot({ ...m, video: 'missing' })).toBeNull()
  m.pinned = false
  expect(suggest(home)?.m.seconds).toBe(120)
  expect(sight({ x: 77, y: -5, zoom: NaN, cinema: false })).toEqual({
    x: 1.7,
    y: -0.64,
    zoom: 1,
    cinema: false,
  })
})
test('blackout, stars, sweep and the first playing signal are separate', () => {
  const o = { opened: 0, media: false } as StageOptions
  expect(cueAt(o, 1200).level).toBe(0)
  expect(cueAt(o, 1770).tip).toBeGreaterThan(0.5)
  expect(cueAt(o, 2670).rise).toBe(1)
  expect(cueAt({ ...o, media: true, ignition: Infinity }, 3010).ignite).toBe(0)
  expect(cueAt({ ...o, media: true, ignition: 3300 }, 3990).ignite).toBe(1)
})
