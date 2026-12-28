import { study } from './stillLife'
import { asset } from '../../data/DataSyncService'
import { currentPortrait } from '../../data/currentPortrait'
import { printUrl, recordCover } from './collection'
import { half, cream, bronze, ink, plant } from './fittings'
import type { Batch } from './surfaces'
import type { MemberTheme } from './MemberSuite'
import type { Edition } from './folio'

export function surround(b: Batch, e: Edition, center: number, y: number, w: number, h: number) {
  const { wood, inset } = e
  b.box(center, 1.312, 0.032, w + 0.37, 2.39, 0.013, inset, 'linen')
  for (const d of [-1, 1]) {
    b.box(center + d * (w / 2 + 0.176), 1.315, 0.05, 0.026, 2.37, 0.032, wood, 'timber')
    b.box(center + d * (w / 2 + 0.151), 1.315, 0.052, 0.008, 2.37, 0.014, bronze, 'brass')
  }
  b.box(0, 2.437, 0.081, 3.93, 0.093, 0.138, wood, 'timber')
  b.box(0, 2.386, 0.14, 3.83, 0.009, 0.011, '#ffdfad', 'bulb')
  if (['moon', 'orrery', 'mobile', 'musicbox'].includes(e.station)) {
    b.at({ x: center, y: 1.592, z: 0.045, rx: half }, () => {
      b.lathe(0, 0, 0, 0.758, 0.006, bronze, 'brass', 1, 64)
      b.lathe(0, 0.005, 0, 0.742, 0.006, e.wall, 'linen', 1, 64)
    })
  } else if (['mic', 'keys', 'turntable', 'mixer', 'stereo'].includes(e.station)) {
    for (const d of [-1, 1])
      for (let i = 0; i < 16; i++) {
        const len = 0.29 + 0.58 * (0.5 + 0.5 * Math.cos(i * 1.71))
        b.box(d * (1.302 + i * 0.041), 1.155, 0.051, 0.028, len, 0.038, wood, 'timber')
        b.box(d * (1.302 + i * 0.041), 1.154 + len / 2, 0.052, 0.027, 0.016, 0.037, bronze, 'brass')
      }
  } else if (e.station === 'negative' || e.station === 'projector' || e.station === 'printline') {
    for (const d of [-1, 1])
      for (let i = 0; i < 15; i++)
        b.box(center + d * (w / 2 + 0.112), y - h / 2 + (i * h) / 14, 0.042, 0.049, 0.025, 0.009, '#cfbfa1')
  } else if (e.station === 'potting' || e.station === 'flowers') {
    // A trailing vine hung from the picture rail.
    for (const d of [-1, 1]) {
      const xx = center + d * (w / 2 + 0.151)
      let prev = [xx, 2.42, 0.174]
      for (let i = 0; i < (d === 1 ? 8 : 13); i++) {
        const a = xx + Math.sin(i * 0.52) * 0.034,
          z = 0.19 + 0.018 * Math.sin(i),
          hh = 2.36 - i * 0.087
        b.line([prev, [a, hh, z]], 0.004, '#476438')
        prev = [a, hh, z]
        b.at({ x: a + 0.04 * (i % 2 ? 1 : -1), y: hh, z, rz: (i % 2 ? 1 : -1) * 0.95 }, () => {
          b.oval(0, 0, 0, 0.074, 0.154, 0.019, i % 3 ? '#3c593d' : '#94a061')
        })
      }
    }
  } else if (['daybed', 'proofs', 'ceramic', 'prism', 'barre'].includes(e.station)) {
    for (const d of [-1, 1])
      b.at({ x: center + d * (w / 2 + 0.113), y: 1.582, z: 0.068 }, () => {
        b.box(0, 0, 0, 0.041, 0.582, 0.041, wood, 'timber')
        b.lathe(0, 0, 0.036, 0.023, 0.465, '#ffedc8', 'bulb')
        b.face(0, 0, 0.024, 0.302, 0.884, 'halo', '#ffb064')
      })
  }
}
function softSeat(b: Batch, e: Edition) {
  const { wood, cloth, wall } = e
  b.at({ x: -1.436, z: 0.229, ry: half }, () => {
    b.hit('', 0, 0.32, 0, 1.91, 0.64, 0.87, true)
    b.contact(0, 0, 2.49, 1.22)
    for (const d of [-1, 1])
      for (const k of [-1, 1]) b.lathe(d * 0.798, 0.107, k * 0.312, 0.042, 0.214, wood, 'timber', 1.18)
    b.box(0, 0.21, 0, 1.912, 0.146, 0.829, wood, 'timber', 0.042)
    b.box(0, 0.354, 0, 1.883, 0.2, 0.831, '#eddcc8', 'linen', 0.063)
    b.box(0, 0.548, -0.368, 1.927, 0.717, 0.141, cloth, 'linen', 0.062)
    for (let j = 0; j < 10; j++)
      b.box((j - 4.5) * 0.185, 0.605, -0.279, 0.167, 0.596, 0.089, cloth, 'linen', 0.044)
    for (const d of [-1, 1]) {
      b.box(0.923 * d, 0.415, 0, 0.099, 0.398, 0.852, wood, 'timber', 0.035)
      b.at({ x: 0.609 * d, y: 0.59, z: -0.109, rx: -0.243, rz: -d * 0.204 }, () =>
        b.box(0, 0, 0, 0.476, 0.312, 0.213, d === 1 ? cream : wall, 'linen', 0.088),
      )
    }
    for (let j = 0; j < 13; j++) {
      const a = (j - 6) * 0.052 + 0.292,
        v = j === 1 || j === 10 ? wall : cloth
      b.box(a, 0.464, 0.126, 0.054, 0.025, 0.606, v, 'linen')
      b.box(a, 0.345, 0.432, 0.054, 0.248 + Math.sin(j) * 0.029, 0.027, v, 'linen')
    }
    if (e.station === 'daybed') bear(b)
  })
}
// Small sewn toy, with a turned muzzle and a stitched ribbon.
export function bear(b: Batch) {
  b.at({ x: -0.252, y: 0.455, z: 0.043, ry: 0.245 }, () => {
    const fur = '#ac7649'
    b.oval(0, 0.113, 0, 0.206, 0.233, 0.159, fur, 'linen')
    b.oval(0, 0.243, 0.009, 0.232, 0.198, 0.184, fur, 'linen')
    for (const s of [-1, 1]) {
      b.oval(s * 0.086, 0.319, 0.007, 0.082, 0.085, 0.061, fur, 'linen')
      b.oval(s * 0.086, 0.318, 0.037, 0.045, 0.044, 0.012, '#e3b992', 'linen')
      b.oval(s * 0.039, 0.254, 0.095, 0.016, 0.017, 0.012, '#261d16')
      b.oval(s * 0.084, 0.057, 0.073, 0.107, 0.114, 0.115, fur, 'linen')
      b.oval(s * 0.084, 0.057, 0.124, 0.075, 0.064, 0.016, '#e1bd91', 'linen')
      b.at({ x: s * 0.1, y: 0.134, z: 0.038, rz: s * 0.52 }, () =>
        b.oval(0, 0, 0, 0.073, 0.16, 0.076, fur, 'linen'),
      )
      b.at({ x: s * 0.022, y: 0.165, z: 0.089, rz: s * 0.2 }, () =>
        b.oval(0, 0, 0, 0.046, 0.031, 0.021, '#9c4235', 'linen'),
      )
    }
    b.oval(0, 0.218, 0.094, 0.101, 0.069, 0.049, '#f4d4ab', 'linen')
    b.oval(0, 0.231, 0.12, 0.027, 0.019, 0.013, '#33251b')
  })
}

export function journalTable(b: Batch, t: MemberTheme, e: Edition) {
  const { station, wood, cloth, wall } = e
  const round = station === 'potting' || station === 'daybed'
  const x = round ? -0.346 : Number(t.memberId.slice(1)) % 2 ? 0.22 : -0.11,
    z = -0.249,
    h = 0.49
  b.at({ x, z }, () => {
    b.hit('journal', 0, 0.308, 0, round ? 0.69 : 1.052, 0.616, round ? 0.69 : 0.526, true)
    b.contact(0, 0, 1.53, 1.03, 0.024)
    if (round) {
      b.lathe(0, 0.067, 0, 0.206, 0.071, wood, 'timber', 0.84)
      b.lathe(0, 0.27, 0, 0.141, 0.405, wood, 'timber', 0.68)
      b.lathe(0, h - 0.022, 0, 0.346, 0.044, wood, 'timber', 1, 40)
      b.lathe(0, h - 0.04, 0, 0.347, 0.007, bronze, 'brass', 1, 40)
    } else {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) b.lathe(i * 0.421, 0.247, j * 0.178, 0.022, 0.448, wood, 'timber', 1.3)
      b.box(0, 0.179, 0, 0.922, 0.038, 0.409, wood, 'timber')
      b.box(0, 0.464, 0, 1.05, 0.052, 0.526, wood, 'timber', 0.024)
      for (let i = 0; i < 3; i++)
        b.box(-0.19, 0.216 + i * 0.038, 0.014, 0.323, 0.034, 0.23, [cloth, cream, wall][i], 'linen')
    }
    b.at({ x: round ? -0.024 : -0.089, y: h + 0.019, z: 0.045, ry: -0.146, rx: -half }, () => {
      b.box(0, 0, 0, 0.383, 0.238, 0.035, wall, 'linen', 0.008)
      b.box(0, 0, 0.021, 0.363, 0.224, 0.012, cream)
      b.box(0, 0, 0.029, 0.004, 0.225, 0.003, '#cbb68b')
      b.face(-0.089, 0, 0.028, 0.131, 0.187, 'photo', '#fffaf1', b.mat.photo(printUrl(t.memberId), 92, 132))
      b.print(0.088, 0, 0.028, 0.169, 0.219, 107, 136, (c, w, H) => {
        c.fillStyle = '#f1e7d7'
        c.fillRect(0, 0, w, H)
        c.textAlign = 'center'
        c.fillStyle = wall
        c.font = 'italic 35px Georgia,serif'
        c.fillText(t.memberId, w / 2, 58)
        c.font = 'bold 12px sans-serif'
        c.fillText(e.stamp, w / 2, 83, w - 6)
        c.fillStyle = '#593e2a'
        c.font = '10px sans-serif'
        c.fillText(t.schedule[1].slice(0, 10), w / 2, 105)
      })
    })
    if (!round) b.at({ x: 0.256, y: h, z: -0.007 }, () => study(b, e))
    if (station === 'potting') plant(b, 0.142, h, -0.153, 0.398)
    if (station === 'daybed') {
      b.lathe(0.115, h + 0.043, -0.155, 0.046, 0.086, cream, 'matte', 1.15)
      b.lathe(0.115, h + 0.087, -0.155, 0.044, 0.003, '#683f2b')
    }
    if (station === 'negative') {
      for (const s of [-1, 1]) {
        b.lathe(0.273, h + 0.031, 0.041, 0.118, 0.058, ink, 'matte', 1, 32)
        b.lathe(0.273, h + 0.031 + s * 0.028, 0.041, 0.133, 0.008, '#8b8273', 'brass', 1, 32)
      }
      for (let j = 0; j < 6; j++)
        b.lathe(
          0.273 + Math.cos(j * 1.047) * 0.075,
          h + 0.065,
          0.041 + Math.sin(j * 1.047) * 0.075,
          0.028,
          0.005,
          ink,
        )
      b.lathe(0.273, h + 0.066, 0.041, 0.024, 0.006, bronze, 'brass')
    }
    if (station === 'proofs') {
      const stills = [asset(currentPortrait(t.memberId).high), ...t.sleeves.slice(0, 2).map(recordCover)]
      stills.forEach((url, i) =>
        b.at(
          {
            x: 0.254 + i * 0.046,
            y: h + 0.006 + i * 0.009,
            z: 0.094 - i * 0.08,
            ry: 0.227 - i * 0.223,
            rx: -half,
          },
          () => {
            b.box(0, 0, 0, 0.165, 0.172, 0.007, cream)
            b.face(0, 0.009, 0.005, 0.144, 0.132, 'photo', '#fff', b.mat.photo(url, 96, 96))
          },
        ),
      )
    }
  })
  if (['daybed', 'moon', 'flowers', 'travel', 'library', 'mobile'].includes(station)) softSeat(b, e)
}
