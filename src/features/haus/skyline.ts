// A composed Seoul panorama, not georeferenced or a live traffic feed.
// Kept independent of Three so the same view works in 2D mode.
type Pen = CanvasRenderingContext2D
type Colour = string | CanvasGradient
export const W = 1024,
  H = 768
export const deck = [612, 638]
export function lanePosition(i: number, seconds: number) {
  return (((seconds * (i === 0 ? -0.049 : 0.071)) % 1) + 1) % 1
}
function page(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d', { willReadFrequently: true })!
}
function seeded(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function pen(c: Pen) {
  function box(x: number, y: number, w: number, h: number, color: Colour) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function dot(x: number, y: number, r: number, color: Colour) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function wash(top: number, bottom: number, ...stops: string[]) {
    const g = c.createLinearGradient(0, top, 0, bottom)
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
    return g
  }
  function beam(ax: number, ay: number, bx: number, by: number, color: string, w = 1) {
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    c.moveTo(ax, ay)
    c.lineTo(bx, by)
    c.stroke()
  }
  function poly(color: Colour, ...points: number[]) {
    c.fillStyle = color
    c.beginPath()
    for (let j = 0; j < points.length; j += 2) c.lineTo(points[j], points[j + 1])
    c.closePath()
    c.fill()
  }
  function glow(x: number, y: number, r: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    box(x - r, y - r, 2 * r, 2 * r, g)
  }
  return { box, dot, wash, beam, poly, glow }
}
// Independent shallow depth-of-field layer, shared by the glass quad and the window viewer.
export function droplets() {
  const c = page(512, 384),
    rng = seeded(2405)
  const { beam, dot } = pen(c)
  for (let i = 0; i < 365; i++) {
    const x = rng() * 512,
      y = 17 + rng() * 362,
      r = 0.3 + rng() ** 3 * 1.27
    if(r>1.23){
      const trail=rng()*26+4
      beam(x-0.5,y,x+0.9,y-trail,'#cbeaff22',1.05)
      dot(x+0.5,y-trail*0.76,r*0.54,'#def3ff70')
      dot(x+0.3,y-0.54*r,r*0.49,'#17223480')
    }
    if (r > 1.18) beam(x, y, x + 0.8, y - rng() * 16, '#eeece831', r * 0.8)
    dot(x, y, r, '#15202c68')
    dot(x + r * 0.18, y + r * 0.34, r * 0.72, '#e4ece783')
    dot(x - r * 0.3, y - r * 0.4, r * 0.27, '#ffffffc9')
  }
  return c
}
export function panorama(day: boolean, light: import('./weather').Light, rain: boolean) {
  const dawn = light === 'dawn',
    dusk = light === 'dusk'
  const c = page(W, H),
    rng = seeded(9867),
    { box, dot, wash, beam, poly, glow } = pen(c)
  box(
    0,
    0,
    W,
    457,
    dawn
      ? wash(0, 405, '#7c9cab', '#ead7bd', '#ffbf8d', '#fff1dc')
      : dusk
        ? wash(0, 400, '#394858', '#997d77', '#f9a363', '#ffdd95')
        : day
          ? wash(0, 438, '#6c99bc', '#a8c7db', '#dfddd5', '#ffe4ba')
          : wash(0, 445, '#101c2b', '#22354a', '#586375', '#d59569'),
  )
  const sx = dawn ? 430 : dusk ? 682 : day ? 579 : 561,
    sy = dawn ? 284 : dusk ? 304 : day ? 248 : 123
  if (dusk) glow(sx, sy, 201, '#ffb25bbc')
  glow(sx, sy, day ? 250 : 73, day ? '#ffefc99e' : '#fff2c32b')
  if (!rain) dot(sx, sy, dusk ? 28 : day ? 25 : 12, day ? '#fff9d8' : '#fff3da')
  if (light === 'night' && !rain)
    for (let i = 0; i < 115; i++) dot(rng() * W, rng() * 261, 0.25 + rng() * 0.65, '#fff1d085')
  for (let i = 0; i < 42; i++) {
    const x = rng() * W,
      y = 47 + rng() * 270,
      w = 50 + rng() * 170
    c.save()
    c.translate(x, y)
    c.scale(1, 0.035 + rng() * 0.066)
    glow(0, 0, w, day ? '#fffaf575' : '#18283b65')
    c.restore()
  }
  // Atmospheric perspective across the ridges and Namsan.
  for (let j = 0; j < 4; j++) {
    const col = day
      ? ['#a7acb0', '#879499', '#717f82', '#55665d']
      : ['#4e5464', '#414558', '#333f4b', '#263439']
    for (let x = 0; x < W; x++) {
      const y =
        j === 3
          ? 402 - 113 * Math.exp(-(((x - 282) / 182) ** 2)) + 6 * Math.sin(x * 0.03) + rng() * 6
          : 311 +
            j * 24 +
            24 * Math.sin(x * 0.012 + j * 7) +
            8 * Math.cos(x * 0.041 - j) +
            2 * Math.sin(x * 0.13) +
            rng() * 3
      box(x, y, 1, 442 - y, col[j])
      if (j === 3 && x < 460 && rng() < 0.4)
        dot(x, y + 6 + rng() * 22, 1 + rng() * 3, day ? '#455c4957' : '#1625316b')
    }
  }
  // N Seoul Tower: tapered core, circular observation floors and broadcast mast.
  c.save()
  c.translate(282, 0)
  const steel = day ? '#666d70' : '#beb1a0',
    warm = day ? '#d7d0c0' : '#ffd397'
  poly(steel, -7, 297, -3, 216, 3, 216, 6, 297)
  poly(warm, 0, 294, 2, 219, 3, 219, 5, 294)
  for (let y = 226; y < 246; y += 6) {
    box(-8, y, 16, 2, steel)
    box(-7, y, 15, 1, warm)
  }
  poly(steel, -13, 205, 13, 205, 8, 217, -8, 217)
  box(-16, 192, 32, 14, '#3d4853')
  box(-11, 187, 22, 6, steel)
  for (const y of [190, 194, 200, 206, 211]) box(y === 211 ? -11 : -16, y, y === 211 ? 22 : 32, 2, warm)
  box(-2, 151, 4, 36, steel)
  box(-1, 109, 2, 45, steel)
  for (let i = 0; i < 7; i++) box(-1, 113 + 10 * i, 2, 5, '#b4563b')
  for (const y of [108, 147, 186]) {
    dot(0, y, 1.7, '#ef6857')
    if (!day) glow(0, y, 7, '#f963435f')
  }
  if (!day) glow(0, 205, 32, '#ffd49945')
  c.restore()
  // Three layers of residential blocks with lit and unlit windows.
  function blocks(bottom: number, scale: number, tier: number) {
    for (let x = -4; x < W; ) {
      const w = (11 + rng() * 31) * scale,
        h = (14 + rng() * 64) * scale + (tier === 1 && x > 445 && x < 651 ? rng() * 70 : 0)
      const y = bottom - h
      const cols = day
        ? ['#9c9c95', '#aba89d', '#c4bdac', '#7d8582', '#acadab']
        : ['#33404c', '#344554', '#43505c', '#293442', '#34404a']
      box(x, y, w, h, cols[Math.floor(rng() * cols.length)])
      box(x, y, Math.ceil(w * 0.23), h, day ? '#263a4952' : '#111d2b82')
      box(x, y, w, 0.9, day ? '#fcf1de' : '#999296')
      box(x + w * 0.23, y - 3, w * 0.38, 3, day ? '#92918c' : '#3b434b')
      for (let i = x + 2; i < x + w - 2; i += 3.9 * scale)
        for (let k = y + 3; k < bottom - 1; k += 5 * scale) {
          const lit = rng() > 0.62
          box(
            i,
            k,
            1.9 * scale,
            2.4 * scale,
            day
              ? lit
                ? '#f3e6c9aa'
                : '#30435d68'
              : lit
                ? rng() > 0.6
                  ? '#ffcb7ed9'
                  : '#fff0c599'
                : '#0e1c28a3',
          )
        }
      x += w + 1 + rng() * 5
    }
  }
  blocks(420, 0.8, 0)
  // Lotte World Tower, asymmetric glass facets and the open crown.
  c.save()
  c.translate(735, 0)
  const glass = c.createLinearGradient(-31, 0, 33, 0)
  const stops = day
    ? ['#556e83', '#9eb4c3', '#d2dee0', '#7894a8', '#536c82']
    : ['#243c4f', '#42556d', '#84939d', '#425464', '#233b52']
  stops.forEach((s, i) => glass.addColorStop(i / 4, s))
  c.beginPath()
  c.moveTo(-32, 426)
  c.quadraticCurveTo(-29, 190, -9, 83)
  c.lineTo(0, 100)
  c.lineTo(11, 75)
  c.quadraticCurveTo(31, 218, 30, 426)
  c.closePath()
  c.fillStyle = glass
  c.fill()
  c.save()
  c.clip()
  for (let i = 0; i < 108; i++) {
    const y = 87 + i * 3.12
    box(-33, y, 66, 0.68, day ? '#f3f1dc7a' : '#b1c2c54c')
    if (!day)
      for (let j = -30; j < 31; j += 3.5)
        if (rng() < 0.28) box(j, y, 2.2, 1.1, rng() < 0.7 ? '#fce6a794' : '#b9d9e1bf')
  }
  for (let j = -5; j <= 5; j++) beam(j * 2.2, 84, j * 6.7, 424, '#162f4a36', 0.6)
  for (const j of [-1, 1]) beam(j * 12, 91, j * 29, 398, day ? '#eff5ef' : '#ffdeac', 1.7)
  box(-20, 102, 40, 6, warm)
  c.restore()
  beam(10, 76, -1, 142, warm, 1.5)
  beam(-8, 83, -1, 142, warm)
  if (!day) glow(0, 101, 29, '#ffd58055')
  c.restore()
  blocks(442, 1.03, 1)
  box(0, 437, W, 15, day ? '#5c685b' : '#212e38')
  for (let i = 0; i < 550; i++) dot(rng() * W, 442 + rng() * 6, rng() * 4 + 1, day ? '#48604c' : '#182832')
  box(
    0,
    453,
    W,
    315,
    day ? wash(453, H, '#92afb1', '#6a939a', '#426577') : wash(453, H, '#485563', '#213848', '#0e2631'),
  )
  for (let j = 0; j < 5400; j++) {
    const x = rng() * W,
      y = 453 + rng() * 310,
      light = Math.abs(x - sx) < rng() * 142
    box(
      x,
      y,
      1 + rng() * 14,
      0.32 + rng() * 0.76,
      light ? (day ? '#fff1bcba' : '#f5cb843e') : rng() < 0.5 ? '#e9ffff2c' : '#17354525',
    )
  }
  for (let j = 0; j < 122; j++) {
    const x = rng() * W,
      tl = rng() * 122
    dot(x, 448, 1.26, warm)
    if (!day) for (let i = 0; i < tl; i += 2.5) box(x - 3 + rng() * 6, 454 + i, rng() * 7, 0.92, '#ffc57e58')
  }
  // A distant span followed by a near, independently animated double carriageway.
  for (let x = -15; x < W + 55; x += 99) {
    box(x, 483, 7, 26, day ? '#8c8a78' : '#344048')
    beam(x + 3, 490, x + 31, 479, steel, 3)
    beam(x + 3, 490, x - 23, 479, steel, 3)
    for (let j = 0; j < 3; j++) dot(x + j * 33, 475, 1.3, warm)
  }
  box(0, 477, W, 6, day ? '#8a6252' : '#38404a')
  box(0, 476, W, 1, warm)
  for (let x = 60; x < W + 100; x += 249) {
    box(x, 659, 36, 75, day ? '#79776b' : '#28323a')
    box(x + 4, 657, 25, 77, day ? '#a29782' : '#404749')
    for (const d of [-1, 1]) beam(x + 18, 683, x + 18 + d * 44, 650, day ? '#81796d' : '#35373c', 12)
    box(x - 31, 657, 98, 10, day ? '#b3a790' : '#4a4947')
  }
  box(0, 600, W, 52, day ? '#737471' : '#22303b')
  for (const y of [602, 625, 628, 649]) box(0, y, W, 1.7, warm)
  box(0, 651, W, 10, day ? '#7b5544' : '#583c32')
  for (let i = 0; i < 20; i++) box(i * 54, 639, 24, 1, '#eee2c050')
  for (let x = 31; x < W; x += 141) {
    beam(x, 602, x, 560, day ? '#505858' : '#253240', 2)
    beam(x, 560, x + 15, 556, steel, 2)
    box(x + 13, 556, 8, 3, warm)
    if (!day) {
      glow(x + 16, 557, 22, '#ffbf698e')
      glow(x + 16, 600, 38, '#ffd29444')
    }
  }
  for (let i = 0; i < 2700; i++) {
    let x = rng() * W,
      y = 708 + Math.sin(x * 0.016) * 12 + rng() * 76
    dot(
      x,
      y,
      1 + rng() * 9,
      (day ? ['#4f674e', '#687850', '#797a4c', '#354e44'] : ['#162628', '#18282b', '#1e2f32', '#172228'])[
        i % 4
      ],
    )
  }
  if (dusk || dawn) {
    box(0, 302, W, 314, wash(302, 616, '#efa47100', '#ee9d632e', '#e7b08314'))
    for (let i = 0; i < 175; i++) {
      const y = 476 + rng() * 77
      box(sx + (rng() - 0.5) * (32 + (y - 476) * 1.26), y, rng() * 18, 1.2, '#ffdf9259')
    }
  }
  if (rain) {
    box(0, 0, W, H, wash(0, H, day ? '#647786c0' : '#3646518a', '#87919869', '#36435130'))
    for (let i = 0; i < 620; i++) {
      const x = rng() * W,
        y = rng() * H,
        r = rng() * 1.8
      dot(x, y, r, '#17232452')
      dot(x, y + r * 0.4, r * 0.61, '#fafdfb70')
    }
  }
  return c
}
export function traffic(day: boolean, i: number) {
  const c = page(W, 28),
    { box, dot, glow, poly } = pen(c),
    rng = seeded(i + 85)
  for (let x = 18; x < W - 38; x += 62 + rng() * 79) {
    const bus = rng() < 0.19,
      w = bus ? 43 : 28 + rng() * 6
    c.save()
    c.translate(x, 23)
    c.scale(i ? 1 : -1, 1)
    const paint = bus
      ? i
        ? '#487b61'
        : '#3b75a1'
      : ['#e7e7dd', '#a9b1b3', '#e6a342', '#353e46', '#8b3832', '#c4c4bc'][Math.floor(rng() * 6)]
    box(-w / 2, -2, w, 4, '#171b228c')
    if (bus) {
      box(-w / 2, -17, w, 15, paint)
      box(-w / 2, -18, w, 2, cream)
      for (let j = -18; j < 21; j += 6) box(j, -15, 5, 7, day ? '#263543' : '#ebdcb6')
    } else {
      poly(paint, -w / 2, -3, -w / 2, -9, -10, -10, -6, -14, 5, -14, 11, -9, w / 2, -7, w / 2, -3)
      poly('#283848', -9, -10, -5, -13, 4, -13, 9, -10)
      box(-1, -14, 1, 5, paint)
    }
    for (const s of [-1, 1]) {
      dot(s * w * 0.3, -3, 3, '#232929')
      dot(s * w * 0.3, -3, 1.45, '#b8ada1')
    }
    box(-w / 2, -8, 3, 2, '#fa5137')
    box(w / 2 - 3, -7, 3, 2, '#fff4ba')
    if (!day) {
      box(-w / 2, -17, w, 15, '#1525334a')
      glow(w / 2, -6, 9, '#fff7bcbb')
      glow(-w / 2, -6, 6, '#ff3017cf')
    }
    c.restore()
  }
  return c
}
const cream = '#e2e0cf'
