import { it, expect } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { alignTV, tvFrame, glass } from '../../src/features/haus/tvFrame'

it('projects all four bezel corners onto the player with room for remote or dock', () => {
  for (const [w, h] of [
    [320, 418],
    [360, 540],
    [390, 750],
    [412, 800],
    [510, 338],
    [844, 346],
    [940, 390],
    [1290, 700],
    [1536, 920],
  ])
    for (const open of [true, false])
      for (const near of [true, false]) {
        const f = tvFrame(w, h, open, near)
        const camera = new PerspectiveCamera(60, w / h, 0.05, 50)
        const distance = 1.048 + 5.15 / 2 - glass.inset
        alignTV(camera, w, h, f, distance, 1)
        expect(f.width / f.height).toBeCloseTo(16 / 9)
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const p = new Vector3((a * glass.width) / 2, (b * glass.height) / 2, -distance).project(camera)
            expect(((1 + p.x) * w) / 2).toBeCloseTo(f.x + (a * f.width) / 2, 4)
            expect(((1 - p.y) * h) / 2).toBeCloseTo(f.y - (b * f.height) / 2, 4)
          }
        expect(f.y - f.height / 2).toBeGreaterThan(0)
        if (open && f.side) expect(f.x + f.width / 2).toBeLessThan(f.dx)
        else expect(f.y + f.height / 2).toBeLessThan(open ? f.dy : h - 80)
      }
})
