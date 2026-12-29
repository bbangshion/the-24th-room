import { expect, test } from 'vitest'
import { beside, wings, wingOf, wingSpots, noOf } from '../../src/features/haus/museum'
test('museum route forms a unique bidirectional circuit with a direct main exit', () => {
  expect(wings.length).toBe(10)
  for (const [i, w] of wings.entries()) {
    expect(wingOf(w.id)).toBe(w)
    expect(+noOf(w)).toBe(i + 1)
    expect(beside(beside(w, 1), -1)).toBe(w)
    expect(new Set(wingSpots(w).map((s) => s.id)).size).toBe(5)
    expect(wingSpots(w).some((s) => s.id === 'gallery')).toBe(true)
  }
  expect(wingOf('toString')).toBeUndefined()
})
