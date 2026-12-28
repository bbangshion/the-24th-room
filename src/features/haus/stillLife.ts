import { bronze, ink, cream, books } from './fittings'
import type { Edition } from './folio'
import type { Batch } from './surfaces'

// All objects sit on the free half of the writing surface. Y = 0 is the tabletop.
export function study(b: Batch, e: Edition) {
  const { station, wood, cloth } = e
  const rim = (r: number, y: number, c: string) => b.lathe(0, y, 0, r, 0.007, c, 'brass', 1, 28)
  const cup = (x: number, z: number, c: string) =>
    b.at({ x, z }, () => {
      rim(0.081, 0.006, cream)
      b.lathe(0, 0.057, 0, 0.043, 0.096, c, 'matte', 1.25)
      b.lathe(0, 0.106, 0, 0.048, 0.002, '#513428')
      b.line(
        [
          [0.044, 0.08, 0],
          [0.078, 0.084, 0],
          [0.084, 0.049, 0],
          [0.039, 0.032, 0],
        ],
        0.006,
        c,
      )
    })
  const thin = (x: number, y: number, z: number, w: number, d: number, c: string) =>
    b.box(x, y, z, w, 0.008, d, c)
  const pot = (x: number, z: number, s: number, c: string) =>
    b.at({ x, z }, () => {
      b.lathe(0, 0.041 * s, 0, 0.048 * s, 0.082 * s, c, 'matte', 1.58)
      b.lathe(0, 0.114 * s, 0, 0.0758 * s, 0.064 * s, c, 'matte', 0.39)
      b.lathe(0, 0.169 * s, 0, 0.0295 * s, 0.046 * s, c)
      rim(0.034 * s, 0.194 * s, c)
      rim(0.025 * s, 0.198 * s, ink)
    })
  function petals() {
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(i * 2.4) * 0.115,
        y = 0.27 + 0.035 * Math.sin(i * 1.21),
        z = 0.07 * Math.cos(i * 2.4)
      b.line(
        [
          [0, 0.15, 0],
          [x * 0.3, 0.222, z * 0.3],
          [x, y, z],
        ],
        0.0025,
        '#596747',
      )
      for (let k = 0; k < 5; k++)
        b.oval(
          x + 0.021 * Math.cos(k * 1.26),
          y + 0.021 * Math.sin(k * 1.26),
          z,
          0.031,
          0.032,
          0.018,
          i % 2 ? '#d9b297' : cream,
        )
      b.oval(x, y, z + 0.008, 0.023, 0.024, 0.021, '#aa6e2e')
    }
  }
  function deck() {
    b.box(0, 0.026, 0, 0.33, 0.052, 0.282, wood, 'timber', 0.008)
    rim(0.123, 0.055, ink)
    rim(0.115, 0.061, '#34332f')
    rim(0.04, 0.068, cloth)
    b.line(
      [
        [0.139, 0.061, -0.105],
        [0.142, 0.084, 0.025],
        [0.079, 0.076, 0.066],
      ],
      0.004,
      bronze,
      'brass',
    )
  }
  function notes() {
    for (let i = 0; i < 5; i++)
      b.at({ ry: (i - 2) * 0.13 }, () => {
        thin(0, 0.005 + i * 0.008, 0, 0.207, 0.26, i % 2 ? cloth : cream)
      })
    b.at({ ry: -0.19 }, () => b.box(0.07, 0.05, 0, 0.012, 0.012, 0.189, wood, 'timber'))
  }
  switch (station) {
    case 'library':
      books(b, 0, 0, 0, 4)
      b.at({ y: 0.136 }, () => cup(0.066, 0.012, cream))
      break
    case 'barre':
      b.lathe(0, 0.128, 0, 0.043, 0.25, '#86938d', 'brass', 0.9)
      b.lathe(0, 0.264, 0, 0.033, 0.026, wood)
      for (let k = 0; k < 2; k++)
        b.box(-0.123, 0.028 + 0.05 * k, 0, 0.143, 0.052, 0.205, k ? cream : cloth, 'linen', 0.02)
      break
    case 'projector':
      b.box(0, 0.031, 0, 0.308, 0.06, 0.28, ink, 'matte', 0.009)
      for (let i = 0; i < 2; i++)
        b.at({ x: i ? 0.072 : -0.072 }, () => {
          rim(0.069, 0.068, '#aca08a')
          rim(0.019, 0.077, bronze)
          for (let k = 0; k < 5; k++)
            b.lathe(0.046 * Math.sin(k * 1.257), 0.074, 0.046 * Math.cos(k * 1.257), 0.012, 0.006, ink)
        })
      break
    case 'paper':
      notes()
      break
    case 'typewriter':
      notes()
      b.lathe(-0.12, 0.042, 0.116, 0.031, 0.083, '#254239')
      b.lathe(-0.12, 0.087, 0.116, 0.023, 0.012, bronze, 'brass')
      break
    case 'printline':
      b.box(0, 0.027, 0, 0.303, 0.054, 0.25, ink, 'matte', 0.012)
      thin(0, 0.055, 0, 0.267, 0.209, '#756e66')
      b.at({ ry: 0.17 }, () => {
        thin(0.008, 0.061, 0, 0.195, 0.139, cream)
        thin(0.008, 0.066, 0, 0.17, 0.11, '#403933')
      })
      break
    case 'flowers':
      pot(0, 0, 0.91, cream)
      petals()
      break
    case 'turntable':
      deck()
      break
    case 'moon':
      rim(0.097, 0.009, bronze)
      b.lathe(0, 0.067, 0, 0.031, 0.121, wood, 'timber')
      b.oval(0, 0.185, 0, 0.211, 0.211, 0.211, '#ffe7b0', 'bulb')
      break
    case 'mic':
      rim(0.087, 0.013, ink)
      b.lathe(0, 0.123, 0, 0.009, 0.213, bronze, 'brass')
      b.lathe(0, 0.245, 0, 0.033, 0.114, ink)
      b.oval(0, 0.307, 0, 0.096, 0.116, 0.096, '#928372', 'linen')
      b.line(
        [
          [0, 0.197, 0],
          [0.079, 0.139, 0],
          [0.104, 0.01, 0.052],
          [0.11, 0.005, 0.135],
        ],
        0.004,
        ink,
      )
      break
    case 'mixer':
      b.box(0, 0.026, 0, 0.282, 0.052, 0.211, ink)
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 0.032
        thin(x, 0.054, 0, 0.004, 0.101, '#8a8682')
        thin(x, 0.062, Math.sin(i) * 0.04, 0.022, 0.015, cream)
        b.lathe(x, 0.068, -0.077, 0.009, 0.027, i === 1 ? '#c6896b' : cloth)
      }
      break
    case 'orrery':
    case 'mobile':
      rim(0.096, 0.008, wood)
      b.lathe(0, 0.174, 0, 0.006, 0.336, bronze, 'brass')
      for (let i = 0; i < 4; i++)
        b.at({ y: 0.123 + i * 0.058, ry: i * 0.89 }, () => {
          b.box(0.011, 0, 0, 0.274, 0.006, 0.006, bronze, 'brass')
          if (station === 'mobile') b.box(0.122, -0.028, 0, 0.003, 0.055, 0.003, cream)
          b.oval(
            0.122,
            station === 'mobile' ? -0.067 : 0,
            0,
            0.061,
            0.062,
            station === 'mobile' ? 0.009 : 0.061,
            i % 2 ? cloth : bronze,
            'brass',
          )
          b.oval(-0.113, 0, 0, 0.027, 0.027, 0.027, cream)
        })
      break
    case 'keys':
      b.box(0, 0.023, 0, 0.374, 0.046, 0.145, ink)
      for (let k = 0; k < 17; k++) {
        thin(-0.16 + k * 0.02, 0.049, 0, 0.018, 0.11, cream)
        if (k % 7 !== 2 && k % 7 !== 6 && k < 16) thin(-0.15 + k * 0.02, 0.057, -0.023, 0.012, 0.066, ink)
      }
      break
    case 'stereo':
      b.box(0, 0.061, 0, 0.316, 0.122, 0.179, wood, 'timber', 0.011)
      b.box(0, 0.061, 0.09, 0.301, 0.105, 0.01, ink)
      for (const x of [-0.075, 0.075]) {
        b.box(x, 0.07, 0.098, 0.117, 0.039, 0.008, '#f5ce82', 'bulb')
        b.box(x, 0.032, 0.098, 0.061, 0.006, 0.008, bronze, 'brass')
      }
      break
    case 'easel':
      pot(0.064, 0, 0.75, cloth)
      for (let k = 0; k < 6; k++)
        b.line(
          [
            [0.063, 0.12, 0],
            [0.061 + (k - 3) * 0.033, 0.252 + Math.cos(k) * 0.041, Math.cos(k) * 0.026],
          ],
          0.005,
          wood,
        )
      for (let k = 0; k < 5; k++)
        b.lathe(-0.071, 0.012, 0.119 - k * 0.051, 0.021, 0.025, [cloth, wood, cream, '#586f64', '#ad4335'][k])
      break
    case 'prism':
      for (let i = 0; i < 3; i++) {
        const h = [0.127, 0.25, 0.17][i]
        b.lathe(-0.095 + i * 0.094, h * 0.5, 0, 0.049, h, [cream, cloth, bronze][i], 'brass', 0.6, 6)
        b.lathe(-0.095 + i * 0.094, h + 0.044, 0, 0.029, 0.088, cream, 'brass', 0.05, 6)
      }
      break
    case 'travel':
      b.box(0, 0.084, 0, 0.282, 0.162, 0.141, wood, 'timber', 0.019)
      for (const dx of [-0.091, 0.091]) b.box(dx, 0.084, 0, 0.024, 0.165, 0.146, cloth, 'linen')
      b.line(
        [
          [-0.036, 0.16, 0],
          [-0.036, 0.191, 0],
          [0.036, 0.191, 0],
          [0.036, 0.16, 0],
        ],
        0.006,
        bronze,
        'brass',
      )
      break
    case 'ceramic':
      pot(0.072, -0.047, 1.18, cream)
      pot(-0.074, 0.066, 0.81, cloth)
      break
    case 'musicbox':
      b.box(0, 0.046, 0, 0.197, 0.092, 0.166, wood, 'timber', 0.014)
      rim(0.071, 0.099, bronze)
      b.at({ y: 0.164, z: -0.095, rx: -0.227 }, () => b.box(0, 0, 0, 0.195, 0.153, 0.017, wood, 'timber'))
      for (let j = 0; j < 6; j++)
        b.lathe(-0.044 + j * 0.018, 0.13, 0, 0.004, 0.04 + 0.027 * Math.sin(j), bronze, 'brass')
      break
  }
}
