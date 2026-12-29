import { expect, test } from 'vitest'
import { Box3, Vector3 } from 'three'
import { aperture, folds, latch } from '../../src/features/haus/sunroom'
test('sun falls inside the real opening on both axes and dims with rain', () => {
  const glass = new Box3(new Vector3(-2, 0.6, -1), new Vector3(-1.98, 2.25, 1))
  const back = new Box3(new Vector3(-1, 0.6, 1.98), new Vector3(1, 2.25, 2))
  const day = aperture(glass, 'day', false)
  // Sample the projected centre of the opening, then the oblique mullion shadow.
  const mid = 1.99 * 0.32
  expect(day(0, 0, mid, 1)).toBeGreaterThan(0.8)
  expect(day(0, 0, mid + 2 * 0.082, 1)).toBeLessThan(0.5)
  expect(day(0, 0, 0.9, 1)).toBeGreaterThan(day(0, 0, mid + 2 * 0.082, 1))
  expect(day(0, 0, mid, -1)).toBe(0)
  expect(day(0, 0, -1, 1)).toBeLessThan(0.2)
  expect(aperture(back, 'day', false)(mid, 0, 0, 1)).toBeGreaterThan(0.8)
  expect(aperture(glass, 'day', true)(0, 0, mid, 1)).toBeLessThan(0.3)
})
test('the lever moves before the door, then releases', () => {
  expect(latch(0.17).angle).toBe(0)
  expect(latch(0.17).press).toBeGreaterThan(0.1)
  expect(latch(1)).toEqual({ press: 0, angle: 1 })
})
test('both linen drops clear the floor', () => {
  for (const side of [-1, 1]) {
    const g = folds(side, side === 1 ? 5 : 7)
    g.computeBoundingBox()
    expect(g.boundingBox!.min.y + 2.33).toBeGreaterThan(0.05)
    expect(g.boundingBox!.max.y).toBeCloseTo(0)
    expect(g.attributes.normal.getZ(28)).toBeGreaterThan(0)
    g.dispose()
  }
})
