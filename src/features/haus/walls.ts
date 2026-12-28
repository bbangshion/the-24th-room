import { members } from '../../data/catalog'
import { printUrl, records, recordCover } from './collection'
import { walnut, ink, bronze, half, cream, door, label, windowBay } from './fittings'
import type { Batch } from './surfaces'

// Two sides of one room, so turning around never remounts the scene or a second renderer.
export function walls(b: Batch, x: number, z: number) {
  b.mat.largePage()
  const rail = (y: number, w: number) => {
    b.box(0, y, 0.09, w, 0.018, 0.132, walnut, 'timber')
    b.box(0, y + 0.01, 0.154, w, 0.024, 0.009, bronze, 'brass')
    b.face(0, y - 0.03, 0.016, w, 0.086, 'shade', '#382215')
  }
  function panel(c: string, title: string) {
    b.box(0, 1.275, 0.012, 3.54, 2.45, 0.023, c, 'lime')
    for (const s of [-1, 1]) {
      b.box(s * 1.795, 1.27, 0.051, 0.052, 2.46, 0.089, walnut, 'timber')
      b.box(s * 1.557, 2.375, 0.14, 0.019, 0.16, 0.018, bronze, 'brass')
      b.box(s * 1.557, 2.438, 0.078, 0.018, 0.021, 0.126, bronze, 'brass')
    }
    b.box(0, 2.326, 0.155, 3.23, 0.038, 0.055, bronze, 'brass')
    b.box(0, 2.306, 0.156, 3.21, 0.008, 0.03, '#ffe4b8', 'bulb')
    b.face(0, 2.15, 0.026, 3.52, 0.68, 'halo', '#fff1cf')
    b.print(0, 2.165, 0.03, 1.68, 0.121, 644, 46, label(title, c, '#fff1dc'))
    b.box(0, 0.177, 0.053, 3.42, 0.166, 0.068, walnut, 'timber')
    b.box(0, 0.258, 0.08, 3.43, 0.012, 0.032, bronze, 'brass')
  }
  b.at({ z: -z }, () => {
    panel('#40382e', '01     /     T H E    R E C O R D S')
    const jackets = records.slice(-48)
    for (let i = 0; i < 6; i++) rail(1.777 - i * 0.283, 3.08)
    jackets.forEach((r, i) => {
      const cx = ((i % 8) - 3.5) * 0.375,
        y = 1.908 - Math.floor(i / 8) * 0.283
      b.at({ x: cx, y, z: 0.082, rx: -0.14 }, () => {
        b.box(0, 0, 0, 0.258, 0.258, 0.022, '#c7bba6')
        b.face(0, 0, 0.012, 0.254, 0.254, 'photo', '#fffdf9', b.mat.photo(recordCover(r.id), 96, 96))
        b.hit('album-' + r.id, 0, 0, 0.008, 0.337, 0.265, 0.04)
      })
    })
    if (jackets.length < 48) b.print(1.31, 0.49, 0.032, 0.277, 0.11, 136, 56, label('WAV', '#40382e'))
  })
  // Start a fresh shelf so the taller prints never fragment the jacket rows.
  b.mat.photos?.newRow()
  b.at({ z, ry: Math.PI }, () => {
    panel('#373633', '02     /     S 0 1    —    S 2 4')
    members.forEach((m, i) => {
      const cx = ((i % 8) - 3.5) * 0.387,
        cy = 1.802 - Math.floor(i / 8) * 0.561
      b.face(cx + 0.014, cy - 0.03, 0.029, 0.447, 0.67, 'shade', '#160e0a')
      b.box(cx, cy, 0.062, 0.326, 0.518, 0.047, ink, 'timber')
      b.box(cx, cy, 0.086, 0.303, 0.492, 0.01, cream)
      b.face(cx, cy + 0.025, 0.093, 0.269, 0.415, 'photo', '#ffffff', b.mat.photo(printUrl(m.id), 108, 166))
      b.print(
        cx + 0.009,
        cy - 0.214,
        0.094,
        0.24,
        0.045,
        138,
        26,
        label(m.id + '  ' + m.ko, '#ede0c8', '#312b25'),
      )
      b.box(cx - 0.131, cy - 0.213, 0.096, 0.012, 0.034, 0.004, m.color, 'ink')
      b.hit('face-' + m.id, cx, cy, 0.082, 0.365, 0.54, 0.06)
    })
  })
  b.at({ x, ry: -half }, () => door(b, 'lobby', 'LOBBY', '#ca9a66', true, 'HAUS'))
  b.at({ x: -x, ry: half }, () => windowBay(b, 2.05))
  for (const sig of [-1, 1]) {
    b.box(0, 2.54, sig * 2.2, 3.62, 0.06, 0.044, ink)
    for (const pos of [-1.19, 0, 1.19]) {
      b.lathe(pos, 2.47, sig * 2.2, 0.044, 0.12, ink)
      b.lathe(pos, 2.41, sig * 2.2, 0.038, 0.009, '#fff2d5', 'bulb')
    }
  }
  // The bench stays outside both wall inspection paths.
  b.at({ x: -1.99, ry: half }, () => {
    b.hit('', 0, 0.25, 0, 1.96, 0.5, 0.54, true)
    b.contact(0, 0, 2.4, 0.89)
    for (const pos of [-0.81, 0.81]) b.box(pos, 0.185, 0, 0.094, 0.37, 0.422, walnut, 'timber')
    b.box(0, 0.372, 0, 1.92, 0.04, 0.49, walnut, 'timber')
    b.box(0, 0.435, 0, 1.9, 0.108, 0.47, '#ad9270', 'linen', 0.038)
  })
}
