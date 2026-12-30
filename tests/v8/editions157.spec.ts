import { describe, expect, it } from 'vitest'
import {
  order,
  issueWeek,
  issueMember,
  seriesFor,
  seriesStartPage,
  afterFlip,
  uniquePhotos,
} from '../../src/features/issues/model'
import { pairAt, timeAt } from '../../src/features/issues/angles'
import { forward } from '../../src/features/haus/concertQueue'
import { shots } from '../../src/features/issues/looks'
import catalog from '../../src/features/haus/andless.json'
import type { MemberId, Objekt } from '../../src/data/model'
describe('Weekly editions, album, camera pairs', () => {
  it('rotates at Monday in the KST calendar without duplicating a member', () => {
    expect(issueWeek('2027-01-03')).toBe(0)
    expect(issueWeek('2027-01-04')).toBe(1)
    expect(new Set(order).size).toBe(24)
    expect(issueMember(24)).toBe('S21')
    expect(uniquePhotos([...shots, ...shots])).toHaveLength(shots.length)
    expect(afterFlip(0, 0, -1)).toBe(0)
    expect(afterFlip(2, 3, 1)).toBe(2)
  })
  it('separates editions without borrowing cards from other classes', () => {
    const item: Objekt = {
      id: 'test-card',
      kind: 'objekt',
      source: 'https://example.org',
      title: 'Test',
      members: ['S21'],
      season: 'X',
      serial: '101',
      klass: 'Y',
    }
    expect(
      seriesFor(
        [
          item,
          { ...item, members: ['S10'], klass: 'W' },
          { ...item, members: ['S10'], season: 'Z' },
          { ...item, members: ['S12', 'S20'] },
        ],
        item,
      ).size,
    ).toBe(1)
  })
  it('opens the selected or first registered slot without assuming S01–S06 exist', () => {
    const all = Array.from({ length: 24 }, (_, i) => {
      const id: MemberId = `S${String(i + 1).padStart(2, '0')}`
      const item: Objekt = {
        id, members: [id], season: 'Divine02', serial: '323Z', klass: 'Double',
        kind: 'objekt', title: id, source: 'https://example.org',
      }
      return { id, item }
    })
    const partial = all.map((slot, i) => (i < 18 ? { id: slot.id } : slot))
    expect(seriesStartPage(partial)).toBe(3)
    expect(seriesStartPage(partial, 'S01')).toBe(3)
    expect(seriesStartPage(partial, 'S21')).toBe(3)
    expect(seriesStartPage(all)).toBe(0)
    for (const [i, slot] of all.entries()) {
      expect(seriesStartPage(all, slot.id)).toBe(Math.floor(i / 6))
    }
    expect(seriesStartPage([])).toBe(0)
    expect(seriesStartPage(all.map(({ id }) => ({ id })))).toBe(0)
  })
  it('only matches different cameras at the same performance', () => {
    const pairs = new Set()
    catalog.lists.forEach((p, n) =>
      p.ids.forEach((id, i) => {
        const match = pairAt(n, i)
        if (!match) return
        const { master, focus } = match
        expect(catalog.lists[master.list].day).toBe(catalog.lists[focus.list].day)
        expect(master.id).not.toBe(focus.id)
        expect([master.id, focus.id]).toContain(id)
        pairs.add(focus.id)
      }),
    )
    expect(pairs.size).toBeGreaterThan(0)
    expect(pairAt(0, 0)).toBeUndefined()
    expect(pairAt(1, 12)).toBeUndefined()
    expect(timeAt(30, true, 5)).toBe(35)
    expect(timeAt(35, false, 5)).toBe(30)
    expect(timeAt(2, false, 5)).toBe(0)
    const pair = pairAt(1, 10)!
    const next = forward({
      origin: pair.master,
      list: pair.focus.list,
      at: pair.focus.at,
      left: 1,
      seen: [],
      start: 35,
      retries: 0,
    })
    expect(next).toMatchObject({ list: 1, at: 11, start: 0 })
    expect(next?.seen).toContain(pair.focus.id)
  })
})
