import { describe, it, expect } from 'vitest'
import { original, box, nearby, safeDesign, problem, items } from '../../src/features/haus/furnishing'
import { coffeeTable as t, deskView, shelfMount, writing } from '../../src/features/haus/roomLayout167'
import { bounds } from '../../src/features/haus/motion'

describe('HAUS 16.7 clearances', () => {
  it('keeps both shelves between the monitor and the cornice', () => {
    const m = writing.monitor
    for (const monthly of [false, true]) {
      const rail = shelfMount(monthly)
      const bottom = monthly ? rail.lower - 0.021 : rail.upper - 0.046
      expect(bottom - (m.y + m.height / 2)).toBeGreaterThan(0.15)
      expect(rail.upper + 0.412).toBeLessThan(2.49)
      if (monthly) expect(rail.lower + 0.38).toBeCloseTo(rail.upper - 0.046)
    }
  })
  it('reserves separate footprints for the lamp, screen, phone stand, keyboard and mouse', () => {
    const { monitor, dock, lamp } = writing
    expect(lamp.x - 0.179).toBeGreaterThan(monitor.x + monitor.width / 2 + 0.025)
    expect(lamp.x + 0.179).toBeLessThan(0.778)
    expect(dock.x - 0.066).toBeGreaterThan(-0.538)
    expect(dock.x + 0.066).toBeLessThan(monitor.x - monitor.width / 2)
    expect(dock.z + 0.066).toBeLessThan(0.406)
    expect(dock.x + 0.066).toBeLessThan(-0.278 - 0.031)
  })
  it('supports both magazines and birthday decor on the rotated coffee table without intersecting', () => {
    // Half-extents include rotation, ribbons, handles and the popcorn rim.
    const rects = [
      { ...t.books, w: 0.139, d: 0.207 }, { ...t.weekly, w: 0.136, d: 0.206 },
      { ...t.dock, w: 0.066, d: 0.062 }, { ...t.gift, w: 0.078, d: 0.061 },
      { ...t.cup, w: 0.075, d: 0.071 }, { ...t.bowl, w: 0.133, d: 0.133 },
      { ...t.remote, w: 0.03, d: 0.09 },
    ]
    for (const [i, a] of rects.entries()) {
      expect(Math.abs(a.x) + a.w).toBeLessThan(0.58)
      expect(Math.abs(a.z) + a.d).toBeLessThan(0.286)
      for (const b of rects.slice(0, i))
        expect(Math.abs(a.x - b.x) >= a.w + b.w || Math.abs(a.z - b.z) >= a.d + b.d).toBe(true)
    }
  })
  it('closes wall gaps without resetting old furniture, finishes or saves', () => {
    const room = original()
    room.floor = 2
    room.layout.albums = { x: 1.87, z: 0.74, q: 3 }
    room.layout.bed.z = 2.02
    const saved = JSON.stringify(room)
    expect(problem(room, 'bed')).toContain('창틀')
    expect(problem(room, 'albums')).toContain('티켓 보드')
    const restored = safeDesign(room)
    expect(problem(restored)).toBe('')
    expect(restored.layout.desk).toEqual(room.layout.desk)
    expect(restored.layout.bed.x).toBe(room.layout.bed.x)
    expect(restored.layout.albums.z).toBe(room.layout.albums.z)
    expect(restored.floor).toBe(2)
    expect(JSON.stringify(room)).toBe(saved)
    expect(safeDesign(restored)).toEqual(restored)
  })
  it('allows a rug under the bed and keeps a valid suggestion reversible after a rotation', () => {
    const room = original()
    room.layout.rug = {x: -0.5,z: 1.55,q: 0}
    expect(problem(room)).toBe('')
    room.layout.albums = {x:1.58,z:0.83,q:2}
    expect(problem(room, 'albums')).toContain('티켓 보드')
    const fit = nearby(room, 'albums')!
    expect(fit.layout.albums.q).toBe(2)
    expect(fit.layout.bed).toEqual(room.layout.bed)
    expect(problem(fit)).toBe('')
  })
  it('rejects a tall cabinet under the calendar and leaves a clear route to the door', () => {
    const room = original()
    room.layout.albums = { x:-1.863,z:-1.54,q:1 }
    expect(problem(room, 'albums')).toContain('달력')
    expect(problem(nearby(room,'albums')!)).toBe('')
    room.layout.albums = {x:1.3,z:2.05,q:3}
    expect(problem(room, 'albums')).toContain('출입구')
    expect(nearby(room, 'albums')).toBeUndefined()
  })
  it('aims the camera at the desk after each quarter turn and respects furniture collision limits', () => {
    for (const q of [0,1,2,3]) {
      const p = { x:0, z:0, q }
      for (const aspect of [0.5,0.71,1.6,2]) {
        const shot = deskView(p, aspect, () => {})
        expect(Math.cos(shot.yaw - q*Math.PI/2)).toBeCloseTo(1)
        expect(Number.isFinite(shot.pitch)).toBe(true)
      }
    }
    const {layout} = original()
    const layer = bounds(4.12, 5.52, items.filter(i => i !== 'rug').map(i=>box(i,layout[i])))
    const camera = deskView(layout.desk, 0.62, layer.resolve)
    expect(camera.yaw).toBeCloseTo(Math.PI / 2)
    const checked = {...camera}
    layer.resolve(checked)
    expect(checked).toEqual(camera)
  })
})
