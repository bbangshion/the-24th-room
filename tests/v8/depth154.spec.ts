import { it, expect } from 'vitest'
import { Quality } from '../../src/features/haus/quality'
import { HOUR, WEEK, marketSnapshot, parseBook } from '../../src/features/market/rolling'
const edge = 1798545600000,
  last = edge - 2 * HOUR,
  since = edge - WEEK
const proof = [last, 24, 'sent', '1234', '0x' + 'a'.repeat(64)]
const book = {
  since,
  through: edge,
  first: last,
  last,
  active: 1,
  sent: 1,
  minted: 5,
  spun: 2,
  proof: [proof],
}
it('keeps verified counts but discards duplicate and malformed proofs', () => {
  const parsed = parseBook(
    { ...book, proof: [proof, proof, [last, 25, 'spun', '1234', 'bad'], [last, 26, 'sent', 'no', proof[4]]] },
    edge,
  )
  expect(parsed?.proof).toEqual([{ ms: last, index: 24, metric: 'sent', token: '1234', tx: proof[4] }])
  expect(parsed?.minted).toBe(5)
  expect(parseBook({ ...book, first: since - 60000 }, edge)).toBeUndefined()
  expect(parseBook({ ...book, through: edge + 60000 }, edge)).toBeUndefined()
  expect(parseBook({ ...book, last: edge }, edge)).toBeUndefined()
  expect(parseBook({ ...book, active: 0 }, edge)).toBeUndefined()
})
it('keeps v6.0 and v6.1 edition records compatible and rejects a different card', () => {
  const id = 'divine02-chaewon-318z'
  const raw = { schema: 8, edition: id, since, through: edge, bins: [[166, 1, 2, 5]] }
  expect(marketSnapshot(raw, id, edge)).toMatchObject({
    type: 'edition',
    totals: { sent: 1, spun: 2, minted: 5 },
    book: undefined,
  })
  expect(marketSnapshot({ ...raw, book }, id, edge)).toMatchObject({
    type: 'edition',
    book: { sent: 1, minted: 5 },
  })
  expect(() => marketSnapshot({ ...raw, book }, 'another-card', edge)).toThrow()
})
it('recovers fine detail on a stationary HAUS view while respecting TV and reduced modes', () => {
  const q = new Quality()
  const view = (high: boolean, tv: boolean, still: boolean) =>
    q.profile(390, 640, 3, true, high, tv, still).ratio
  expect(view(true, false, true)).toBe(2.5)
  expect(view(true, false, false)).toBe(2)
  expect(view(true, true, true)).toBeLessThanOrEqual(1.75)
  expect(view(false, false, true)).toBeLessThanOrEqual(1.05)
  q.scale = 0.45
  expect(view(true, false, false)).toBe(1)
  expect(view(true, false, true)).toBe(2.5)
  const r = q.profile(1380, 1024, 3, false, true, false, true).ratio
  expect(1380 * 1024 * r * r).toBeLessThanOrEqual(3960000)
})
import { referenceData } from '../../src/features/objekt/referenceData'
it('does not mix Apollo and Base counters or accept a different reference, bad supply or off-site link', () => {
  const id = 'divine02-chaewon-318z'
  const sample = (total: number, transferable: number) => ({
    schema: 8,
    edition: id,
    reference: {
      id,
      state: 'ready',
      checked: edge,
      body: {
        total,
        transferable,
        event: 'Event',
        era: 'Era',
        post: 'https://x.com/example/status/1000000000',
        slug: '../invalid',
      },
    },
  })
  const good = sample(868, 812)
  expect(referenceData(good, id, edge)?.body).toEqual({
    total: 868,
    transferable: 812,
    event: 'Event',
    era: 'Era',
    post: undefined,
    slug: undefined,
  })
  expect(referenceData(good, 'divine02-seoyeon-318z', edge)).toBeUndefined()
  expect(referenceData(sample(800, 900), id, edge)).toBeUndefined()
  expect(referenceData(good, id, edge - 120000)).toBeUndefined()
  expect(
    referenceData({ schema: 8, edition: id, reference: { id, state: 'waiting' } }, id, edge)?.body,
  ).toBeUndefined()
})
