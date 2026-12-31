import { Batch } from './surfaces'
import { bronze, cream, half, ink, walnut, books } from './fittings'
import { recordCover, records } from './collection'

export function pictureLight(b: Batch, x: number, y: number, z: number, w: number) {
  b.box(x, y + 0.026, z - 0.061, 0.102, 0.064, 0.026, walnut, 'timber')
  b.box(x, y + 0.026, z, 0.018, 0.018, 0.128, bronze, 'brass')
  b.box(x, y, z + 0.066, w, 0.057, 0.059, '#997345', 'brass', 0.016)
  b.box(x, y - 0.029, z + 0.066, w - 0.02, 0.009, 0.044, '#ffdf9e', 'bulb')
  b.face(x, y - 0.18, z - 0.052, w * 2.45, 0.69, 'halo', '#ffc98a')
}

export function foyer(b: Batch) {
  // Two stepped plaster surrounds just outside the door leaves.
  for (const x of [-1.15, 1.15]) {
    for (const sign of [-1, 1]) {
      b.box(x + sign * 0.556, 1.1, 0.03, 0.038, 2.2, 0.059, '#b5a38b', 'lime')
      b.box(x + sign * 0.534, 1.094, 0.058, 0.009, 2.188, 0.012, bronze, 'brass')
    }
    b.box(x, 2.205, 0.028, 1.15, 0.06, 0.057, '#c8b79d', 'lime')
    b.box(x, 2.196, 0.06, 1.07, 0.009, 0.012, bronze, 'brass')
    b.face(x, 2.27, 0.035, 1.24, 0.46, 'shade', '#514430')
    const s = x * 1.585
    b.box(s, 1.68, 0.079, 0.084, 0.382, 0.082, walnut, 'timber')
    for (const dy of [-0.136, 0.136]) b.lathe(s, 1.68 + dy, 0.154, 0.054, 0.037, bronze, 'brass')
    b.lathe(s, 1.68, 0.154, 0.046, 0.253, '#ffe0a6', 'bulb')
    b.face(s, 1.68, 0.075, 0.98, 1.85, 'halo', '#ffcb81')
  }
  pictureLight(b, -0.035, 2.241, 0.144, 0.49)
  for (const side of [-1, 1]) {
    b.box(side * 0.573, 1.277, 0.067, 0.009, 2.47, 0.012, bronze, 'brass')
    b.box(side * 0.582, 1.277, 0.032, 0.012, 2.476, 0.039, '#ffe4b9', 'bulb')
  }
  // A walnut tray with a brass key and fob.
  b.lathe(-0.124, 0.748, 0.409, 0.079, 0.016, '#543628', 'timber', 1.06)
  b.lathe(-0.145, 0.76, 0.411, 0.024, 0.008, bronze, 'brass')
  b.box(-0.112, 0.761, 0.411, 0.057, 0.007, 0.011, bronze, 'brass')
  b.box(-0.088, 0.761, 0.403, 0.014, 0.007, 0.014, bronze, 'brass')
}

export function listeningWall(b: Batch, focus?:string, kept:string[]=[]) {
  const oak = '#644632'
  // Jacket ledge above the TV. The album targets share the existing gallery IDs.
  b.box(-0.105, 1.855, 0.105, 2.345, 0.047, 0.198, oak, 'timber', 0.006)
  b.box(-0.105, 1.836, 0.194, 2.336, 0.009, 0.016, bronze, 'brass')
  b.face(-0.105, 1.76, 0.06, 2.74, 0.34, 'shade', '#36291f')
  b.box(-0.105, 1.83, 0.162, 2.2, 0.009, 0.017, '#ffe7bc', 'bulb')
  b.face(-0.105, 1.794, 0.071, 2.64, 0.29, 'halo', '#ffcc7e')
  const albums = [...new Set([focus,...kept,'access','lit-pop','dream-drip'])].flatMap(id=>records.filter(r=>r.id===id)).slice(0,3)
  if(albums.length===3)albums.splice(1,0,albums.shift()!)
  for (const [i, r] of albums.entries()) {
    b.at({ x: -0.978 + i * 0.349, y: 2.043, z: 0.129, rx: -0.11, rz: i === 1 ? 0.032 : 0 }, () => {
      b.box(0, 0, 0, 0.324, 0.324, 0.026, ink, 'matte')
      b.face(0, 0, 0.015, 0.318, 0.318, 'photo', '#fffaf5', b.mat.photo(recordCover(r.id), 128, 128))
      b.hit('album-' + r.id, 0, 0, 0.019, 0.322, 0.322, 0.033)
    })
  }
  books(b, 0.11, 1.879, 0.127, 6, true)
  b.hit('deck18',.7,1.98,.166,.49,.27,.21)
  // Horizontal radio with woven grille, tuner and two knobs.
  b.box(0.7, 1.98, 0.136, 0.416, 0.203, 0.159, oak, 'timber', 0.021)
  b.box(0.7, 1.98, 0.219, 0.39, 0.168, 0.01, '#c8ae89', 'linen')
  b.box(0.81, 2.014, 0.228, 0.102, 0.034, 0.012, ink)
  for (const x of [0.78, 0.847])
    b.at({ x, y: 1.95, z: 0.231, rx: half }, () => b.lathe(0, 0, 0, 0.022, 0.023, bronze, 'brass'))
  for (const sign of [-1, 1]) {
    const x = sign * 1.027
    b.contact(x, 0.289, 0.365, 0.368, 0.458)
    b.box(x, 0.623, 0.273, 0.193, 0.331, 0.235, oak, 'timber', 0.009)
    b.box(x, 0.624, 0.392, 0.172, 0.311, 0.011, '#242320', 'linen')
    for (const [y, r] of [
      [0.576, 0.068],
      [0.713, 0.032],
    ]) {
      b.at({ x, y, z: 0.403, rx: half }, () => {
        b.lathe(0, 0, 0, r, 0.009, '#82715d', 'brass')
        b.lathe(0, 0.006, 0, r * 0.91, 0.008, '#373737', 'matte', 0.94)
        b.lathe(0, 0.013, 0, r * 0.43, 0.01, '#121316')
      })
    }
  }
}
export function sofaThrow(b: Batch) {
  // Fold the cover over the rolled back, with a woven stripe on both faces.
  const ox = 0.228
  for (let i = 0; i < 11; i++) {
    const x = ox + (i - 5) * 0.046,
      c = i === 1 || i === 8 || i === 9 ? '#7c5944' : '#d5c3a4'
    const drop = 0.32 + 0.037 * Math.sin(i * 0.79)
    const fold = 0.012 * Math.sin(i * 1.56)
    b.box(x, 0.903 + fold / 2, 0.391, 0.047, 0.031, 0.275 + fold, c, 'linen')
    b.box(x, 0.901 - drop * 0.5, 0.518 + fold, 0.047, drop, 0.031, c, 'linen')
    for (const u of [-0.013, 0, 0.013])
      b.box(x + u, 0.89 - drop, 0.518 + fold, 0.007, 0.041, 0.01, c, 'linen')
  }
}
export function studioRail(b: Batch) {
  b.box(0.016, 2.301, 0.102, 3.446, 0.046, 0.205, '#815741', 'timber')
  b.box(0.016, 2.284, 0.205, 3.444, 0.016, 0.009, bronze, 'brass')
  b.box(0.016, 2.277, 0.162, 3.36, 0.01, 0.017, '#ffe1ae', 'bulb')
  for (let j = 0; j < 3; j++) b.face(-1.08 + j * 1.08, 2.172, 0.013, 1.96, 0.73, 'halo', '#ffd19d')
  for (const x of [-1.69, 1.687]) b.box(x, 1.499, 0.037, 0.047, 1.6, 0.081, walnut, 'timber')
  b.box(0.945, 1.133, 0.112, 0.873, 0.038, 0.216, walnut, 'timber')
  b.face(0.945, 1.091, 0.015, 1.06, 0.26, 'shade', '#483a27')
  pictureLight(b, 0.942, 1.982, 0.136, 0.38)
  b.box(-0.9, 1.526, 0.101, 1.393, 0.003, 0.002, cream, 'linen')
  for (let j = 0; j < 4; j++) {
    const cx = -1.496 + j * 0.395
    b.box(cx, 2.142, 0.105, 0.025, 0.061, 0.041, bronze, 'brass')
  }
  // Sleeves and platter sit clear of the stick dock.
  b.box(0.87, 0.724, 0.295, 0.422, 0.067, 0.31, '#4a3731', 'timber', 0.01)
  b.lathe(0.824, 0.766, 0.299, 0.137, 0.021, ink, 'matte', 1, 36)
  b.lathe(0.824, 0.78, 0.299, 0.048, 0.008, '#ac6c4b')
  b.lathe(0.824, 0.789, 0.299, 0.006, 0.012, bronze, 'brass')
  b.lathe(1.036, 0.778, 0.19, 0.028, 0.045, bronze, 'brass')
  b.line(
    [
      [1.036, 0.808, 0.19],
      [1.026, 0.808, 0.328],
      [0.964, 0.797, 0.366],
    ],
    0.006,
    cream,
  )
  b.box(0.97, 0.794, 0.364, 0.019, 0.017, 0.04, ink)
  b.hit('albums', 0.87, 0.754, 0.295, 0.43, 0.135, 0.33)
}
