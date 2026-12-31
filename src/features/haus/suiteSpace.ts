import {plate176} from './signature176'
import { editions } from './folio'
import { surround, journalTable } from './studios'
import { Color } from 'three'
import { currentPortrait } from '../../data/currentPortrait'
import { asset } from '../../data/DataSyncService'
import type { MemberTheme } from './MemberSuite'
import { printUrl, recordCover } from './collection'
import {
  books,
  bronze,
  cream,
  door,
  half,
  ink,
  label,
  lamp,
  oak,
  pendant,
  plant,
  rug,
  sideboard,
  walnut,
  windowBay,
} from './fittings'
import type { Batch } from './surfaces'
import { keepsake } from './keepsakes'

// Different room plans share the wall, sill and case dimensions, so their hit areas
// are derived from the same coordinates that place each physical exhibit.
import { portrait12 } from './commencement'
import { bouquet } from './apartment78'
const plans = [
  ['shelf', 'linen', 'film', 'arch', 'desk', 'gallery'],
  ['arch', 'desk', 'gallery', 'shelf', 'film', 'linen'],
  ['gallery', 'film', 'linen', 'arch', 'desk', 'shelf'],
  ['shelf', 'linen', 'film', 'desk', 'arch', 'gallery'],
].flat()
export function furnishSuite(b: Batch, t: MemberTheme, x: number, z: number, portrait: string) {
  const e = editions[t.memberId]
  if (e) journalTable(b, t, e)
  const n = Number(t.memberId.slice(1)) - 1,
    layout = plans[n],
    a = e?.cloth ?? t.accent,
    base = e?.wall ?? t.wall
  const mirror = [1, -1, -1, 1, -1, 1][n % 6]
  const mat = new Color(a).lerp(new Color('#ccc0a7'), 0.22)
  const wood =
    e?.wood ?? (layout === 'desk' || layout === 'shelf' ? walnut : layout === 'arch' ? oak : '#584637')
  const center =
    (
      { desk: -0.242, linen: 0.18, shelf: 0.296, film: -0.131, arch: 0, gallery: 0.322 } as Record<
        string,
        number
      >
    )[layout] * mirror
  const left = center > 0 ? -1 : 1
  const pw = layout === 'film' ? 0.86 : layout === 'gallery' ? 0.92 : 0.769
  const ph = pw * (t.memberId === 'S12' ? 1.5 : 1.44)
  const y = layout === 'film' ? 1.533 : 1.57
  const lip = layout === 'desk' ? 0.765 : layout === 'film' ? 0.605 : 0.685
  const cloth = layout === 'linen'
  const vertical = layout === 'shelf' || layout === 'gallery' || layout === 'desk'
  const frameWood = cloth ? '#ebe1cd' : layout === 'film' ? ink : wood
  b.at({ x: -x, ry: half, z: [0.28, -0.57, 0.19, -0.43, 0.27, 0.78][n % 6] }, () =>
    windowBay(b, cloth ? 2.48 : 1.62),
  )
  b.at({ x, ry: -half, z: 0.86 }, () => door(b, 'hall', 'HALL', t.color, true, '24'))
  b.at({ z: -z }, () => {
    const dark = layout === 'gallery' || layout === 'film' || layout === 'shelf'
    b.box(0, 1.275, 0.013, x * 2 - 0.08, 2.45, 0.022, e ? base : dark ? base : mat, cloth ? 'linen' : 'lime')
    if (e) surround(b, e, center, y, pw, ph)
    if (layout === 'shelf' || layout === 'desk') {
      for (let i = 0; i < 24; i++)
        b.box(
          left * (1.895 - i * 0.052),
          1.297,
          0.037,
          0.031,
          2.38,
          0.039,
          i % 3 === 0 ? wood : '#89644b',
          'timber',
        )
    } else if (layout === 'arch') {
      b.at({ x: center, y: 1.519, z: 0.038, rx: half }, () =>
        b.lathe(0, 0, 0, 0.824, 0.024, e.inset, 'matte', 1, 40),
      )
      b.box(center, 0.876, 0.04, 1.648, 1.294, 0.03, e.inset)
    } else {
      for (const dx of [-1.76, -1.69, 1.69, 1.76]) b.box(dx, 1.32, 0.044, 0.021, 2.32, 0.018, wood, 'timber')
      b.box(0, 2.352, 0.044, 3.55, 0.019, 0.019, wood, 'timber')
      if (cloth)
        for (let i = 0; i < 6; i++)
          b.box(left * (0.78 + i * 0.062), 1.56, 0.043, 0.014, 1.48, 0.022, cream, 'linen')
    }
    b.face(center + 0.04, y - 0.04, 0.058, pw * 1.94, ph * 1.44, 'shade', '#24150f')
    b.box(center, y, 0.081, pw + 0.103, ph + 0.128, 0.049, frameWood, 'timber')
    b.box(center, y, 0.108, pw + 0.086, ph + 0.109, 0.01, layout === 'film' ? a : cream)
    b.face(
      center,
      y,
      0.117,
      pw,
      ph,
      'photo',
      '#fffdfa',
      t.memberId === 'S12' ? b.mat.portrait(portrait12, portrait, 300, 450) : b.mat.portrait(portrait, printUrl(t.memberId), 312, 451),
    )
    b.hit(t.memberId === 'S12' ? 'graduation' : 'portrait', center, y, 0.11, pw + 0.096, ph + 0.11, 0.048)
    b.box(center, y + ph / 2 + 0.124, 0.186, pw * 0.688, 0.031, 0.054, bronze, 'brass')
    b.box(center, y + ph / 2 + 0.106, 0.185, pw * 0.665, 0.007, 0.029, '#fff4db', 'bulb')
    b.box(center, y + ph / 2 + 0.131, 0.112, 0.016, 0.017, 0.15, bronze, 'brass')
    b.face(center, y + ph * 0.44, 0.064, pw * 1.85, 0.73, 'halo', '#f7c994')
    const right = center + left * (layout === 'gallery' ? 1.23 : 1.095)
    b.print(right, 1.955, 0.09, 0.707, 0.143, 256, 52, label(t.memberId + '   ' + t.name, base, '#fff9ec'))
    b.print(right, 1.809, 0.09, 0.72, 0.142, 290, 57, (c, w, h) => {
      c.fillStyle = base
      c.fillRect(0, 0, w, h)
      c.fillStyle = a
      c.font = 'italic 35px Georgia,serif'
      c.textAlign = 'center'
      c.fillText(t.title, w * 0.5, h * 0.72, w - 5)
    })
    b.hit('portrait', right, 1.868, 0.088, 0.783, 0.317, 0.035)
    // Keep the complete three-sleeve set clear of the matte, even at phone width.
    const cx = center - left * (pw / 2 + (vertical ? 0.331 : 0.468))
    const cy = vertical ? 1.99 : 1.84
    t.sleeves.forEach((id, i) => {
      const xx = vertical ? cx : cx + (i === 0 ? 0 : i === 1 ? -0.167 : 0.167)
      const yy = vertical ? cy - 0.365 * i : cy - (i === 0 ? 0 : 0.401)
      const size = vertical ? 0.298 : i === 0 ? 0.343 : 0.296
      b.at({ x: xx, y: yy, z: 0.105, rx: -0.08 }, () => {
        b.box(0, 0, 0, size + 0.016, size + 0.016, 0.027, ink, 'timber')
        b.face(0, 0, 0.016, size, size, 'photo', '#ffffff', b.mat.photo(recordCover(id), 139, 139))
        b.hit('album-' + id, 0, 0, 0.024, size + 0.018, size + 0.018, 0.033)
      })
      if (vertical || i !== 2) {
        const w = vertical ? 0.414 : i === 0 ? 0.485 : 0.683
        b.box(cx, yy - size / 2 - 0.018, 0.112, w, 0.024, 0.141, wood, 'timber')
        b.box(cx, yy - size / 2 - 0.008, 0.179, w, 0.016, 0.012, bronze, 'brass')
        b.face(cx, yy - size / 2 - 0.044, 0.065, w, 0.073, 'shade', '#241608')
      }
    })
    const length = layout === 'gallery' ? 2.91 : 3.34
    if (layout === 'desk') {
      b.box(0, lip - 0.022, 0.351, length, 0.044, 0.631, wood, 'timber', 0.016)
      for (const s of [-1, 1]) b.box(s * 1.535, lip / 2, 0.351, 0.067, lip, 0.569, walnut, 'timber')
      b.box(0, 0.483, 0.171, 3.05, 0.202, 0.051, wood, 'timber')
      b.hit('', 0, lip / 2, 0.35, length, lip, 0.64, true)
      b.box(-0.32, lip - 0.114, 0.407, 0.704, 0.129, 0.442, walnut, 'timber', 0.012)
      b.box(-0.32, lip - 0.104, 0.643, 0.092, 0.012, 0.031, bronze, 'brass')
      b.at({ x: 0.36, y: lip + 0.007, z: 0.43, ry: 0.125 }, () => {
        b.box(0, 0, 0, 0.4, 0.014, 0.256, base, 'linen')
        b.box(0.012, 0.009, 0, 0.335, 0.009, 0.218, cream)
        b.box(0.106, 0.018, 0, 0.01, 0.01, 0.165, bronze, 'brass')
      })
    } else if (layout === 'gallery' || layout === 'shelf') {
      const l = length / 2
      b.contact(0, 0.309, length + 0.6, 0.922)
      b.hit('', 0, lip * 0.5, 0.301, length, lip, 0.472, true)
      b.box(0, lip * 0.5, 0.108, length - 0.06, lip - 0.1, 0.029, ink)
      for (let j = 0; j <= 5; j++)
        b.box((j * length) / 5 - l, lip * 0.5, 0.31, 0.044, lip, 0.408, wood, 'timber')
      for (const h of [lip - 0.025, 0.093]) b.box(0, h, 0.31, length + 0.075, 0.05, 0.456, wood, 'timber')
      for (let j = 0; j < 5; j++) {
        const u = ((j + 0.5) * length) / 5 - l
        if ((n + j) % 3 === 1) {
          b.box(u, 0.28, 0.323, 0.484, 0.313, 0.336, mat, 'linen', 0.021)
          b.box(u, 0.311, 0.494, 0.124, 0.042, 0.009, cream)
          b.box(u, 0.311, 0.501, 0.081, 0.013, 0.008, bronze, 'brass')
        } else if ((n + j) % 3 === 0) books(b, u - 0.175, 0.118, 0.378, 5 + j, true)
        else {
          books(b, u + 0.087, 0.118, 0.35, 3 + (j % 3))
          b.lathe(u - 0.133, 0.191, 0.37, 0.066, 0.146, cream, 'matte', 0.744)
        }
      }
    } else if (layout === 'arch') {
      // A pair of separate oak consoles follows the two wings of the arch.
      const offset = 0.82, width = 1.17
      const bridge = 2 * offset - width
      for (const d of [-1, 1]) sideboard(b, d * offset, 0.305, width, lip)
      b.box(0, lip - 0.026, 0.309, bridge, 0.052, 0.415, wood, 'timber')
      b.hit('', 0, lip * 0.5, 0.309, bridge, lip, 0.415, true)
      b.at({ y: 1.515, z: 0.065, rx: half }, () => b.lathe(0, 0, 0, 0.714, 0.008, base, 'linen', 1, 38))
    } else {
      sideboard(b, 0, 0.31, length, lip)
      if (cloth) {
        b.box(0, lip + 0.004, 0.314, 1.12, 0.01, 0.454, base, 'linen')
        b.box(0, lip - 0.109, 0.544, 1.12, 0.224, 0.013, base, 'linen')
        for (const d of [-1, 1]) b.box(d * 0.486, lip - 0.11, 0.552, 0.013, 0.211, 0.003, a, 'linen')
      } else {
        b.box(0, lip - 0.009, 0.302, length, 0.027, 0.46, ink, 'matte')
        b.box(0, lip - 0.03, 0.524, length, 0.011, 0.006, '#ffe3b4', 'bulb')
      }
    }
    const propX = right * 0.88
    if (layout === 'film') {
      for (const sign of [-1, 1]) {
        b.box(sign * 1.385, 1.434, 0.057, 0.14, 1.67, 0.026, ink)
        for (let j = 0; j < 17; j++) b.box(sign * 1.385, 0.71 + j * 0.092, 0.075, 0.048, 0.027, 0.01, cream)
      }
    }
    b.at({ x: propX, y: lip, z: layout === 'desk' ? 0.412 : 0.306 }, () => {
      b.contact(0, 0, 0.96, 0.483, 0.002)
      b.hit('reading', 0, 0.334, 0, 0.89, 0.675, 0.465)
      keepsake(b, t)
    })
    if (vertical) books(b, cx - 0.1, lip, 0.282, 6, true)
    else {
      lamp(b, cx, lip, 0.297)
      b.face(cx, lip + 0.36, 0.071, 1.06, 1.15, 'halo', '#f4c489')
    }
    if (t.memberId === 'S12') bouquet(b, center, lip)
    const plate = center
    b.at({ x: plate, y: lip + 0.072, z: 0.349, rx: -0.2 }, () => {
      b.box(0, 0, 0, 0.537, 0.142, 0.019, bronze, 'brass')
      b.print(0, 0, 0.011, 0.52, 0.129, 268, 67, label(t.memberId === 'S12' ? '졸업 축하해   /   26.12.29' : t.prop, base))
      b.hit(t.memberId === 'S12' ? 'graduation' : 'reading', 0, 0, 0.01, 0.552, 0.18, 0.04)
    })
    if (layout === 'shelf' || layout === 'film') books(b, center - left * 0.437, lip, 0.326, 3)
  })
  b.at({ x, ry: -half, z: -0.792 }, () => {
    b.box(0, 1.483, 0.053, 0.739, 0.863, 0.052, wood, 'timber')
    b.box(0, 1.483, 0.086, 0.709, 0.834, 0.021, cream)
    b.print(0, 1.48, 0.099, 0.665, 0.759, 182, 199, (c, w, h) => {
      c.fillStyle = '#f4eedf'
      c.fillRect(0, 0, w, h)
      c.textAlign = 'center'
      c.fillStyle = base
      c.font = '600 18px sans-serif'
      c.fillText(t.memberId + '    /    ' + t.name, w / 2, 38)
      c.font = 'italic 49px Georgia,serif'
      c.fillText(t.schedule[0].slice(0, 5).replace('-', '.'), w / 2, 109)
      c.fillStyle = '#785e46'
      c.font = '12px sans-serif'
      c.fillText('B I R T H D A Y', w / 2, 138)
      c.fillText(t.schedule[1], w / 2, 178)
    })
    b.hit('schedule', 0, 1.48, 0.081, 0.795, 0.901, 0.121)
    if (!vertical) plant(b, -0.19, 0, 0.299, 1.05)
    else lamp(b, 0, 0, 0.309, true)
    b.hit('', -0.08, 0.553, 0.306, 0.465, 1.13, 0.44, true)
  })
  b.at({ z, ry: Math.PI }, () => {
    for(const side of [-1,1]){
      const cx=side*.83-.05,cy=1.58
      b.box(cx,cy,.048,.563,.861,.052,wood,'timber')
      b.box(cx,cy,.078,.533,.831,.012,bronze,'brass')
      b.print(cx,cy,.085,.512,.806,144,226,plate176(t,side))
      b.hit('tour176',cx,cy,.089,.57,.87,.041)
    }
    b.box(-0.05, 1.58, 0.059, 0.525, 0.774, 0.067, ink, 'timber')
    b.face(
      -0.05,
      1.58,
      0.095,
      0.488,
      0.743,
      'photo',
      '#fffdf7',
      b.mat.photo(asset(currentPortrait(t.memberId).high), 160, 244),
    )
    b.hit('portrait', -0.05, 1.58, 0.096, 0.534, 0.786, 0.04)
    b.print(0, 0.997, 0.043, 1.05, 0.15, 304, 44, label('S 0 1   —   S 2 4    /    WAV', base))
    b.hit('portraits', 0, 0.997, 0.045, 1.07, 0.17, 0.04)
  })
  // Keep the centre and the door swing clear.
  if (!['daybed', 'moon', 'flowers', 'travel', 'library', 'mobile'].includes(e?.station))
    b.at({ x: -1.46, z: layout === 'desk' ? 0.167 : 0.81, ry: half + 0.18 }, () => {
      b.contact(0, 0, 1.365, 1.143)
      b.hit('', 0, 0.431, 0, 0.818, 0.862, 0.811, true)
      for (const s of [-1, 1])
        for (const f of [-1, 1]) b.lathe(s * 0.291, 0.152, f * 0.264, 0.026, 0.303, walnut, 'timber')
      b.box(0, 0.35, 0, 0.78, 0.201, 0.705, base, 'linen', 0.068)
      b.box(0, 0.422, 0.038, 0.712, 0.115, 0.635, a, 'linen', 0.049)
      b.at({ rx: -0.135 }, () => b.box(0, 0.578, -0.296, 0.81, 0.632, 0.133, base, 'linen', 0.065))
      b.at({ rx: -0.238, rz: -0.133 }, () =>
        b.box(-0.091, 0.577, 0.064, 0.408, 0.372, 0.151, a, 'linen', 0.074),
      )
    })
  rug(b, 0.026, 0.039, layout === 'desk' ? 1.823 : 2.31, 2.25, e?.cloth ?? base)
  pendant(b, mirror * 1.096, -0.49, 2.207, layout === 'linen' ? 0.95 : 0.72)
}
