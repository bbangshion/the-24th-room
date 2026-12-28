import type { Batch } from './surfaces'
import { currentPortrait } from '../../data/currentPortrait'
import { asset } from '../../data/DataSyncService'
import { printUrl, recordCover } from './collection'
import type { MemberTheme } from './MemberSuite'
import { books, bronze, cream, ink, oak, walnut, plant, half } from './fittings'

// Small-scale still lifes for the twenty-four sconces. Local origin is the tabletop.
export function keepsake(b: Batch, t: MemberTheme) {
  const a = t.accent,
    base = t.wall,
    silver = '#c7c7c2'
  function disk(x: number, y: number, z: number, r: number, d: number, c: string) {
    b.at({ x, y, z, rx: half }, () => b.lathe(0, 0, 0, r, d, c, 'brass', 1, 28))
  }
  function stem(h: number) {
    b.lathe(0, 0.013, 0, 0.125, 0.026, walnut, 'timber')
    b.lathe(0, h / 2, 0, 0.009, h, bronze, 'brass')
  }
  let film = 0
  function paper(x: number, y: number, z: number, tilt: number) {
    b.at({ x, y, z, rz: tilt, rx: -0.165 }, () => {
      b.box(0, 0, 0, 0.131, 0.165, 0.008, cream)
      const still = [
        asset(currentPortrait(t.memberId).image),
        printUrl(t.memberId),
        ...t.sleeves.map(recordCover),
      ][film++]
      b.face(0, 0.012, 0.005, 0.111, 0.117, 'photo', '#fffdfa', b.mat.photo(still, 76, 80))
      b.box(0.009, -0.064, 0.006, 0.063, 0.006, 0.001, base)
    })
  }
  function speaker(x: number) {
    b.box(x, 0.174, 0, 0.19, 0.348, 0.175, walnut, 'timber', 0.009)
    b.box(x, 0.174, 0.088, 0.177, 0.324, 0.009, base, 'linen')
    disk(x, 0.118, 0.097, 0.074, 0.016, ink)
    disk(x, 0.118, 0.108, 0.044, 0.009, a)
    disk(x, 0.118, 0.117, 0.027, 0.011, base)
    disk(x, 0.254, 0.098, 0.033, 0.019, bronze)
  }
  function camera(instant: boolean) {
    b.box(0.026, 0.105, 0.032, 0.296, 0.21, 0.166, instant ? cream : ink, 'matte', 0.022)
    b.box(0.026, 0.163, 0.04, 0.297, 0.073, 0.155, instant ? a : silver, 'brass', 0.007)
    b.box(0.01, 0.218, 0.04, 0.114, 0.065, 0.122, instant ? cream : ink, 'matte', 0.012)
    disk(0.004, 0.098, 0.114, 0.082, 0.06, silver)
    disk(0.004, 0.098, 0.153, 0.07, 0.045, base)
    disk(0.004, 0.098, 0.18, 0.045, 0.015, '#1e292f')
    b.lathe(0.134, 0.223, 0.067, 0.023, 0.034, bronze, 'brass')
    if (instant) paper(0.014, 0.3, 0.049, -0.12)
  }
  switch (t.object) {
    case 'library':
      for (const k of [-1, 1]) b.box(0.307 * k, 0.299, 0, 0.03, 0.591, 0.257, walnut, 'timber')
      for (const y of [0.017, 0.303, 0.592]) {
        b.box(0, y, 0, 0.641, 0.023, 0.254, walnut, 'timber')
        if (y < 0.59) books(b, -0.259, y + 0.014, 0, y < 0.1 ? 12 : 8, true)
      }
      break
    case 'barre':
      b.box(0, 0.295, -0.112, 0.644, 0.586, 0.035, walnut, 'timber')
      b.box(0, 0.295, -0.086, 0.592, 0.54, 0.015, '#ccb9b0', 'brass')
      for (const k of [-1, 1]) b.lathe(k * 0.22, 0.162, 0.081, 0.012, 0.324, bronze, 'brass')
      b.at({ rz: half }, () => b.lathe(0.322, 0, 0.083, 0.02, 0.726, oak, 'timber'))
      b.line(
        [
          [-0.2, 0.322, 0.048],
          [-0.175, 0.084, 0.12],
          [-0.145, 0.323, 0.087],
        ],
        0.014,
        a,
        'linen',
      )
      break
    case 'projector':
      b.box(0, 0.105, 0, 0.389, 0.21, 0.19, ink, 'matte', 0.014)
      for (const k of [-1, 1]) {
        disk(0.13 * k, 0.31, 0.019, 0.12, 0.066, silver)
        for (let j = 0; j < 5; j++)
          disk(
            0.13 * k + 0.071 * Math.cos(j * 1.257),
            0.31 + 0.071 * Math.sin(j * 1.257),
            0.057,
            0.029,
            0.011,
            base,
          )
      }
      disk(0.109, 0.116, 0.12, 0.067, 0.084, bronze)
      disk(0.109, 0.116, 0.166, 0.051, 0.015, base)
      break
    case 'paper':
      for (let j = 0; j < 5; j++)
        b.at({ x: (j - 2) * 0.121, rz: (2 - j) * 0.126 }, () => {
          b.box(0, 0.109, 0, 0.096, 0.215, 0.144, [a, cream, oak, silver, base][j])
          b.oval(0, 0.216, 0, 0.096, 0.095, 0.143, [a, cream, oak, silver, base][j])
        })
      break
    case 'typewriter':
      b.box(0, 0.065, 0.02, 0.506, 0.13, 0.294, base, 'matte', 0.022)
      b.at({ rx: -0.12 }, () => b.box(0, 0.258, -0.049, 0.282, 0.279, 0.005, cream))
      b.at({ rz: half }, () => b.lathe(0.166, 0, -0.048, 0.036, 0.388, ink))
      for (let j = 0; j < 33; j++)
        b.lathe(((j % 11) - 5) * 0.039, 0.147, 0.043 + Math.floor(j / 11) * 0.046, 0.014, 0.024, cream)
      break
    case 'printline':
      for (const k of [-1, 1]) b.lathe(k * 0.331, 0.257, 0.022, 0.009, 0.513, bronze, 'brass')
      b.line(
        [
          [-0.33, 0.502, 0.02],
          [0, 0.442, 0.021],
          [0.33, 0.502, 0.02],
        ],
        0.004,
        ink,
      )
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.156,
          y = 0.439 + Math.abs(x) * 0.15
        paper(x, y - 0.079, 0.034, (i - 2) * 0.09)
        b.box(x, y, 0.04, 0.017, 0.054, 0.022, oak, 'timber')
      }
      books(b, 0, 0, 0, 2)
      break
    case 'flowers':
      b.lathe(0, 0.131, 0, 0.094, 0.262, cream, 'matte', 0.55)
      for (let k = 0; k < 7; k++) {
        const x = (k - 3) * 0.059,
          y = 0.414 + 0.108 * Math.sin(k * 0.875)
        b.line(
          [
            [0, 0.177, 0],
            [x * 0.4, 0.31, 0],
            [x, y, 0.02],
          ],
          0.005,
          '#52654b',
        )
        for (let i = 0; i < 5; i++)
          b.oval(
            x + 0.028 * Math.sin(i * 1.257),
            y + 0.025 * Math.cos(i * 1.257),
            0.023,
            0.06,
            0.056,
            0.068,
            k % 2 ? a : '#f1d6c6',
            'linen',
          )
      }
      break
    case 'turntable':
      b.box(0, 0.052, 0, 0.496, 0.104, 0.372, walnut, 'timber', 0.009)
      b.lathe(-0.061, 0.113, 0, 0.152, 0.022, '#171714', 'matte', 1, 36)
      b.lathe(-0.061, 0.127, 0, 0.046, 0.008, a)
      b.line(
        [
          [0.157, 0.104, -0.12],
          [0.156, 0.169, -0.104],
          [0.042, 0.149, 0.08],
        ],
        0.009,
        silver,
        'brass',
      )
      b.at({ rx: -0.18 }, () => b.box(0, 0.268, -0.12, 0.488, 0.312, 0.014, '#65584d', 'brass'))
      break
    case 'moon':
      stem(0.285)
      disk(0, 0.369, 0.008, 0.188, 0.064, '#ffdb9c')
      disk(0.058, 0.402, 0.045, 0.161, 0.025, base)
      break
    case 'mic':
      stem(0.394)
      b.oval(0, 0.455, 0, 0.114, 0.252, 0.109, silver, 'brass')
      for (let i = -3; i <= 3; i++) b.lathe(0, 0.45 + i * 0.018, 0, 0.056, 0.006, base)
      b.line(
        [
          [-0.086, 0.463, 0],
          [-0.06, 0.329, 0],
          [0.06, 0.329, 0],
          [0.086, 0.463, 0],
        ],
        0.008,
        bronze,
        'brass',
      )
      break
    case 'mixer':
      b.box(0, 0.053, 0, 0.558, 0.106, 0.312, ink, 'matte', 0.009)
      for (let i = 0; i < 10; i++) {
        const x = (i - 4.5) * 0.049
        b.lathe(x, 0.126, -0.09, 0.015, 0.041, i % 2 ? cream : a)
        b.box(x, 0.109, 0.039, 0.005, 0.003, 0.165, silver)
        b.box(x, 0.117, 0.044 + 0.06 * Math.sin(i * 3.027), 0.032, 0.022, 0.024, a)
      }
      speaker(-0.387)
      break
    case 'camera':
      books(b, 0, 0, 0, 3)
      b.at({ y: 0.1, ry: -0.27 }, () => camera(false))
      break
    case 'orrery':
      stem(0.35)
      for (let i = 0; i < 3; i++)
        b.at({ y: 0.363, ry: 0.419 * i, rz: 0.657 * i }, () => {
          const r = 0.213 + i * 0.026
          b.line(
            Array.from({ length: 25 }, (_, k) => [
              r * Math.cos((k * Math.PI) / 12),
              r * Math.sin((k * Math.PI) / 12),
              0,
            ]),
            0.006,
            bronze,
            'brass',
          )
          b.oval(r, 0, 0, 0.066, 0.066, 0.066, a, 'brass')
        })
      b.oval(0, 0.363, 0, 0.148, 0.148, 0.148, cream)
      break
    case 'keys':
      b.box(0, 0.103, 0, 0.661, 0.206, 0.315, base, 'matte', 0.013)
      for (let j = -8; j <= 8; j++) {
        b.box(j * 0.036, 0.213, 0.034, 0.035, 0.032, 0.221, cream)
        if (![2, 6].includes((j + 8) % 7) && j < 8)
          b.box(j * 0.036 + 0.018, 0.242, -0.021, 0.021, 0.039, 0.126, ink)
      }
      b.at({ rx: -0.165 }, () => {
        b.box(0, 0.378, -0.076, 0.34, 0.26, 0.022, cream)
        for (let j = 0; j < 9; j++) b.box(0, 0.314 + j * 0.019, -0.062, 0.278, 0.002, 0.005, base)
      })
      break
    case 'stereo':
      speaker(-0.239)
      speaker(0.239)
      b.box(0, 0.105, 0, 0.283, 0.209, 0.157, silver, 'brass')
      disk(-0.05, 0.116, 0.085, 0.046, 0.036, ink)
      disk(0.069, 0.116, 0.084, 0.03, 0.029, bronze)
      break
    case 'mobile':
      stem(0.556)
      b.line(
        [
          [-0.274, 0.581, 0],
          [0, 0.556, 0],
          [0.288, 0.522, 0],
        ],
        0.006,
        bronze,
      )
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.211 + 0.043,
          h = 0.18 + 0.093 * i
        b.box(x, 0.539 - h * 0.5, 0, 0.003, h, 0.003, ink)
        b.oval(x, 0.514 - h, 0, 0.173, 0.121, 0.039, i === 0 ? a : cream)
      }
      break
    case 'easel':
      for (const k of [-1, 1])
        b.at({ x: k * 0.104, rz: k * 0.169 }, () => b.box(0, 0.292, 0, 0.025, 0.596, 0.026, oak, 'timber'))
      b.box(0, 0.331, 0.034, 0.377, 0.412, 0.046, cream, 'linen')
      disk(0.024, 0.36, 0.06, 0.132, 0.005, a)
      b.box(0, 0.149, 0.071, 0.407, 0.018, 0.072, walnut, 'timber')
      break
    case 'prism':
      b.box(0, 0.03, 0, 0.604, 0.06, 0.281, walnut, 'timber')
      for (let j = 0; j < 4; j++) {
        const h = [0.19, 0.343, 0.439, 0.246][j]
        b.lathe((j - 1.5) * 0.14, 0.06 + h / 2, 0, 0.088, h, [silver, a, base, cream][j], 'brass', 0.74, 6)
        b.lathe((j - 1.5) * 0.14, h + 0.108, 0, 0.065, 0.096, cream, 'brass', 0, 6)
      }
      break
    case 'garden':
      plant(b, -0.152, 0, 0.005, 0.554)
      plant(b, 0.18, 0, 0.013, 0.367)
      for (const z of [-0.13, 0.129]) {
        b.box(0, 0.659, z, 0.012, 0.014, 0.013, bronze)
        b.box(0, 0.018, z, 0.659, 0.018, 0.017, bronze)
        for (const x of [-0.32, 0.32]) {
          b.box(x, 0.263, z, 0.011, 0.524, 0.012, bronze, 'brass')
          b.line(
            [
              [x, 0.52, z],
              [0, 0.657, z],
            ],
            0.006,
            bronze,
            'brass',
          )
        }
      }
      for (const x of [-0.32, 0, 0.32]) b.box(x, x ? 0.52 : 0.658, 0, 0.014, 0.014, 0.277, bronze, 'brass')
      break
    case 'instant':
      camera(true)
      paper(-0.201, 0.096, 0.065, 0.139)
      break
    case 'lightbox':
      b.box(0, 0.203, -0.06, 0.624, 0.397, 0.059, walnut, 'timber', 0.012)
      b.box(0, 0.203, -0.025, 0.599, 0.378, 0.022, '#ffe3dc', 'bulb')
      for (let j = -1; j <= 1; j++) {
        paper(0.163 * j, 0.231, 0.008, 0.058 * j)
        b.box(0.163 * j, 0.34, 0.006, 0.064, 0.029, 0.005, '#e2adaf', 'linen')
      }
      b.box(0.014, 0.036, 0.107, 0.48, 0.072, 0.173, a, 'linen', 0.009)
      break
    case 'travel':
      for (let i = 0; i < 2; i++)
        b.at({ y: i * 0.146, ry: i * 0.219 }, () => {
          b.box(0, 0.074, 0, 0.48, 0.147, 0.272, i ? a : walnut, 'linen', 0.028)
          for (const v of [-1, 1]) b.box(v * 0.145, 0.074, 0, 0.036, 0.149, 0.273, oak, 'timber')
          b.box(0, 0.075, 0.149, 0.097, 0.018, 0.042, bronze, 'brass')
        })
      break
    case 'ceramic':
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 0.212,
          h = [0.268, 0.437, 0.196][j],
          cl = [cream, a, '#a4644e'][j]
        b.oval(x, h * 0.373, 0, 0.217, h * 0.764, 0.217, cl)
        b.lathe(x, h * 0.835, 0, 0.041, h * 0.33, cl, 'matte', 1.206)
        b.lathe(x, h, 0, 0.046, 0.004, ink)
      }
      break
    case 'musicbox':
      b.box(0, 0.081, 0, 0.401, 0.162, 0.265, walnut, 'timber', 0.019)
      b.at({ rx: -0.158 }, () => b.box(0, 0.271, -0.076, 0.399, 0.246, 0.029, a, 'brass'))
      b.at({ rz: half }, () => b.lathe(0.205, 0, 0.027, 0.059, 0.306, bronze, 'brass'))
      for (let j = 0; j < 16; j++)
        b.box(0.016 * (j - 7.5), 0.223, 0.093, 0.011, 0.019, 0.091, silver, 'brass')
      b.line(
        [
          [0.195, 0.083, 0],
          [0.249, 0.083, 0],
          [0.249, 0.163, 0],
          [0.291, 0.163, 0],
        ],
        0.009,
        bronze,
        'brass',
      )
      break
  }
}
