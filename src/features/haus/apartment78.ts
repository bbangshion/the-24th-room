import type { Batch } from './surfaces'
import type { Room } from './plan'
import { half, label } from './fittings'

const brass = '#b39668',
  black = '#292b2b',
  milk = '#ece7da'
// All joinery is batched into the existing opaque, lamp and shade surfaces.
export function fitOut(b: Batch, room: Room | 'suite', x: number, z: number, day: boolean) {
  const corridor = room === 'hall'
  const depth = corridor ? 0.13 : room === 'gallery' ? 0.15 : 0.218
  const stone = room === 'entry' || room === 'lobby'
  const wood = corridor ? '#584231' : stone ? '#79604c' : '#c7bcad'
  const led = day ? '#fff3dc' : '#ffdfab'
  for (let i = 0; i < 4; i++) {
    const span = 2 * ((i % 2 ? z : x) - (i % 2 ? depth : 0))
    b.at({ x: [0, -x, 0, x][i], z: [-z, 0, z, 0][i], ry: i * half }, () => {
      // Shadow gap, rebated diffuser, dropped edge and continuous fine reveal.
      b.box(
        0,
        2.543,
        depth / 2,
        span,
        0.071,
        depth,
        room === 'gallery' ? black : wood,
        stone || corridor ? 'timber' : 'matte',
      )
      b.box(0, 2.546, depth + 0.003, span, 0.044, 0.007, '#524236')
      b.box(0, 2.552, depth + 0.008, span, 0.012, 0.008, led, 'bulb')
      b.box(0, 2.507, depth - 0.022, span, 0.019, 0.067, corridor ? brass : milk, corridor ? 'brass' : 'matte')
      b.box(0, 2.504, depth * 0.42, span, 0.006, depth * 0.64, room === 'gallery' ? black : milk)
      if (!corridor && room !== 'balcony') {
        b.at({ y: 2.576, z: depth + 0.011, rx: half }, () => b.face(0, 0, 0, span, 0.7, 'halo', led))
        b.box(0, 0.094, 0.025, span, 0.006, 0.004, brass, 'brass')
      }
    })
  }
  if (room !== 'gallery' && !corridor) {
    // Supply grille, downlights and the low profile ceiling detector.
    if (room !== 'balcony') {
      const inlet = Math.min(1.58, x * 0.76)
      b.at({ x: 0.05, y: 2.571, z: z - 0.55 }, () => {
        b.box(0, 0, 0, inlet, 0.013, 0.143, '#dad6cd')
        for (const j of [-1, 0, 1]) b.box(0, -0.009, 0.034 * j, inlet - 0.05, 0.006, 0.012, '#565554')
        for (const j of [-1, 1]) b.box(0.299 * inlet * j, -0.012, 0, 0.012, 0.005, 0.113, milk)
      })
      b.lathe(x * 0.46, 2.556, 0.09, 0.061, 0.04, '#d9d4ca', 'matte', 1.12)
      b.lathe(x * 0.46, 2.53, 0.09, 0.049, 0.014, '#e3dfd5')
    }
    for (const s of [-1, 1]) {
      const dx = (x - 0.46) * s,
        dz = -z + 0.54
      b.lathe(dx, 2.568, dz, 0.065, 0.021, brass, 'brass')
      b.lathe(dx, 2.557, dz, 0.053, 0.007, black)
      b.lathe(dx, 2.553, dz, 0.037, 0.006, led, 'bulb')
    }
  }
  if (room === 'lobby') {
    // Bronze jamb with inlaid programme at the end of the window bay.
    b.at({ x: -x, z: 1.77, ry: half }, () => {
      b.box(0, 1.156, 0.036, 0.942, 2.31, 0.064, '#362925', 'timber')
      b.box(0, 1.149, 0.074, 0.908, 2.283, 0.014, '#48352b', 'timber')
      for (const s of [-1, 1]) {
        b.box(0.412 * s, 1.156, 0.084, 0.008, 2.27, 0.005, brass, 'brass')
        b.box(0.275 * s, 1.516, 0.095, 0.009, 0.384, 0.018, brass, 'brass')
      }
      b.box(0, 1.516, 0.094, 0.54, 0.384, 0.023, '#241d1b')
      b.print(0, 1.54, 0.108, 0.503, 0.143, 252, 72, label('C I N E M A', '#241d1b', '#f8e1ae'))
      b.print(0, 1.424, 0.109, 0.423, 0.064, 212, 32, label('PRIVATE   /   24', '#241d1b', '#c2b299'))
      b.box(0, 1.765, 0.134, 0.55, 0.024, 0.128, brass, 'brass')
      b.box(0, 1.75, 0.152, 0.478, 0.006, 0.051, led, 'bulb')
      b.face(0, 1.71, 0.118, 0.76, 0.74, 'halo', '#f8d998')
      b.box(-0.314, 1.018, 0.128, 0.024, 0.413, 0.069, brass, 'brass')
      b.box(0, 0.038, 0.093, 0.901, 0.071, 0.011, brass, 'brass')
      b.hit('cinema', 0, 1.137, 0.087, 0.94, 2.29, 0.13)
    })
  }
  if (room === 'lounge' || room === 'suite' || room === 'lobby') {
    const suite = room === 'suite'
    b.at(suite ? { x, z: -0.001, ry: -half } : { x: room === 'lobby' ? 1.805 : -1.85, z: -z }, () => {
      b.box(0, 1.36, 0.029, 0.172, 0.136, 0.026, brass, 'brass')
      b.box(0, 1.36, 0.045, 0.162, 0.125, 0.009, black)
      b.box(0, 1.374, 0.051, 0.134, 0.056, 0.004, '#383e3c')
      b.box(0, 1.358, 0.053, 0.088, 0.003, 0.004, '#bcbfb4', 'bulb')
      for (let j = -1; j <= 1; j++) b.box(0.044 * j, 1.321, 0.052, 0.032, 0.008, 0.004, '#adaba0')
      b.box(0, 1.188, 0.025, 0.093, 0.102, 0.016, milk)
      b.box(0, 1.19, 0.036, 0.076, 0.076, 0.01, '#cecabf')
    })
  }
}

export function bouquet(b: Batch, center: number, lip: number) {
  b.at({ x: center + 0.495, y: lip, z: 0.254 }, () => {
    b.contact(0, 0, 0.29, 0.24, 0.002)
    b.lathe(0, 0.082, 0, 0.07, 0.164, '#eddfbf', 'matte', 0.8)
    b.lathe(0, 0.171, 0, 0.055, 0.022, brass, 'brass', 0.78)
    b.lathe(0, 0.184, 0, 0.04, 0.004, '#634735')
    const stems = [
      [-0.083, 0.327, -0.028],
      [-0.047, 0.371, 0.039],
      [0.063, 0.355, -0.033],
      [0.002, 0.435, -0.021],
      [0.087, 0.316, 0.031],
      [0.014, 0.296, 0.065],
    ]
    stems.forEach(([u, v, w], i) => {
      b.line(
        [
          [u * 0.12, 0.177, w * 0.1],
          [u * 0.53, v * 0.75, w * 0.5],
          [u, v, w],
        ],
        0.0033,
        '#516449',
      )
      b.at({ x: u, y: v, z: w, rz: -u * 4 }, () => {
        b.lathe(0, -0.013, 0, 0.014, 0.039, i % 2 ? '#efe0d1' : '#d89e98', 'matte', 2.17, 8)
        b.oval(0, 0.008, 0, 0.059, 0.045, 0.057, i % 2 ? '#fff6e2' : '#efbbb2')
        b.oval(0.011, 0.013, 0.01, 0.039, 0.038, 0.036, i % 2 ? '#f9eddb' : '#ffd7c6')
      })
    })
    for (const s of [-1, 1])
      b.at({ x: 0.057 * s, y: 0.247, rz: -0.79 * s }, () => b.oval(0, 0, 0, 0.032, 0.185, 0.028, '#6b815c'))
  })
  b.at({ x: center - 0.482, y: lip + 0.031, z: 0.33, rz: half, ry: -0.11 }, () => {
    b.lathe(0, 0, 0, 0.031, 0.346, '#fff2d5', 'matte', 1, 14)
    b.lathe(0, 0, 0, 0.033, 0.052, '#773348', 'linen')
    for (const dy of [-0.021, 0.021]) b.lathe(0, dy, 0, 0.034, 0.003, brass, 'brass')
  })
}
