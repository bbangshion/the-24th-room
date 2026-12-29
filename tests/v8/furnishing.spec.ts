import { expect, it } from 'vitest'
import {
  safeDesign,
  original,
  box,
  bedSeat,
  problem,
  themes,
  walls,
  floors,
  fabrics,
  fixed,
} from '../../src/features/haus/furnishing'
it('keeps legacy rooms valid and checks every palette', () => {
  const d = original()
  expect(problem(d)).toBe('')
  expect(safeDesign()).toEqual(d)
  expect([themes.length, walls.length, floors.length, fabrics.length]).toEqual([6, 12, 8, 12])
  d.layout.desk.x = 24
  d.kelvin = -1
  d.floor = 12
  expect(safeDesign(d)).toEqual(original())
})
it('protects the door, lamp, delivery, displays, bed and walls', () => {
  for (const r of [...fixed, original().layout.bed, { x: 4, z: 4 }]) {
    const d = original()
    d.layout.drawer = { x: r.x, z: r.z, q: 1 }
    expect(problem(d)).toBeTruthy()
  }
  const d = original()
  d.layout.bed = { x: 0.52, z: 0.3, q: 1 }
  expect(problem(d)).toBe('')
  expect(box('bed', d.layout.bed).w).toBe(1.16)
  expect(bedSeat(d).x).toBeCloseTo(0.28)
  expect(safeDesign(d)).toEqual(d)
})
