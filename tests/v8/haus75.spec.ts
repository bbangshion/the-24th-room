import { expect, test } from 'vitest'
import index from '../../src/features/haus/packIndex.json'

test('every seed card has its original season, member and corresponding catalog link', () => {
  const keys = new Set<string>()
  for (const card of index.rows) {
    expect(card.members).toHaveLength(1)
    const key = card.season + card.members[0]
    expect(keys.has(key)).toBe(false)
    keys.add(key)
    expect(card.id.startsWith(card.season.toLowerCase() + '-')).toBe(true)
    expect(card.id.endsWith('-' + card.serial.toLowerCase())).toBe(true)
    expect([card.image, card.original, card.source].every((url) => url.startsWith('https://'))).toBe(true)
  }
  expect(Object.keys(index.counts)).toHaveLength(9)
  expect(keys.size).toBe(194)
  expect(keys.has('Atom01S21')).toBe(false)
  expect(keys.has('Divine02S21')).toBe(true)
})
