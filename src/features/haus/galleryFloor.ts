import { asset } from '../../data/DataSyncService'
import { members } from '../../data/catalog'
import {
  books,
  bronze,
  cream,
  door,
  half,
  ink,
  label,
  lamp,
  plant,
  rug,
  sideboard,
  walnut,
  windowBay,
} from './fittings'
import { pictureLight } from './joinery'
import { recordCover } from './collection'
import { phoneDock } from './creator'
import type { SceneData } from './scene'
import type { Batch } from './surfaces'

const pine = '#263e37',
  bone = '#f3e1bd',
  gold = '#debb79',
  black = '#312620'
const wave = (i: number, n: number) => (i * Math.PI * 2) / n

function sculpture(b: Batch) {
  b.at({ z: -0.68 }, () => {
    b.hit('centerpiece', 0, 0.55, 0, 1.44, 1.1, 1.44, true)
    b.contact(0, 0, 2.74, 2.6, 0.026)
    b.lathe(0, 0.082, 0, 0.67, 0.121, black, 'timber', 1, 48)
    b.lathe(0, 0.143, 0, 0.71, 0.02, gold, 'brass', 1, 48)
    b.lathe(0, 0.317, 0, 0.68, 0.339, walnut, 'timber', 1, 48)
    for (let i = 0; i < 72; i++)
      b.at({ ry: wave(i, 72) }, () => b.box(0, 0.315, 0.682, 0.047, 0.323, 0.022, '#80533a', 'timber'))
    b.lathe(0, 0.487, 0, 0.702, 0.032, gold, 'brass', 1, 64)
    b.lathe(0, 0.534, 0, 0.737, 0.063, '#ebe1c9', 'lime', 0.995, 64)
    b.lathe(0, 0.58, 0, 0.48, 0.03, pine, 'matte', 0.985, 48)
    b.contact(0, 0, 0.87, 0.82, 0.597)
    b.lathe(0, 0.615, 0, 0.121, 0.041, gold, 'brass', 0.89, 32)
    for (const m of members)
      b.at({ ry: wave(m.index - 1, 24) }, () => {
        b.box(0, 0.57, 0.612, 0.088, 0.008, 0.105, bronze, 'brass')
        b.box(0, 0.577, 0.612, 0.071, 0.007, 0.085, m.color, 'matte')
      })
    // Three folded ribbons, each rising from the same cast brass foot.
    for (let j = 0; j < 3; j++)
      b.at({ ry: wave(j, 3) + 0.27 }, () => {
        const ribbon = [
          [0, 0.6, 0],
          [0.17, 0.675, 0.04],
          [0.29, 0.81, 0.08],
          [0.26, 0.952, 0.048],
          [0.1, 1.077, -0.01],
          [-0.095, 1.031, -0.048],
          [-0.12, 0.9, -0.062],
          [0.02, 0.767, 0.017],
          [0.056, 0.628, 0.06],
          [0, 0.6, 0],
        ]
        b.line(ribbon, 0.022, j === 1 ? '#c59457' : gold, 'brass')
        b.line(
          ribbon.map(([x, y, z]) => [x, y, z + 0.023]),
          0.006,
          '#ffedcb',
          'bulb',
        )
      })
    b.box(0, 0.32, 0.699, 0.48, 0.176, 0.032, bronze, 'brass')
    b.print(0, 0.32, 0.717, 0.46, 0.156, 196, 65, label('THE 24TH', pine, bone))
  })
  // A single suspended gallery ring and three thin suspension wires.
  for (const y of [2.365, 2.409])
    b.line(
      Array.from({ length: 25 }, (_, i) => [
        0.79 * Math.sin(wave(i, 24)),
        y,
        -0.68 + 0.79 * Math.cos(wave(i, 24)),
      ]),
      0.023,
      y < 2.4 ? '#ffe5b4' : bronze,
      y < 2.4 ? 'bulb' : 'brass',
    )
  for (let i = 0; i < 3; i++)
    b.at({ ry: wave(i, 3), z: -0.68 }, () => b.lathe(0, 2.49, 0.79, 0.006, 0.16, bronze, 'brass'))
}
function cabinets(b: Batch, data: SceneData) {
  for (const side of [-1, 1])
    b.at({ x: side * 2.365 }, () => {
      sideboard(b, 0, 0.295, 1.11, 0.85, side < 0 ? 'collection' : 'display')
      b.box(0, 1.51, 0.056, 1.104, 1.35, 0.079, pine, 'linen')
      for (const x of [-0.535, 0.535]) {
        for (const z of [0.115, 0.464]) b.box(x, 1.51, z, 0.026, 1.36, 0.026, bronze, 'brass')
        b.at({ x, y: 1.51, z: 0.29, ry: -Math.sign(x) * half }, () =>
          b.face(0, 0, 0, 0.339, 1.314, 'glass', '#cddacb'),
        )
      }
      for (const y of [1.33, 2.165]) {
        b.box(0, y, 0.28, 1.123, 0.039, 0.447, walnut, 'timber')
        b.box(0, y - 0.023, 0.421, 1.012, 0.008, 0.026, '#ffe6bd', 'bulb')
        b.face(0, y - 0.208, 0.102, 1.01, 0.568, 'halo', '#ffdeab')
      }
      b.face(0, 1.5, 0.469, 1.056, 1.286, 'glass', '#d8ebed')
      b.hit(side < 0 ? 'collection' : 'display', 0, 1.716, 0.284, 1.09, 0.798, 0.347)
      if (side < 0) {
        b.face(
          0,
          1.74,
          0.199,
          0.353,
          0.533,
          'edition',
          '#fff',
          b.mat.printPhoto(asset('media/haus/binary01.webp'), 140, 210),
        )
        for (const [j, name] of ['A01', 'C01', 'D02', 'E01'].entries()) {
          const x = j % 2 ? 0.35 : -0.35,
            y = 1.575 + Math.floor(j / 2) * 0.312
          b.box(x, y, 0.17, 0.175, 0.26, 0.023, ['#acccc7', '#ecd2aa', '#dba49a', '#97ad9b'][j], 'brass')
          b.print(x, y, 0.184, 0.111, 0.051, 58, 26, label(name, black, gold))
        }
        b.hit('collection', -0.16, 1.203, 0.23, 0.71, 0.177, 0.28)
        for (const [j, id] of ['access', 'dream-drip', 'lit-pop'].entries()) {
          const x = -0.395 + j * 0.208
          b.box(x, 0.978, 0.213, 0.198, 0.236, 0.03, cream)
          b.face(x, 0.989, 0.23, 0.186, 0.186, 'edition', '#fff', b.mat.printPhoto(recordCover(id), 74, 74))
          b.hit('album-' + id, x, 0.985, 0.236, 0.193, 0.243, 0.026)
        }
      } else {
        const card = data.exhibits.showcase
        const x = card?.x || 0,
          y = 1.735 + (card?.y || 0),
          s = card?.scale || 1
        b.box(x, y, 0.149, 0.31 * s, 0.45 * s, 0.046, gold, 'brass')
        b.box(x, y, 0.175, 0.285 * s, 0.423 * s, 0.011, cream)
        if (card?.url)
          b.face(x, y, 0.185, 0.251 * s, 0.39 * s, 'edition', '#fff', b.mat.printPhoto(card.url, 141, 219))
        else b.print(x, y, 0.185, 0.248, 0.127, 96, 46, label('Objekt', pine, gold))
        books(b, -0.23, 0.85, 0.29, 6, true)
        plant(b, 0.259, 0.85, 0.235, 0.427)
        b.hit('display', 0, 1.058, 0.3, 1.08, 0.42, 0.37)
      }
      b.print(
        0,
        0.677,
        0.535,
        0.637,
        0.094,
        182,
        28,
        label(side < 0 ? 'WAV   /   EDITIONS' : 'MY   /   OBJEKT', black, bone),
      )
    })
}
export function galleryFloor(b: Batch, x: number, z: number, data: SceneData) {
  b.at({ z: -z }, () => {
    b.box(0, 1.28, 0.017, x * 2, 2.558, 0.033, pine, 'lime')
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++)
        b.box(side * (1.598 + i * 0.035), 1.27, 0.065, 0.027, 2.54, 0.066, walnut, 'timber')
    b.box(0, 1.32, 0.078, 3.122, 2.153, 0.12, black, 'timber')
    b.box(0, 1.32, 0.145, 3.061, 2.098, 0.034, gold, 'brass')
    b.box(0, 1.32, 0.17, 3.023, 2.066, 0.026, '#f0e5ce', 'lime')
    b.face(
      0,
      1.352,
      0.187,
      2.89,
      1.922,
      'edition',
      '#fff',
      b.mat.printPhoto(asset('media/hero-1024.webp'), 858, 570),
    )
    b.hit('group', 0, 1.32, 0.176, 3.11, 2.145, 0.044)
    b.print(-0.972, 0.321, 0.188, 0.712, 0.098, 214, 30, label('t r i p l e S', '#e2d6bf', black))
    b.print(0.972, 0.321, 0.188, 0.712, 0.098, 214, 30, label('L O V E  &  P O P', '#e2d6bf', black))
    pictureLight(b, 0, 2.451, 0.181, 2.78)
    b.mat.edition?.newRow()
    cabinets(b, data)
  })
  rug(b, 0, -0.33, 2.843, 4.11, '#713e34')
  for (let i = 0; i < 2; i++)
    for (const k of [-1, 1]) b.box(k * (1.207 - i * 0.03), 0.02, -0.33, 0.008, 0.003, 3.76, bone, 'linen')
  sculpture(b)
  b.at({ x: -0.925, z: 0.452, ry: 0.24 }, () => {
    b.contact(0, 0, 0.674, 0.634, 0.025)
    b.box(0, 0.059, 0, 0.348, 0.059, 0.322, black, 'timber')
    b.box(0, 0.573, 0, 0.032, 1.006, 0.039, bronze, 'brass')
    b.at({ y: 1.107, rx: -0.41 }, () => {
      b.box(0, 0, 0, 0.498, 0.359, 0.031, bronze, 'brass')
      b.print(0, 0, 0.017, 0.476, 0.337, 156, 110, (c, w, h) => {
        c.fillStyle = pine
        c.fillRect(0, 0, w, h)
        c.fillStyle = bone
        c.textAlign = 'center'
        c.font = '24px Georgia,serif'
        c.fillText('MUSEUM', w / 2, 32)
        c.font = 'bold 13px sans-serif'
        c.fillText('10 GALLERIES', w / 2, 58)
        for (let j = 0; j < 10; j++) c.fillRect(16 + j * 12.5, 77, 8, 17)
      })
    })
    b.hit('museum', 0, 0.665, 0, 0.512, 1.28, 0.33, true)
  })
  b.at({ x: -x, z: -2.119, ry: half }, () => {
    windowBay(b, 1.36)
    sideboard(b, 0, 0.322, 1.38, 0.651)
    books(b, 0.366, 0.653, 0.322, 3)
    phoneDock(b, -0.08, 0.651, 0.38, true)
    lamp(b, -0.517, 0.651, 0.312)
  })
  b.at({ x, z: -2.1, ry: -half }, () => {
    b.box(0, 1.48, 0.055, 1.582, 0.951, 0.095, ink)
    b.print(0, 1.48, 0.11, 1.524, 0.89, 301, 172, (c, w, h) => {
      c.fillStyle = '#121915'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#edd4a2'
      c.font = 'italic 33px Georgia'
      c.fillText('Live Pulse', 20, 47)
      c.fillStyle = '#7b8275'
      c.fillRect(20, 69, w - 40, 1)
      c.font = 'bold 18px sans-serif'
      c.fillStyle = '#f1e4d1'
      c.fillText('01     MV     /     YouTube', 22, 106)
      c.fillText('02     Objekt     /     Base', 22, 141)
    })
    b.hit('pulse', 0, 1.48, 0.115, 1.58, 0.95, 0.074)
    plant(b, 0.514, 0, 0.314, 1.07)
    b.hit('', 0.514, 0.5, 0.314, 0.415, 1, 0.435, true)
  })
  b.at({ z, ry: Math.PI }, () => {
    door(b, 'lobby', 'LOBBY', '#ca9a66', true, 'HAUS')
    for (const i of [-1, 1])
      b.at({ x: 1.862 * i }, () => {
        b.box(0, 1.499, 0.051, 1.875, 1.506, 0.094, walnut, 'timber')
        b.box(0, 1.499, 0.104, 1.806, 1.446, 0.021, pine, 'linen')
        pictureLight(b, 0, 2.29, 0.14, 1.61)
        b.hit(i < 0 ? 'tours' : 'capture', 0, i < 0 ? 1.5 : 1.625, 0.135, 1.893, i < 0 ? 1.52 : 1.27, 0.057)
        b.print(
          0,
          2.015,
          0.125,
          1.54,
          0.143,
          262,
          27,
          label(i < 0 ? 'THE   LIVE   ARCHIVE' : 'WAV   PHOTO   ZONE', pine, bone),
        )
        if (i < 0) {
          for (const [j, text] of ['TOUR', 'ANDLESS', 'SEOUL'].entries()) {
            b.box(
              (j - 1) * 0.548,
              1.423,
              0.132,
              0.514,
              0.806,
              0.02,
              [black, '#863d30', '#e4d1a9'][j],
              'linen',
            )
            b.print((j - 1) * 0.548, 1.423, 0.146, 0.491, 0.784, 92, 144, (c, w, h) => {
              c.fillStyle = [black, '#863d30', '#e4d1a9'][j]
              c.fillRect(0, 0, w, h)
              c.fillStyle = j === 2 ? pine : bone
              c.font = 'bold 16px Georgia'
              c.textAlign = 'center'
              c.fillText(text, w / 2, 25, w - 9)
              c.strokeStyle = c.fillStyle
              for (let n = 0; n < 9; n++) {
                c.beginPath()
                c.ellipse(w / 2, 79, 32 - n * 2, 19, 0.16 * n + j, 0, Math.PI * 2)
                c.stroke()
              }
              c.font = '10px Georgia'
              c.fillText('THE 24TH', w / 2, 133)
            })
          }
        } else {
          b.face(
            0,
            1.433,
            0.131,
            1.233,
            0.82,
            'edition',
            '#fff',
            b.mat.printPhoto(asset('media/hero-640.webp'), 168, 111),
          )
          b.hit('tickets', 0, 0.902, 0.163, 1.43, 0.153, 0.045)
          b.print(0, 0.903, 0.165, 1.39, 0.147, 184, 23, label('TICKETS     /     MY WAV', bone, black))
        }
        b.contact(0, 0.615, 2.206, 1.076)
        b.hit(i < 0 ? 'tours' : 'tickets', 0, 0.249, 0.615, 1.77, 0.51, 0.49, true)
        for (const j of [-1, 1]) b.box(0.683 * j, 0.18, 0.615, 0.117, 0.368, 0.4, walnut, 'timber')
        b.box(0, 0.379, 0.615, 1.74, 0.051, 0.491, walnut, 'timber')
        b.box(0, 0.452, 0.615, 1.712, 0.103, 0.465, '#ab8361', 'linen', 0.037)
        books(b, i * 0.576, 0.505, 0.626, 3)
      })
  })
}
