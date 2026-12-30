import { seasons, foilSource, paintFoil } from './foil'
import { asset } from '../../data/DataSyncService'
import { members } from '../../data/catalog'
import { recordCover, printUrl, records } from './collection'
import { books, bronze, cream, door, half, ink, label, lamp, plant, rug, walnut } from './fittings'
import { pictureLight } from './joinery'
import { beside, noOf, signOf, type Wing } from './museum'
import type { Batch } from './surfaces'
import type { SceneData } from './scene'

const ebony = '#201d1b',
  gold = '#d2b483',
  marble = '#d5cab5'
const pair = [-1, 1] as const

function turntable(b: Batch) {
  b.box(0, 0.052, 0, 1.03, 0.104, 0.658, walnut, 'timber', 0.016)
  b.box(0, 0.115, 0, 1.008, 0.023, 0.638, ink, 'matte', 0.008)
  b.lathe(-0.108, 0.145, 0, 0.302, 0.045, marble, 'brass', 1, 48)
  for (let i = 0; i < 13; i++)
    b.lathe(
      -0.108,
      0.17 + i * 0.0009,
      0,
      0.293 - i * 0.014,
      0.0018,
      i % 2 ? '#231e1b' : '#302b28',
      'matte',
      1,
      48,
    )
  b.lathe(-0.108, 0.183, 0, 0.088, 0.005, '#b25839')
  b.lathe(-0.108, 0.191, 0, 0.008, 0.021, cream, 'brass')
  b.lathe(0.364, 0.178, -0.206, 0.053, 0.103, gold, 'brass')
  b.at({ x: 0.364, z: -0.206, ry: -0.51 }, () => {
    b.box(0, 0.238, 0.213, 0.02, 0.016, 0.458, cream, 'brass')
    b.box(0, 0.225, 0.43, 0.042, 0.035, 0.092, ebony)
  })
  for (let j = 0; j < 3; j++) b.lathe(0.31 + j * 0.065, 0.139, 0.24, 0.022, 0.036, gold, 'brass')
}
function miniature(b: Batch, w: Wing, data: SceneData) {
  const id = w.id
  if (id === 'discography') return turntable(b)
  if (id === 'stage') {
    b.box(0, 0.073, -0.219, 1.389, 0.142, 0.339, ebony)
    b.box(0, 0.069, 0.014, 0.14, 0.097, 0.222, ink)
    b.box(0, 0.056, 0.261, 0.377, 0.112, 0.319, ebony)
    b.box(0, 0.114, 0.261, 0.372, 0.005, 0.314, '#444462')
    for (const i of [-1, 0, 1]) {
      const x = i * 0.535,
        span = i ? 0.245 : 0.763
      b.box(x, 0.396, -0.335, span + 0.026, 0.442, 0.036, ebony)
      b.print(
        x,
        0.396,
        -0.316,
        span,
        0.397,
        i ? 90 : 239,
        130,
        label(i ? '24' : 'ANDLESS', '#192970', '#fff'),
      )
    }
    for (const y of [0.705, 0.748]) b.box(0, y, -0.26, 1.426, 0.008, 0.011, ink, 'brass')
    for (let i = -11; i < 12; i++) {
      b.at({ x: i * 0.06, y: 0.726, z: -0.26, rz: i % 2 ? 0.96 : -0.96 }, () =>
        b.box(0, 0, 0, 0.007, 0.077, 0.01, ink, 'brass'),
      )
      if (i % 2) b.box(i * 0.06, 0.686, -0.249, 0.024, 0.027, 0.045, '#fff4da', 'bulb')
    }
    for (const s of pair) {
      b.box(0.709 * s, 0.38, -0.26, 0.022, 0.76, 0.023, ink)
      for (let j = 0; j < 5; j++)
        b.box(0.434 * s, 0.64 - j * 0.048, -0.24 + j * j * 0.003, 0.05, 0.044, 0.067, ebony)
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 5; i++)
          b.box(s * (0.273 + j * 0.062), 0.044, 0.016 + i * 0.09, 0.041, 0.087, 0.041, '#43434a')
    }
    return
  }
  if (id === 'gravity') {
    b.box(0, 0.247, 0, 0.645, 0.487, 0.468, w.tone, 'timber', 0.008)
    for (const y of [0.026, 0.492]) b.box(0, y, 0, 0.68, 0.051, 0.498, gold, 'brass', 0.007)
    b.box(0, 0.518, 0, 0.348, 0.004, 0.046, ebony)
    b.at({ y: 0.615, rx: -0.28 }, () => b.box(0, 0, 0, 0.225, 0.218, 0.003, cream))
    b.print(0, 0.274, 0.236, 0.49, 0.119, 200, 50, label('GRAVITY', w.tone))
    for (const s of pair)
      for (let i = 0; i < 6; i++) b.lathe(s * 0.501, 0.012 + 0.024 * i, 0.07, 0.078, 0.021, gold, 'brass')
    return
  }
  if (id === 'world-tour') {
    for (let j = 0; j < 2; j++)
      b.at({ x: j ? 0.128 : -0.058, y: 0.126 + j * 0.248, ry: j ? -0.15 : 0.06 }, () => {
        b.box(0, 0, 0, 0.793, 0.24, 0.526, j ? '#79533c' : '#553323', 'timber', 0.028)
        for (const s of pair) b.box(s * 0.26, 0, 0, 0.043, 0.244, 0.531, '#b08256', 'linen', 0.005)
        b.box(0, 0, 0.27, 0.189, 0.049, 0.039, ebony, 'timber', 0.009)
        for (const s of pair) b.box(s * 0.11, 0, 0.274, 0.04, 0.057, 0.029, gold, 'brass')
      })
    b.print(-0.15, 0.14, 0.274, 0.245, 0.089, 169, 60, label('ICN   /   SEOUL', cream, ink))
    return
  }
  if (id === 'signal') {
    b.box(0, 0.218, 0, 0.684, 0.425, 0.362, '#423f36', 'matte', 0.018)
    for (const s of pair) {
      b.at({ x: s * 0.205, y: 0.583, z: 0.09, rx: half }, () => {
        b.lathe(0, 0, 0, 0.199, 0.053, marble, 'brass', 1, 40)
        b.lathe(0, 0.03, 0, 0.028, 0.015, ink)
        for (let j = 0; j < 6; j++)
          b.lathe(
            0.124 * Math.cos((j * Math.PI) / 3),
            0.028,
            0.124 * Math.sin((j * Math.PI) / 3),
            0.045,
            0.007,
            ebony,
          )
      })
    }
    b.at({ x: 0.423, y: 0.287, rz: half }, () => {
      b.lathe(0, 0, 0, 0.095, 0.2, ink, 'matte')
      b.lathe(0, -0.116, 0, 0.098, 0.044, bronze, 'brass')
    })
    for (let i = 0; i < 9; i++) b.box(-0.259 + i * 0.028, 0.21, 0.183, 0.014, 0.167, 0.004, ebony)
    b.print(0.161, 0.185, 0.184, 0.22, 0.064, 136, 40, label('SIGNAL', ink))
    return
  }
  if (id === 'achievement') {
    // One brass rod per member, ascending in reveal order.
    for (const m of members) {
      const t = (m.index - 1) / 23,
        h = 0.166 + 0.614 * t
      b.lathe((t - 0.5) * 1.08, h * 0.5, Math.cos(7 * t) * 0.153, 0.017, h, bronze, 'brass', 1, 10)
      b.lathe((t - 0.5) * 1.08, h, Math.cos(7 * t) * 0.153, 0.021, 0.038, cream)
    }
    return
  }
  if (id === 'wav') {
    lamp(b, -0.485, 0, -0.056)
    books(b, 0.412, 0, -0.053, 5)
  }
  if (id === 'objekt') {
    for (let j = 0; j < 3; j++) {
      const depth = -0.31 + j * 0.278,
        level = (2 - j) * 0.197
      b.box(0, level * 0.5 + 0.025, depth, 1.405, level + 0.05, 0.274, walnut, 'timber')
      b.box(0, level + 0.05, depth + 0.127, 1.405, 0.046, 0.019, bronze, 'brass')
      for (let k = 0; k < 3; k++) {
        const name = seasons[j * 3 + k],
          cx = (k - 1) * 0.433
        b.at({ x: cx, y: level + 0.279, z: depth, rx: -0.24 }, () => {
          b.box(0, 0, 0, 0.297, 0.433, 0.019, ink)
          b.face(
            0,
            0,
            0.011,
            0.297,
            0.433,
            'photo',
            '#fff',
            b.mat.photo(foilSource(name), 92, 135, false, undefined, undefined, paintFoil(name)),
          )
          b.hit('foil-' + name, 0, 0, 0.035, 0.318, 0.407, 0.054)
        })
      }
    }
    return
  }
  const arr =
    id === 'dimension' ? ['access', 'aesthetic', 'muhan', 'mujuk'] : id === 'wav' ? [0] : [0, 1, 2, 3, 4, 5]
  arr.forEach((n, j) => {
    const square = typeof n === 'string',
      ww = square ? 0.338 : id === 'wav' ? 0.34 : 0.21,
      hh = square ? 0.338 : ww * 1.45
    const x = (j - (arr.length - 1) / 2) * (ww + 0.02)
    b.at({ x, y: hh * 0.5 + 0.042, z: Math.abs(x) * 0.16, rx: -0.136, ry: -x * 0.36 }, () => {
      b.box(0, 0, 0, ww + 0.012, hh + 0.017, 0.034, cream)
      b.face(
        0,
        0,
        0.019,
        ww,
        hh,
        'photo',
        '#fff',
        b.mat.photo(
          square ? recordCover(n) : printUrl((id === 'wav' && data.exhibits.curators[0]) || members[n].id),
          114,
          square ? 114 : 165,
        ),
      )
      b.box(0, -hh * 0.5 - 0.014, 0, ww, 0.051, 0.145, bronze, 'brass')
    })
  })
}
function island(b: Batch, w: Wing, data: SceneData) {
  b.at({ z: -0.73 }, () => {
    b.hit(
      'notes',
      0,
      w.id === 'objekt' ? 0.445 : 0.785,
      0,
      1.626,
      w.id === 'objekt' ? 0.89 : 1.57,
      0.984,
      true,
    )
    b.contact(0, 0, 2.54, 1.84, 0.032)
    b.box(0, 0.075, 0, 1.428, 0.143, 0.804, ebony)
    b.box(0, 0.464, 0, 1.516, 0.657, 0.858, walnut, 'timber', 0.01)
    for (let j = 0; j < 38; j++)
      b.box((j - 18.5) * 0.04, 0.464, 0.432, 0.031, 0.649, 0.016, '#865e43', 'timber')
    b.box(0, 0.798, 0, 1.59, 0.028, 0.929, gold, 'brass')
    b.box(0, 0.849, 0, 1.627, 0.077, 0.966, marble, 'lime', 0.011)
    b.box(0, 0.57, 0.448, 0.844, 0.228, 0.019, gold, 'brass')
    b.print(0, 0.57, 0.459, 0.824, 0.208, 372, 94, label(noOf(w) + '    /    ' + signOf(w), w.tone))
    b.contact(0, 0, 1.582, 0.946, 0.891)
    b.at({ y: 0.896 }, () => miniature(b, w, data))
  })
}
export function museumSpace(b: Batch, w: Wing, x: number, z: number, data: SceneData) {
  b.mat.largePage()
  const { tone, id } = w
  const wide = id === 'signal',
    bw = wide ? 2.332 : id === 'wav' || id === 'objekt' ? 1.046 : 1.53
  const feature = w.id === 'wav' && data.exhibits.curators[0]
  const image = feature ? printUrl(feature) : asset(w.cover)
  // Two rows of ceiling track and adjustable gallery spots. Emission is baked.
  for (const row of [-2.61, -0.15]) {
    b.box(0, 2.514, row, 5.82, 0.062, 0.083, ink, 'timber')
    b.box(0, 2.481, row, 5.788, 0.008, 0.023, bronze, 'brass')
    for (const cx of [-2.4, -1.46, -0.53, 0.53, 1.46, 2.4]) {
      b.lathe(cx, 2.432, row, 0.021, 0.096, ink, 'brass')
      b.at({ x: cx, y: 2.344, z: row, rx: row < -1 ? 0.69 : 0.245, rz: cx * 0.141 }, () => {
        b.lathe(0, 0, 0, 0.068, 0.175, ink, 'matte', 1.04)
        b.lathe(0, -0.081, 0, 0.07, 0.024, gold, 'brass')
        b.lathe(0, -0.094, 0, 0.057, 0.006, '#ffedc7', 'bulb')
      })
    }
  }
  for (const sx of pair) {
    b.box(sx * 2.783, 2.422, 0, 0.127, 0.176, 7.44, walnut, 'timber')
    b.box(sx * 2.713, 2.398, 0, 0.024, 0.037, 7.34, '#ffe1aa', 'bulb')
  }
  b.at({ z: -z }, () => {
    b.box(0, 1.28, 0.042, 5.982, 2.493, 0.08, tone, 'lime')
    for (const s of pair) {
      for (let i = 0; i < 19; i++)
        b.box(s * (1.754 + i * 0.07), 1.275, 0.115, 0.053, 2.461, 0.059, walnut, 'timber')
      b.box(s * 1.68, 1.275, 0.126, 0.021, 2.466, 0.061, gold, 'brass')
      pictureLight(b, s * 2.308, 2.166, 0.19, 0.462)
      b.print(s * 2.308, 1.55, 0.154, 0.847, 0.874, 210, 220, (c, W, H) => {
        c.fillStyle = cream
        c.fillRect(0, 0, W, H)
        c.fillStyle = ink
        c.textAlign = 'center'
        c.font = 'bold 16px sans-serif'
        c.fillText(s < 0 ? 'THE 24TH' : 'EXHIBITION', W / 2, 44)
        c.font = 'italic 84px Georgia,serif'
        c.fillText(s < 0 ? noOf(w) : '10', W / 2, 134)
        c.font = '16px sans-serif'
        c.fillText(s < 0 ? signOf(w) : 'GALLERIES', W / 2, 185, W * 0.94)
      })
    }
    b.at({ x: wide ? -0.372 : -0.698 }, () => {
      b.box(0, 1.273, 0.126, bw + 0.167, 1.724, 0.068, ebony, 'timber')
      b.box(0, 1.273, 0.163, bw + 0.122, 1.68, 0.01, cream)
      b.face(0, 1.273, 0.171, bw, 1.553, 'photo', '#fff', b.mat.photo(image, Math.round(bw * 275), 426))
    })
    b.mat.photos?.newRow()
    if (!wide) {
      for (let j = 0; j < 3; j++) {
        const cx = 0.414 + j * 0.469
        b.box(cx, 1.305, 0.13, 0.405, 1.679, 0.048, walnut, 'timber')
        b.box(cx, 1.307, 0.16, 0.341, 1.574, 0.019, cream)
        const r = records[(j + Number(noOf(w)) * 3) % records.length]
        b.face(cx, 1.55, 0.174, 0.314, 0.314, 'photo', '#fff', b.mat.photo(recordCover(r.id), 90, 90))
        b.print(cx, 1.219, 0.174, 0.302, 0.087, 106, 30, label(r.date, cream, ink))
        b.hit('album-' + r.id, cx, 1.297, 0.212, 0.416, 1.645, 0.06)
      }
    }
    b.print(0, 2.247, 0.094, 2.86, 0.275, 728, 70, (c, W, H) => {
      c.fillStyle = tone
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#f9edce'
      c.textAlign = 'center'
      c.font = '51px Georgia, serif'
      c.fillText(signOf(w).split('').join(' '), W / 2, 52, W * 0.956)
    })
    // The underlying map surface must stay behind the individually tappable albums.
    b.hit('museum', 0, 1.364, 0.125, 4.853, 2.054, 0.084)
    for (const y of [0.159, 0.232]) b.box(0, y, 0.101, 5.946, 0.021, 0.055, bronze, 'brass')
  })
  rug(b, 0, -0.64, 3.245, 3.854, tone)
  for (const s of pair) b.box(s * 1.493, 0.021, -0.64, 0.013, 0.004, 3.56, cream, 'linen')
  island(b, w, data)
  const start = Number(noOf(w)) - 1
  for (const s of pair) {
    b.at({ x: x * s, z: 0.32, ry: -s * half }, () => {
      b.box(0, 1.31, 0.022, 4.53, 2.438, 0.041, tone, 'linen')
      for (const i of pair) b.box(i * 2.255, 1.31, 0.064, 0.062, 2.438, 0.106, walnut, 'timber')
      b.box(0, 0.583, 0.122, 4.566, 0.058, 0.217, walnut, 'timber')
      b.box(0, 0.601, 0.232, 4.542, 0.019, 0.011, gold, 'brass')
      for (let j = 0; j < 4; j++) {
        const cx = (j - 1.5) * 1.02
        if (id === 'wav' && data.exhibits.curators.length && !data.exhibits.curators[j]) {
          b.box(cx, 1.4, 0.083, 0.848, 1.15, 0.062, walnut, 'timber')
          b.print(cx, 1.4, 0.116, 0.776, 1.075, 85, 120, label('+', tone, gold))
          b.hit('notes', cx, 1.4, 0.145, 0.842, 1.15, 0.063)
          continue
        }
        const member =
            (id === 'wav' && members.find((m) => m.id === data.exhibits.curators[j])) ||
            members[(start * 3 + j) % members.length],
          r = records[(start * 4 + j) % records.length]
        const photo = s < 0,
          src = photo ? data.exhibits.portraits[member.id] || printUrl(member.id) : recordCover(r.id)
        const height = photo ? 1.085 : 0.749
        b.face(cx + 0.022, 1.373, 0.05, 0.991, height + 0.284, 'shade', '#1b140d')
        b.box(cx, 1.397, 0.087, 0.857, height + 0.123, 0.064, ebony, 'timber')
        b.box(cx, 1.397, 0.121, 0.822, height + 0.087, 0.006, cream)
        b.face(cx, 1.397, 0.126, 0.747, height, 'photo', '#fff', b.mat.photo(src, 120, photo ? 174 : 120))
        b.print(cx, 0.705, 0.05, 0.47, 0.123, 134, 35, label(photo ? member.id : r.date, tone))
        b.hit((photo ? 'face-' : 'album-') + (photo ? member.id : r.id), cx, 1.37, 0.124, 0.898, 1.426, 0.089)
        pictureLight(b, cx, 2.112, 0.132, 0.431)
      }
    })
    b.at({ x: s * (x - 0.693), z: -z + 0.635 }, () => {
      plant(b, 0, 0, 0, 1.27)
      b.hit('', 0, 0.6, 0, 0.51, 1.2, 0.51, true)
    })
    const next = beside(w, s)
    b.at({ x: s * 1.95, z, ry: Math.PI }, () =>
      door(b, 'wing-' + next.id, signOf(next), gold, true, noOf(next)),
    )
  }
  b.at({ z, ry: Math.PI }, () => door(b, 'gallery', 'MUSEUM', gold, true, 'MAIN HALL'))
}
