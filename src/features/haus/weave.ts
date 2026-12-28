import { plane, random } from './surfaces'
// Cotton warp, stepped diamonds and alternating madder/indigo bands. Painted once.
export function runner() {
  const c = plane(384, 512),
    rng = random(820)
  const cream = '#d9b987',
    navy = '#30484b',
    brick = '#a54f3c',
    rust = '#743928',
    gold = '#c1884b'
  function diamond(x: number, y: number, r: number, color: string) {
    c.fillStyle = color
    const step = r >= 24 ? 4 : 2
    for (let i = -r; i < r; i += step) {
      const half = r - Math.abs(i + step * 0.5)
      c.fillRect(x - half, y + i, half * 2, step)
    }
  }
  for (const [i, color] of [rust, cream, navy, gold, rust, cream, brick].entries()) {
    const p = [0, 4, 7, 30, 34, 38, 41][i]
    c.fillStyle = color
    c.fillRect(p, p, 384 - 2 * p, 512 - 2 * p)
  }
  for (const edge of [18, 366]) {
    for (let y = 18; y < 511; y += 24) {
      diamond(edge, y, 10, cream)
      diamond(edge, y, 5, brick)
    }
    for (let x = 42; x < 360; x += 24) {
      const yy = edge === 18 ? 18 : 494
      diamond(x, yy, 10, gold)
      diamond(x, yy, 5, navy)
    }
  }
  for (let y = 60; y < 470; y += 28)
    for (let x = 59; x < 350; x += 33) {
      diamond(x, y, 5, rust)
      diamond(x, y, 2, cream)
    }
  for (const y of [152, 360]) {
    for (const [i, r] of [108, 100, 88, 82, 60, 52, 40, 32, 14].entries())
      diamond(192, y, r, [rust, cream, gold, navy, brick, cream, rust, gold, navy][i])
    for (const d of [-1, 1]) {
      for (const e of [-1, 1]) {
        diamond(192 + d * 35, y + e * 35, 8, cream)
        diamond(192 + d * 105, y + e * 61, 26, rust)
        diamond(192 + d * 105, y + e * 61, 18, gold)
        diamond(192 + d * 105, y + e * 61, 9, navy)
      }
    }
  }
  for (let y = 0; y < 512; y++) {
    c.fillStyle = 'rgba(240,222,196,' + (0.06 + rng() * 0.12) + ')'
    c.fillRect(0, y, 384, 1)
  }
  for (let x = 0; x < 384; x += 2) {
    c.fillStyle = 'rgba(46,23,10,' + (0.04 + rng() * 0.2) + ')'
    c.fillRect(x, 0, 1, 512)
  }
  return c
}
