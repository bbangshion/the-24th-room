import { expect, it } from 'vitest'
import { admission, programs, sleeves } from '../../src/features/haus/goodsIndex'
import { seats } from '../../src/features/haus/arenaSeats'
import { findSpot, validSpot } from '../../src/features/haus/moments'
it('links every virtual ticket to its actual opening and its chosen seat', () => {
  expect(programs.length).toBe(4)
  for (const [p, list] of programs.entries())
    for (const [i, s] of seats.entries()) {
      const m = admission(p, i)
      expect(validSpot(m)).toBe(true)
      expect(m.seat).toBe(s.name)
      expect(m.title).toMatch(/Intro/)
      expect(findSpot(m)).toEqual({ list: p, at: list.opening, day: list.day })
    }
})
it('retains two different packs with the same fan card without duplicating an owned edition', () => {
  const pack = {
    userId: 'device',
    objektId: 'haus-S21-Glow',
    packId: 'a',
    rarity: 'Glow',
    openedAt: '',
    isRandomReward: true,
  }
  expect(
    sleeves(
      [pack, { ...pack, packId: 'b' }, { ...pack, packId: 'c', objektId: 'owned', isRandomReward: false }],
      { owned: 'date', more: 'date' },
    ),
  ).toEqual([pack.objektId, pack.objektId, 'owned', 'more'])
})
