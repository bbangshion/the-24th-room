import { floors, walls } from './furnishing'
import { folds } from './sunroom'
import { deck, H } from './skyline'
import * as T from 'three'
import { Batch, bounce, plane, random, type Paint } from './surfaces'
export const walnut = '#74523c',
  oak = '#ad7950',
  ink = '#35302a',
  bronze = '#cc9b5a',
  cream = '#eee0c4',
  leaf = '#536249'
export const half = Math.PI / 2
// Original ochre print for the foyer. The window has a separate, more distant city layer.
export function vista(c: Paint, w: number, h: number, day: boolean, city = false) {
  const rng = random(1927)
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, day ? (city ? '#afcacf' : '#e7c794') : '#424743')
  sky.addColorStop(0.58, day ? '#fff3d6' : '#b68565')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  c.beginPath()
  c.arc(0.68 * w, 0.33 * h, Math.min(w, h) * (city ? 0.066 : 0.13), 0, Math.PI * 2)
  c.fillStyle = city ? '#fff2cf' : '#ba5432'
  c.fill()
  for (let j = 0; j < 4; j++) {
    c.fillStyle = (
      day ? ['#b7b2a1', '#969b88', '#697764', '#354f44'] : ['#776e5d', '#514d43', '#3a423d', '#242d29']
    )[j]
    c.beginPath()
    c.moveTo(0, h)
    for (let i = 0; i <= w; i += 2) {
      const a = i / w
      c.lineTo(
        i,
        h *
          (0.47 + j * 0.116 + Math.sin(a * 9 + j * 3) * 0.058 + Math.sin(a * 15 + j) * 0.031 + rng() * 0.013),
      )
    }
    c.lineTo(w, h)
    c.fill()
  }
  if (city) {
    for (let x = -4; x < w; x += 12 + rng() * 17) {
      const y = h * (0.53 + rng() * 0.23)
      c.fillStyle = day ? '#c0bcaa' : '#373b37'
      c.fillRect(x, y, 17, h)
      for (let i = 1; i < 4; i++)
        for (let j = 1; j < 12; j++) {
          c.fillStyle = day ? '#8f998e' : rng() < 0.23 ? '#ffd993' : '#252c29'
          c.fillRect(x + 4 * i, y + 7 * j, 2, 4)
        }
    }
    for (let j = 0; j < 640; j++) {
      c.fillStyle = (day ? ['#667c51', '#a3aa75', '#4c6950'] : ['#263228', '#2e372d', '#242822'])[j % 3]
      c.beginPath()
      c.arc(rng() * w, h * (0.82 + rng() * 0.23), 2 + rng() * 7, 0, Math.PI * 2)
      c.fill()
    }
  } else {
    c.fillStyle = '#f8e9cf'
    c.textAlign = 'left'
    c.font = 'italic ' + Math.round(h * 0.14) + 'px Georgia,serif'
    c.fillText('24', w * 0.083, h * 0.21)
    c.font = 'bold ' + Math.round(h * 0.045) + 'px sans-serif'
    c.fillText('T H E   H A U S', 0.086 * w, h * 0.917)
  }
  // Upload one subtle grain tile instead of submitting thousands of paint calls.
  const sheet = plane(96, 96)
  const dust = sheet.createImageData(96, 96)
  for (let i = 0; i < dust.data.length; i += 4) {
    if (rng() > 0.12) continue
    const bright = rng() < 0.5
    dust.data[i] = bright ? 249 : 18
    dust.data[i + 1] = bright ? 246 : 11
    dust.data[i + 2] = bright ? 220 : 8
    dust.data[i + 3] = bright ? 27 : 19
  }
  sheet.putImageData(dust, 0, 0)
  const pattern = c.createPattern(sheet.canvas, 'repeat')
  if (pattern) {
    c.fillStyle = pattern
    c.fillRect(0, 0, w, h)
  }
  sheet.canvas.width = sheet.canvas.height = 1
}
// A small two-ink botanical print for the blank photo wall.
export function botanical(c: Paint, w: number, h: number) {
  c.fillStyle = '#e3d7bc'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#bb7953'
  c.beginPath()
  c.arc(w * 0.34, h * 0.34, w * 0.242, 0, Math.PI * 2)
  c.fill()
  const rng = random(2211)
  c.lineWidth = 2
  for (let j = 0; j < 3; j++) {
    const dx = [-10, 28, 12][j]
    for (let i = 0; i < 8; i++) {
      const x = w * 0.45 + dx * i * 0.43,
        y = h * 0.78 - i * (20 - j * 2)
      c.strokeStyle = '#484f39'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + dx * 0.43, y - (20 - j * 2))
      c.stroke()
      const side = i % 2 === 0 ? 1 : -1
      c.fillStyle = ['#5b6949', '#354b3d', '#838764'][j]
      c.beginPath()
      c.ellipse(x + side * 14, y - 13, 9 + rng() * 4, 24 + rng() * 6, side * 0.92, 0, Math.PI * 2)
      c.fill()
    }
  }
  c.fillStyle = '#965237'
  c.fillRect(w * 0.325, h * 0.74, w * 0.3, h * 0.26)
  c.fillStyle = '#70402f'
  c.fillRect(w * 0.295, h * 0.712, w * 0.36, h * 0.049)
}
export function label(s: string, bg = '#3d382e', fg = '#f8e6c2') {
  return (c: Paint, w: number, h: number) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.fillStyle = fg
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 ' + Math.round(h * 0.47) + 'px sans-serif'
    c.fillText(s, w * 0.5, h * 0.53, w * 0.93)
  }
}
export function shell(
  b: Batch,
  x: number,
  z: number,
  hall: boolean,
  fixtures: number[][],
  stone = false,
  decor?: import('./furnishing').Design,
) {
  const day = b.mat.day,
    lit = bounce(x, z, day, fixtures, hall)
  const plaster = decor ? walls[decor.wall] : day ? '#dfdcd4' : '#d4c8b8'
  b.at({ rx: -half }, () =>
    b.face(
      0,
      0,
      0,
      2 * x,
      2 * z,
      stone || (decor && decor.floor >= 6) ? 'marble' : 'planks',
      decor ? floors[decor.floor] : stone ? '#dbd3c6' : '#b89374',
      undefined,
      lit,
    ),
  )
  b.at({ y: 2.58, rx: half }, () => b.face(0, 0, 0, 2 * x, 2 * z, 'lime', '#e9dec9', undefined, lit))
  for (let i = 0; i < 4; i++) {
    const w = i % 2 ? z : x
    b.at({ x: [0, -x, 0, x][i], z: [-z, 0, z, 0][i], ry: i * half }, () => {
      b.face(0, 1.29, 0, w * 2, 2.58, 'lime', plaster, undefined, lit)
      b.box(0, 0.052, 0.012, 2 * w, 0.104, 0.024, walnut, 'timber')
      b.box(0, 0.108, 0.014, 2 * w, 0.012, 0.029, oak, 'timber')
      b.box(0, 2.54, 0.015, 2 * w, 0.08, 0.03, '#ccb99f')
      b.box(0, 2.49, 0.009, 2 * w, 0.023, 0.018, '#968372')
      if (!hall && i === 2) outlet(b, -w * 0.54, 0.28)
    })
  }
}
export function outlet(b: Batch, x: number, y: number) {
  b.box(x, y, 0.028, 0.126, 0.076, 0.018, cream, 'matte', 0.008)
  for (const v of [-0.03, 0.03]) {
    b.oval(x + v, y, 0.038, 0.045, 0.045, 0.004, '#c4baa9')
    for (const i of [-1, 1]) b.box(x + v + i * 0.009, y, 0.041, 0.004, 0.008, 0.003, ink)
  }
}
export function windowBay(b: Batch, w: number) {
  b.box(0, 1.44, 0.032, w + 0.17, 1.76, 0.062, walnut, 'timber')
  b.face(0, 1.44, 0.068, w, 1.62, 'seoul')
  if (b.mat.rain) b.face(0, 1.44, 0.071, w, 1.62, 'droplets')
  b.hit('seoul', 0, 1.44, 0.081, w, 1.62, 0.062)
  for (const i of [0, 1]) {
    b.face(
      0,
      1.44 + (0.5 - deck[i] / H) * 1.62,
      0.069 + i * 0.0005,
      w,
      (28 / H) * 1.62,
      i ? 'lane1' : 'lane0',
    )
  }
  for (const x of [-w / 2, -w * 0.082, w / 2]) b.box(x, 1.44, 0.085, 0.046, 1.67, 0.05, '#584638', 'timber')
  b.box(0, 2.125, 0.086, w, 0.035, 0.05, '#584638', 'timber')
  b.box(0, 0.61, 0.096, w + 0.24, 0.068, 0.205, oak, 'timber')
  b.box(0, 2.35, 0.165, w + 0.64, 0.028, 0.028, bronze, 'brass')
  for (const side of [-1, 1]) {
    const count = side < 0 ? 7 : 5,
      cx = side * (w / 2 + 0.2 - (count - 1) * 0.0375)
    b.curtain(side, () =>
      b.add(
        b.shape('drape' + count, () => folds(side, count)),
        'linen',
        side < 0 ? '#ded4c3' : '#e5dac5',
        cx,
        2.33,
        0.169,
        1,
        1,
        1,
      ),
    )
    for (let j = 0; j < count; j++)
      b.oval(side * (w / 2 + 0.2 - j * 0.075), 2.332, 0.165, 0.03, 0.066, 0.046, bronze, 'brass')
  }
}
export function door(b: Batch, id: string, title: string, color: string, opens: boolean, number = '') {
  const panel = new T.Color(color).lerp(new T.Color('#927b64'), 0.65).multiplyScalar(0.73)
  const width = 0.92
  b.hit(id, 0, 1.05, 0.08, 1, 2.15, 0.16)
  b.box(0, 1.064, 0.03, 1.066, 2.128, 0.053, '#513827', 'timber')
  for (const s of [-1, 1]) b.box(s * 0.498, 1.073, 0.057, 0.068, 2.146, 0.096, oak, 'timber')
  b.box(0, 2.135, 0.061, 1.068, 0.077, 0.097, oak, 'timber')
  b.box(0, 0.01, 0.07, width, 0.02, 0.156, bronze, 'brass')
  if (/^S\d{2}$/.test(id)) {
    b.box(0,.029,.105,.86,.008,.015,'#ffd7a0','bulb')
    b.at({y:.024,z:.147,rx:-half},()=>b.face(0,0,0,1.17,.49,'halo','#f7ae58'))
    b.box(-.313,1.04,.108,.046,.011,.014,bronze,'brass')
  }
  const leaf = () => {
    b.box(0, 1.055, 0.074, width, 2.1, 0.05, panel, 'timber')
    for (const x of [-0.379, 0.379]) b.box(x, 1.065, 0.105, 0.017, 1.92, 0.011, walnut, 'timber')
    for (const y of [0.112, 0.86, 2.015]) b.box(0, y, 0.105, 0.75, 0.016, 0.011, walnut, 'timber')
    b.box(0.326, 1.015, 0.112, 0.042, 0.145, 0.03, '#433122', 'brass')
    b.box(0.326, 1.047, 0.145, 0.028, 0.027, 0.068, bronze, 'brass')
    b.handle(0.326, 1.047, 0.183, () =>
      b.box(0.276, 1.047, 0.183, 0.135, 0.028, 0.032, bronze, 'brass', 0.009),
    )
    b.box(0, 1.534, 0.121, 0.384, 0.162, 0.043, bronze, 'brass')
    b.print(0, 1.534, 0.146, 0.369, 0.148, 151, 61, (c, w, h) => {
      c.fillStyle = '#312d28'
      c.fillRect(0, 0, w, h)
      c.fillStyle = color
      c.fillRect(3, 3, 7, h - 6)
      c.fillStyle = '#fff3d6'
      c.textAlign = 'center'
      c.font = '600 24px sans-serif'
      c.fillText(title, w * 0.53, 29, w - 20)
      c.font = '14px sans-serif'
      c.fillText(number || (opens ? 'OPEN' : '준비 중'), w * 0.53, 49)
    })
  }
  if (opens) b.pivot(id, -width / 2, 0.074, leaf)
  else leaf()
}
export function plant(b: Batch, x: number, y: number, z: number, s = 1) {
  const rng = random(172)
  b.at({ x, y, z }, () => {
    b.contact(0, 0, 0.42 * s, 0.37 * s, 0.004)
    b.lathe(0, 0.14 * s, 0, 0.108 * s, 0.28 * s, '#a26042', 'matte', 1.27)
    b.lathe(0, 0.26 * s, 0, 0.148 * s, 0.048 * s, '#b67150')
    b.lathe(0, 0.286 * s, 0, 0.132 * s, 0.007 * s, '#37271c')
    for (let j = 0; j < 11; j++) {
      const height = (0.46 + rng() * 0.46) * s
      b.at({ ry: j * 2.39 }, () => {
        const r = s * (0.06 + rng() * 0.17)
        b.line(
          [
            [0, 0.27 * s, 0],
            [r * 0.4, height * 0.83, 0],
            [r, height, 0],
          ],
          0.004 * s,
          '#454f2c',
        )
        b.at({ x: r, y: height, z: 0, rz: -0.54 - rng() * 0.86, ry: 0.18 }, () => {
          b.oval(
            0,
            0.055 * s,
            0,
            0.144 * s,
            0.317 * s,
            0.041 * s,
            ['#445c39', '#778554', '#535f32', '#344b36'][j % 4],
          )
        })
      })
    }
  })
}
export function lamp(b: Batch, x: number, y: number, z: number, tall = false) {
  const height = tall ? 1.48 : 0.346,
    r = tall ? 0.238 : 0.177,
    col = '#f4d29c'
  b.contact(x, z, r * 2.45, r * 2.35, y + 0.005)
  b.lathe(x, y + 0.019, z, r * 0.66, 0.035, walnut, 'timber', 0.92)
  b.lathe(x, y + height / 2, z, 0.013, height, bronze, 'brass')
  if (!tall) b.oval(x, y + 0.133, z, 0.166, 0.215, 0.166, '#83634c')
  b.lathe(x, y + height, z, r, tall ? 0.34 : 0.212, col, 'bulb', 0.74, 32)
  for (const v of [-1, 1])
    b.lathe(x, y + height + v * (tall ? 0.17 : 0.106), z, v > 0 ? r * 0.75 : r * 1.01, 0.008, bronze, 'brass')
  b.line(
    [
      [x, y + 0.016, z],
      [x + 0.12, y + 0.012, z - 0.075],
      [x + 0.175, y + 0.013, z - 0.14],
    ],
    0.005,
    '#392e27',
  )
}
export function pendant(b: Batch, x: number, z: number, y = 2.2, s = 1) {
  b.lathe(x, 2.554, z, 0.068, 0.052, ink, 'brass')
  b.lathe(x, (2.58 + y) / 2, z, 0.005, 2.58 - y, ink)
  b.lathe(x, y + 0.107 * s, z, 0.042 * s, 0.092 * s, bronze, 'brass')
  b.oval(x, y, z, 0.42 * s, 0.275 * s, 0.42 * s, '#ffe2ad', 'bulb')
  for (let i = -3; i <= 3; i++) {
    b.lathe(
      x,
      y + i * 0.032 * s,
      z,
      0.21 * s * Math.sqrt(1 - ((i * 0.032) / 0.138) ** 2),
      0.003 * s,
      '#e8bd88',
      'bulb',
      1,
      28,
    )
  }
}
export function rug(b: Batch, x: number, z: number, w: number, d: number, tint: string) {
  b.contact(x, z, w * 1.4, d * 1.33)
  b.box(x, 0.01, z, w, 0.015, d, tint, 'linen')
  for (const [i, k] of [0.036, 0.054, 0.101, 0.116].entries()) {
    const t = i % 2 ? 0.006 : 0.012
    for (const side of [-1, 1]) {
      b.box(x, 0.019, z + side * (d * 0.5 - k), w - 2 * k, 0.002, t, cream, 'linen')
      b.box(x + side * (w * 0.5 - k), 0.019, z, t, 0.002, d - 2 * k, cream, 'linen')
    }
  }
  for (let i = 0; i < Math.floor(w / 0.021); i++)
    for (const side of [-1, 1]) {
      b.box(
        x - w / 2 + 0.012 + i * 0.021,
        0.008,
        z + side * (d / 2 + 0.024),
        0.012,
        0.008,
        0.052 + (i % 4) * 0.004,
        '#d7bb93',
        'linen',
      )
    }
  const n = Math.max(1, Math.round((d - 0.28) / 0.51))
  for (let i = 0; i < n; i++) {
    const a = z + (d - 0.28) * ((i + 0.5) / n - 0.5)
    for (const side of [-1, 1]) {
      b.at({ x: x + side * (w / 2 - 0.176), y: 0.021, z: a, ry: Math.PI * 0.25 }, () => {
        b.box(0, 0, 0, 0.039, 0.002, 0.039, '#cba173', 'linen')
      })
    }
  }
}
export function books(b: Batch, x: number, y: number, z: number, n = 5, vertical = false) {
  b.contact(x + (vertical ? (n - 1) * 0.0225 : 0), z, vertical ? 0.045 * n + 0.14 : 0.405, 0.31, y + 0.002)
  const colors = [ink, '#915244', '#dad0b6', '#60776f', cream, '#a68e5c']
  for (let i = 0; i < n; i++) {
    const h = 0.22 + Math.sin(i) * 0.025
    if (vertical) {
      b.box(x + i * 0.045, y + h / 2, z, 0.04, h, 0.184, colors[i % 6])
      b.box(x + i * 0.045, y + 0.05, z + 0.093, 0.034, 0.007, 0.004, bronze)
    } else
      b.at({ x, y: y + 0.017 + i * 0.034, z, ry: i * 0.11 }, () => {
        b.box(0, 0, 0, 0.252, 0.033, 0.165, colors[(i + 1) % 6])
        b.box(0, 0, 0.082, 0.225, 0.022, 0.003, cream)
      })
  }
}
export function sideboard(b: Batch, x: number, z: number, w: number, h: number, id = '') {
  b.hit(id, x, h / 2, z, w, h, 0.425, true)
  b.contact(x, z, w * 1.4, 1.03)
  b.box(x, h / 2 + 0.053, z, w - 0.03, h - 0.136, 0.39, '#513a2c', 'timber')
  b.box(x, h - 0.02, z, w, 0.04, 0.424, oak, 'timber', 0.008)
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      b.lathe(x + i * (w * 0.5 - 0.064), 0.08, z + j * 0.15, 0.021, 0.16, walnut, 'timber', 1.32)
  const n = Math.ceil(w / 0.61)
  for (let i = 0; i < n; i++) {
    const cx = x - w / 2 + ((i + 0.5) * w) / n
    b.box(
      cx,
      h / 2 + 0.042,
      z + 0.2,
      w / n - 0.009,
      h - 0.149,
      0.019,
      i % 2 ? '#714e3a' : '#805c43',
      'timber',
    )
    if (i === 0 || i === n - 1)
      for (let j = 0; j < 13; j++) {
        const width = w / n
        b.box(
          cx + width * ((j + 0.5) / 13 - 0.5),
          h / 2 + 0.042,
          z + 0.213,
          0.012,
          h - 0.159,
          0.011,
          '#55382a',
          'timber',
        )
      }
    b.box(cx, h - 0.113, z + 0.22, 0.095, 0.014, 0.025, bronze, 'brass')
  }
}
