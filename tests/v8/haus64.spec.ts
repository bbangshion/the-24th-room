import { expect, test } from 'vitest'
import {
  deck,
  gallery as g,
  galleryRise,
  galleryStep,
  rearGates,
  gateHalf,
  guard,
  rearCheek,
  entrance,
  lip,
  point,
  topRadius,
  baysFor,
  gate1,
  stepGoing,
} from '../../src/features/haus/arenaPath'
import { area, clearFloor, spawn, walkFrame, type Walker } from '../../src/features/haus/arenaWalk'
import { seatingBank } from '../../src/features/haus/seatingBank'
import * as T from 'three'

const radius = (w: Walker) => Math.hypot(w.x, w.z)
const angle = (w: Walker) => Math.atan2(w.x, w.z)
function step(w: Walker, hz: number, seconds: number, x: number, y: number) {
  let max = 0
  for (let j = 0; j < seconds * hz; j++) {
    const ox = w.x,
      oz = w.z,
      oy = w.y
    walkFrame(w, 1 / hz, x, y, false)
    max = Math.max(max, Math.hypot(w.x - ox, w.z - oz, w.y - oy) * hz)
  }
  expect(max).toBeLessThan(2.31)
}
test('lower wall, gallery and upper promenade have distinct levels with two matching connections', () => {
  expect(rearGates.length).toBe(2)
  expect(rearGates[1]).toBeCloseTo(-gate1)
  expect(g.height).toBeGreaterThan(2.3)
  expect(g.height + g.count * galleryRise).toBeCloseTo(deck)
  expect(g.foot + g.count * galleryStep).toBeCloseTo(g.back)
  expect(clearFloor(0, g.front)).toBe(false)
  expect(clearFloor(0, g.front - 0.5)).toBe(true)
  expect(clearFloor(0, 3.62)).toBe(true)
})
test('both rear entrances descend to the glass and return without a camera jump at 30 and 60 Hz', () => {
  for (const hz of [30, 60])
    for (const id of [1, 8]) {
      const w = spawn({ from: id })
      step(w, hz, 4, 0, 1)
      expect(area(w)).toBe('중층 · 연결 계단')
      step(w, hz, 3, 0, 1)
      expect(radius(w)).toBeCloseTo(g.front + 0.36)
      expect(area(w)).toBe('중층 · 유리 난간')
      step(w, hz, 7, 0, -1)
      expect(area(w)).toBe('GATE ' + id + ' · 출입구')
      expect(w.y).toBeCloseTo(deck)
    }
})
test('the middle passage is continuous across the console bays and has no exit through the desks', () => {
  for (const direction of [-1, 1]) {
    const w = spawn({ from: 'gallery' })
    expect(area(w)).toBe('중층 · 조정석 통로')
    for (const y of [-1, 1]) {
      step(w, 30, 1, 0, y)
      expect(radius(w)).toBeCloseTo(y < 0 ? g.far : g.near)
    }
    const x = spawn({ from: 'gallery' })
    for (let i = 0; i < 620; i++) {
      x.yaw = angle(x)
      const before = angle(x)
      walkFrame(x, 1 / 60, direction, 0, false)
      expect(Math.abs(angle(x) - before)).toBeLessThan(0.003)
    }
    expect(angle(x) * direction).toBeCloseTo(g.end - 0.026)
    expect(x.y).toBe(g.height)
  }
})
test('the centre staircase and shorter gate flights never enter a portal', () => {
  const w = spawn({ from: 'centre' })
  step(w, 60, 8, 0, 1)
  expect(area(w)).toBe('2층 · 중앙 계단')
  expect(radius(w)).toBeCloseTo(topRadius - 0.215)
  for (const a of rearGates)
    for (const sign of [-1, 1]) {
      const theta = a + sign * (gateHalf + rearCheek * 0.5)
      const s = spawn({ from: 'centre' })
      Object.assign(s, point(theta, 21.71, deck), { yaw: theta + Math.PI })
      step(s, 30, 6, 0, 1)
      expect(area(s)).toBe('2층 · 객석 계단')
      expect(radius(s)).toBeCloseTo(lip + 15 * stepGoing - 0.26)
      step(s, 30, 4, 0, -1)
      expect(s.y).toBeCloseTo(deck)
    }
})
test('railing runs use one grip and post section, with a shared glass draw and no guard across the stair mouths', () => {
  const scene = new T.Scene()
  const runs: { p: T.Vector3; q: T.Vector3 }[] = []
  const posts: number[] = []
  const { tableSeats } = seatingBank(
    scene,
    () => {},
    (p, q, r, tone) => {
      if (tone !== guard.finish) return
      if (r === guard.grip) runs.push({ p, q })
      else if (r === guard.post) posts.push(q.y - p.y)
      else throw Error('unexpected profile')
    },
  )
  expect(scene.children).toHaveLength(3)
  expect(tableSeats.filter(({ p }) => p.y === g.height).length).toBeGreaterThan(20)
  const flat = runs.filter(({ p, q }) => p.y === q.y)
  for (const y of [g.height, 3.54, deck])
    expect(flat.some(({ p }) => Math.abs(p.y - y - guard.height) < 1e-5)).toBe(true)
  expect(posts.filter((v) => Math.abs(v - guard.height) < 1e-5).length).toBeGreaterThan(75)
  for (const a of rearGates) {
    const mouth = new T.Vector3(Math.sin(a) * g.back, deck + guard.height, Math.cos(a) * g.back)
    expect(
      runs.some(
        ({ p, q }) =>
          new T.Line3(p, q).closestPointToPoint(mouth, true, new T.Vector3()).distanceTo(mouth) < 0.6,
      ),
    ).toBe(false)
  }
  expect(baysFor(20.3)).toBe(19)
})
test('guided G1 turn clears the outside of the new parapet and the uprights with shoulder room', () => {
  let clearance = 100
  for (let i = 0; i <= 15 * 60; i++) {
    const { r, theta } = entrance(i / 60)
    const gap = Math.max(0, g.half - Math.abs(theta - gate1)) * r
    clearance = Math.min(clearance, Math.hypot(gap, r - g.back - 0.078))
  }
  expect(clearance).toBeGreaterThan(0.26)
})
test('the reverse sightline stays on the thrust and off the four monitor wedges', () => {
  for (const side of [-1, 1])
    for (const forward of [-1, 1]) {
      const w = spawn({ from: 'thrust' })
      expect(area(w)).toContain('객석 전경')
      expect(w.y).toBeCloseTo(1.12)
      expect(w.yaw).toBeCloseTo(Math.PI)
      step(w, 30, 5, side, forward)
      expect(Math.abs(w.x)).toBeLessThan(4)
      expect(Math.abs(w.z + 2)).toBeLessThan(4)
      expect(Math.abs(w.x) < 2.685 || Math.abs(w.z + 2) < 3.19).toBe(true)
    }
})
