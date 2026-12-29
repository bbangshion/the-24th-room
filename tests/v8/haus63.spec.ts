import { expect, test } from 'vitest'
import { seats } from '../../src/features/haus/arenaSeats'
import {
  arrivalMs,
  entrance,
  gate1,
  gates,
  stairHalf,
  stairs,
  gateHalf,
  isWell,
  stepRise,
  stairCount,
  deck,
  seatAngle,
  seatRadius,
} from '../../src/features/haus/arenaPath'

test('six spectator portals clear every separate stair flight and cut into the tiers', () => {
  expect(gates.map((g) => g.id)).toEqual([1, 2, 3, 6, 7, 8])
  for (const g of gates) {
    expect(isWell(g.a, 4)).toBe(true)
    expect(isWell(g.a, 5)).toBe(false)
    expect(Math.min(...stairs.map((s) => Math.abs(s - g.a)))).toBeGreaterThan(stairHalf + gateHalf)
  }
})
test('G1, flat landing, ascent, row and seated eye form one continuous path', () => {
  const stages = new Set<number>()
  let last = entrance(0),
    speed = 0,
    rate = 0
  expect(last.theta).toBeCloseTo(gate1, 1)
  for (let i = 1; i <= (arrivalMs * 60) / 1000; i++) {
    const p = entrance(i / 60)
    stages.add(p.phase)
    speed = Math.max(speed, 60 * Math.hypot(p.x - last.x, p.z - last.z, p.y - last.y))
    rate = Math.max(rate, Math.abs(p.yaw - last.yaw) * 60)
    last = p
  }
  expect(speed).toBeLessThan(2.5)
  expect(rate).toBeLessThan(1.4)
  expect([...stages]).toEqual([0, 1, 2, 3, 4])
  expect(entrance(11.5).y).toBeCloseTo(deck + 1.61, 1)
  expect(entrance(23).y).toBeCloseTo(deck + stairCount * stepRise + 1.61, 1)
  expect(last.theta).toBeCloseTo(seatAngle, 5)
  expect(last.r).toBeCloseTo(seatRadius, 5)
  for (const [i, k] of (['x', 'y', 'z'] as const).entries()) expect(last[k]).toBeCloseTo(seats[0].eye[i], 5)
})

import { area, clearFloor, floorSeat, spawn, walkFrame } from '../../src/features/haus/arenaWalk'
import { preShowRoute } from '../../src/features/haus/waitingFans'
import { door, lip, topRadius, gallery, rearGates } from '../../src/features/haus/arenaPath'

test('a manual entry walks out of the flat wells and cannot cross the rail, chairs or closed portal', () => {
  for (const { id, a } of gates) {
    const w = spawn({ from: id })
    expect(area(w)).toBe('GATE ' + id + ' · 출입구')
    for (let j = 0; j < 205; j++) walkFrame(w, 1 / 60, 0, -1, true)
    expect(Math.hypot(w.x, w.z)).toBeCloseTo(door - 0.41)
    for (let j = 0; j < 265; j++) walkFrame(w, 1 / 60, 0, 1, true)
    // Only the two rear landings now lead down to the press gallery.
    const rear = rearGates.includes(a)
    expect(w.y).toBe(rear ? gallery.height : deck)
    expect(area(w)).toContain('유리 난간')
    expect(Math.hypot(w.x, w.z)).toBeCloseTo(rear ? gallery.front + 0.36 : 19.19)
  }
})
test('walking up B2 reaches the last row and descends to the same landing at 30 and 60Hz', () => {
  for (const hz of [30, 60]) {
    const w = spawn({ from: 'b2' })
    const zones = new Set<string>()
    for (let k = 0; k < 7 * hz; k++) {
      walkFrame(w, 1 / hz, 0, 1, false)
      zones.add(area(w))
    }
    expect([...zones]).toEqual(['2층 · 순환 통로', 'B2 · 계단', 'B2 · 171번 옆'])
    expect(Math.hypot(w.x, w.z)).toBeCloseTo(topRadius - 0.215, 4)
    expect(w.y).toBeCloseTo(deck + stepRise * stairCount, 4)
    for (let k = 0; k < 7 * hz; k++) walkFrame(w, 1 / hz, 0, -1, false)
    expect(w.y).toBe(deck)
    expect(Math.hypot(w.x, w.z)).toBeLessThan(lip)
  }
})
test('floor lanes match the seating mask on both sides and stop at the stage barrier', () => {
  for (let j = 0; j < 27; j++)
    for (let k = -21; k <= 21; k++)
      if (floorSeat(k, j)) expect(clearFloor(k * 0.608, -10.55 + j * 0.94)).toBe(false)
  for (const side of [-1, 1]) {
    for (let z = -10; z <= 12; z += 0.05) expect(clearFloor(side * 6.688, z)).toBe(true)
    for (let x = 0; x <= 12; x += 0.05) expect(clearFloor(side * x, 6.37)).toBe(true)
  }
  const w = spawn({ from: 'floor' })
  for (let j = 0; j < 400; j++) walkFrame(w, 1 / 60, 0, 1, true)
  expect(w.z).toBeGreaterThanOrEqual(3.48)
  expect(w.z).toBeLessThan(3.53)
})
test('standby routes stay in public aisles, enter the recessed gates and return down the stairs', () => {
  for (let i = 0; i < 22; i++) {
    let high = 0,
      low = 100,
      prev = preShowRoute(i, 0),
      bad = 0,
      longest = 0
    for (let frame = 1; frame < 60 * 24; frame++) {
      const p = preShowRoute(i, frame / 24)
      if (i >= 12 && !clearFloor(p.x, p.z)) bad++
      high = Math.max(high, p.y)
      low = Math.min(low, p.y)
      longest = Math.max(longest, Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z))
      prev = p
    }
    expect(bad, 'route ' + i).toBe(0)
    expect(longest).toBeLessThan(0.125)
    if (i < 12) {
      expect(high).toBeGreaterThan(8)
      expect(low).toBeCloseTo(deck)
    }
  }
})

test('the scheduled G1 and B2 foot traffic leaves a passing lane for the guided arrival', () => {
  for (let i = 0; i < 2; i++) {
    let margin = Infinity
    for (let frame = 0; frame < 25 * 60; frame++) {
      const p = entrance(frame / 60)
      const guest = preShowRoute(i, frame / 60)
      margin = Math.min(margin, Math.hypot(p.x - guest.x, p.z - guest.z))
    }
    expect(margin).toBeGreaterThan(0.6)
  }
})
