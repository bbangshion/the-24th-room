import {annexRoom} from './suites17'
import {isAnnex} from './annex17'
import { readingCorner } from './libraryFit'
import { glass } from './tvFrame'
import { items } from './furnishing'
import { fitOut } from './apartment78'
import { entry, kitchen, balcony, daybed, refinements } from './residence'
import { phoneDock } from './creator'
import { foyer, listeningWall, sofaThrow } from './joinery'
import { runner } from './weave'
import { walls } from './walls'
import { furnishSuite } from './suiteSpace'
import { asset } from '../../data/DataSyncService'
import { recordCover } from './collection'
import { members } from '../../data/catalog'
import { museumSpace } from './museumSpace'
import { wingSpots } from './museum'
import { plan, sizes } from './plan'
import type { SceneData } from './scene'
import { Batch, type Surfaces, random } from './surfaces'
import {
  half,
  oak,
  walnut,
  ink,
  bronze,
  cream,
  door,
  shell,
  outlet,
  windowBay,
  sideboard,
  plant,
  books,
  pendant,
  lamp,
  rug,
  label,
  vista,
} from './fittings'
import { coffeeTable } from './roomLayout167'
import { furnishStudio } from './studioRoom'

export function decorate(data: SceneData, finishes: Surfaces) {
  const { room, theme, day } = data,
    hall = room === 'hall' && !theme
  finishes.beginRoom(day, room === 'mine', data.light, data.rain, room === 'gallery')
  const b = new Batch(finishes)
  const dims = sizes[theme ? 'suite' : room],
    x = dims.width / 2,
    z = dims.depth / 2
  finishes.lighting.geometry.value.set(x,z,room==='lounge'?1:0,room==='mine'?1:0)
  const spots = (data.wing ? wingSpots(data.wing) : plan(room, theme)).map((s) => {
    if (room !== 'mine') return s
    const k = s.id === 'rest' ? 'bed' : s.id
    const p = items.find((id) => id === k)
    return p ? { ...s, ...data.decor.layout[p] } : s
  })
  try {
    const fixtures =
      room === 'gallery'
        ? [
            [0, 1.6, -3.25, 1.6],
            [-2.3, 1.2, -3.5, 1.25],
            [2.3, 1.2, -3.5, 1.25],
            [0, 0.68, -0.68, 1.35],
            [-2.96, 1.65, 0.52, 1.3],
            [2.96, 1.65, 0.52, 1.3],
            [1.82, 1.56, 3.35, 1.45],
            [-1.7, 1.56, 3.35, 1.34],
          ]
        : hall
          ? Array.from({ length: 7 }, (_, i) => [0, 2.29, 8.4 - i * 2.8, 0.78])
          : room === 'lobby'
            ? [
                [-0.32, 1.3, -2.38, 1.68],
                [1.87, 1.92, -0.63, 1.24],
              ]
            : room === 'lounge'
              ? [
                  [1.94, 1.45, -2.24, 1.83],
                  [0, 0.39, -2.4, 0.49],
                ]
              : [
                  [-0.92, 1.08, -1.96, 1.54],
                  [-1.75, 1.3, -0.51, 1.13],
                ]
    const lightPools =
      room === 'kitchen'
        ? [
            [0.81, 1.35, -1.83, 1.56],
            [0.61, 1.44, 0.42, 1.04],
          ]
        : room === 'balcony'
          ? [
              [-2, 1.6, 0.4, 0.96],
              [2, 1.6, 0.4, 0.96],
            ]
          : room === 'entry'
            ? [
                [-0.85, 2, -1.6, 1.4],
                [-1.42, 1, -0.54, 0.9],
              ]
            : fixtures
    if(room!=='roof')shell(
      b,
      x,
      z,
      hall,
      lightPools,
      room === 'entry' || room === 'lobby',
      room === 'mine' ? data.decor : undefined,
    )
    if(!hall && room!=='balcony' && room!=='roof'){
      // Recessed ceiling fittings and twin wall washers, batched with existing materials.
      for (const side of [-1,1]){
        const xx=side*x*0.42, zz=-z+0.32
        b.lathe(xx,2.571,zz,0.069,0.015,'#665645','brass')
        b.lathe(xx,2.56,zz,0.059,0.012,'#29241f','matte')
        b.lathe(xx,2.551,zz,0.039,0.007,'#ffebc2','bulb')
        b.at({x:xx,y:2.547,z:zz,rx:half},()=>b.face(0,0,0,.41,.41,'halo','#ffd6a8'))
      }
    }
    if (isAnnex(room)) annexRoom(b,room,data,x,z)
    else if (hall) {
      for (let i = 0; i < 7; i++) {
        const pos = 8.4 - i * 2.8
        b.lathe(0, 2.525, pos, 0.16, 0.09, bronze, 'brass')
        b.lathe(0, 2.465, pos, 0.143, 0.064, '#ffe2b5', 'bulb')
        for (const s of [-1, 1]) {
          b.box(s * (x - 0.08), 2.445, pos, 0.16, 0.23, 0.125, walnut, 'timber')
          b.at({ x: s * (x - 0.007), ry: -s * half, z: pos }, () =>
            b.face(0, 2.08, 0, 1.32, 1.56, 'halo', '#ffab60'),
          )
        }
        b.box(0, 2.51, pos, 2 * x, 0.11, 0.12, walnut, 'timber')
      }
      rug(b, 0, 0, 1.2, 17.84, '#864d3f')
      spots.forEach((s, i) =>
        b.at({ x: i < 12 ? -x : x, z: s.z, ry: i < 12 ? half : -half }, () => {
          door(b, s.id, s.id + '  ' + members[i].ko, members[i].color, !s.title.includes('준비 중'))
          b.box(0.596, 1.58, 0.021, 0.042, 0.42, 0.034, members[i].color, 'matte')
        }),
      )
      b.at({ z: -z }, () => windowBay(b, 1.28))
      b.at({ z, ry: Math.PI }, () => {
        b.print(0, 1.52, 0.04, 0.83, 0.46, 180, 96, label('24   /   HAUS'))
      })
      plant(b, 0.66, 0, -z + 0.34, 1.08)
      b.hit('', 0.66, 0.48, -z + 0.35, 0.35, 0.92, 0.35, true)
    } else if (theme) {
      furnishSuite(b, theme, x, z, data.exhibits.portraits[theme.memberId])
    } else if (room === 'gallery') {
      if (data.wing) museumSpace(b, data.wing, x, z, data)
      else walls(b, x, z, data)
    } else if (room === 'lobby') {
      b.at({ z, ry: Math.PI }, () => door(b, 'gallery', 'GALLERY', '#c69972', true, 'S01 – S24'))
      b.at({ x: -x, z: 0.18, ry: half }, () => windowBay(b, 1.79))
      b.at({ z: -z }, () => {
        for (const [i, id] of ['lounge', 'mine'].entries()) {
          b.at({ x: spots.find((spot) => spot.id === id)!.x }, () =>
            door(b, id, i ? 'MY ROOM' : 'LOUNGE', i ? '#935239' : '#234537', true, i ? '02' : '01'),
          )
        }
        foyer(b)
        b.box(-0.004, 1.27, 0.009, 1.16, 2.53, 0.016, '#5f4937', 'timber')
        for (let i = 0; i < 29; i++)
          b.box(-0.563 + i * 0.04, 1.27, 0.025, 0.033, 2.53, 0.05, '#74513a', 'timber')
        b.face(-0.02, 1.55, 0.059, 1.08, 1.47, 'shade', '#2e1b0d')
        b.at({ x: -0.02, y: 1.69, rz: -0.006 }, () => {
          b.box(0, 0, 0.086, 0.82, 0.968, 0.066, ink, 'timber')
          b.box(0, 0, 0.121, 0.776, 0.927, 0.012, '#e7ddcc')
          b.box(0, 0.024, 0.128, 0.74, 0.822, 0.01, '#0b0a09')
          b.face(
            0,
            0.024,
            0.134,
            0.42,
            0.674,
            'photo',
            '#fff7ed',
            b.mat.photo(asset('media/haus/mark.webp'), 228, 367),
          )
          b.print(
            0,
            -0.415,
            0.131,
            0.686,
            0.069,
            344,
            36,
            label('상상을 전부 구현해버리기', '#e7ddcc', '#413327'),
          )
        })
        b.hit('news', -0.02, 1.69, 0.12, 0.86, 1, 0.055)
        sideboard(b, -0.024, 0.3, 1.14, 0.74, 'news')
        lamp(b, -0.379, 0.74, 0.322)
        books(b, 0.122, 0.74, 0.327, 3)
        plant(b, 0.416, 0.74, 0.251, 0.485)
        b.face(-0.36, 1.195, 0.136, 1.06, 1.24, 'halo', '#ffb268')
        outlet(b, 1.84, 0.36)
      })
      b.at({ x, z: 0.38, ry: -half }, () => door(b, 'hall', 'HALL', '#795536', true, 'S01   –   S24'))
      plant(b, -1.81, 0, -1.15, 1.44)
      b.hit('', -1.81, 0.48, -1.15, 0.4, 0.96, 0.4, true)
      rug(b, -0.03, 0.03, 1.82, 2.62, '#914f3e')
      b.mat.carpet(runner)
      b.at({ x: -0.03, y: 0.024, z: 0.03, rx: -half }, () => b.face(0, 0, 0, 1.765, 2.565, 'runner'))
      pendant(b, 0.59, -0.78, 2.225, 1.08)
      b.at({ x: 1.9, z: 1.62, ry: -half }, () => {
        sideboard(b, 0, 0, 1, 0.44)
        books(b, 0.21, 0.44, 0.02, 2)
        for (const [i, k] of ['access', 'dream-drip', 'lit-pop'].entries()) {
          const cx = (i - 1) * 0.336
          b.box(cx, 1.363, -0.23, 0.32, 0.32, 0.038, walnut, 'timber')
          b.face(cx, 1.363, -0.207, 0.293, 0.293, 'photo', '#ffffff', b.mat.photo(recordCover(k), 142, 142))
          b.hit('album-' + k, cx, 1.363, -0.207, 0.316, 0.316, 0.054)
        }
        b.print(0, 1.68, -0.22, 0.88, 0.101, 286, 35, label('HAUS    /    RECORDS'))
      })
    } else if (room === 'entry') entry(b, x, z, data)
    else if (room === 'kitchen') kitchen(b, x, z, data)
    else if (room === 'balcony') balcony(b, x, z)
    else if (room === 'lounge') living(b, x, z)
    else {
      furnishStudio(b, data, x, z)
      daybed(b,data.decor,data.bear!==false&&data.podong!=='follow'&&data.podong!=='stay',data.podong==='sleep')
    }
    if(!isAnnex(room)){
    readingCorner(b,data,x,z)
    fitOut(b, theme ? 'suite' : room, x, z, day)
    if (!theme) refinements(b, room, x, z)
    }
    if (room === 'lounge' || room === 'mine' || (room === 'gallery' && !data.wing)) {
      const X = room === 'gallery' ? -2.05 : room === 'mine' ? 1.45 : 1.22,
        Z = -z + 0.3,
        Y = room === 'gallery' ? 0.85 : room === 'mine' ? 0.69 : 0.456
      b.hit('stick', X, Y + 0.252, Z, 0.21, 0.398, 0.22)
      b.lathe(X, Y + 0.024, Z, 0.083, 0.048, walnut, 'timber', 0.84)
      b.lathe(X, Y + 0.057, Z, 0.042, 0.024, bronze, 'brass')
      b.stand.position.set(X,Y+.062,Z)
    }
    if (!theme && (room === 'mine' || room === 'lounge')) {
      const entry = spots.find((s) => s.id === 'lobby')!
      b.at({ x: entry.x, z, ry: Math.PI }, () => door(b, 'lobby', 'LOBBY', '#9f7651', true, 'HAUS'))
    }
    b.finish()
    return { b, dims, spots, hall }
  } catch (e) {
    b.dispose()
    throw e
  }
}
function living(b: Batch, x: number, z: number) {
  b.at({ x: -x, z: -0.38, ry: half }, () => windowBay(b, 2.58))
  b.at({ z: -z }, () => {
    listeningWall(b)
    b.box(0.22, 1.254, 0.016, 3.33, 2.48, 0.03, '#916c4f', 'timber')
    for (let i = 0; i < 21; i++) b.box(0.992 + i * 0.042, 1.277, 0.04, 0.032, 2.51, 0.044, walnut, 'timber')
    b.box(-0.18, 1.298, 0.039, 2.293, 2.366, 0.036, '#9a9c8e', 'lime')
    b.face(0, 1.144, 0.069, 3.33, 2.4, 'tvLight')
    // Diffuse spill on the wood and the floor shares the existing, batched TV material.
    b.at({y:.461,z:.311,rx:-half},()=>b.face(0,0,0,1.95,.35,'tvLight','#b1a6a3'))
    b.at({y:.008,z:.92,rx:-half},()=>b.face(0,0,0,2.17,1.36,'tvLight','#86776b'))
    b.face(0.04, 1.125, 0.074, 2.76, 1.78, 'shade', '#372413')
    b.box(0, 1.15, 0.109, 1.82, 1.042, 0.06, '#211f1c', 'matte', 0.012)
    b.hit('tv', 0, 1.15, 0.12, 1.86, 1.09, 0.13)
    b.inGroup(b.display, () =>
      b.print(0, glass.y, glass.inset, glass.width, glass.height, 632, 356, (c, w, h) => {
        vista(c, w, h, false)
        c.fillStyle = '#151d20cf'
        c.fillRect(0, 0, w, h)
        const glint=c.createLinearGradient(0,0,w*.6,h*.15)
        glint.addColorStop(0,'#c2d7f325')
        glint.addColorStop(.24,'#c7d6e412')
        glint.addColorStop(.25,'#aac4d004')
        glint.addColorStop(.28,'#aac4d006')
        glint.addColorStop(.29,'#b2dafe0f')
        glint.addColorStop(1,'#abbfff00')
        c.fillStyle=glint
        c.fillRect(0,0,w,h)
        c.textAlign = 'center'
        c.fillStyle = '#f4dfbb'
        c.font = 'italic 64px Georgia,serif'
        c.fillText('Haus TV', w / 2, h * 0.52)
        c.font = '16px sans-serif'
        c.fillText('T H E    2 4 T H     /     O N   A I R', w / 2, h * 0.65)
      }),
    )
    b.box(0.843, 0.649, 0.142, 0.008, 0.008, 0.002, '#eb6b38', 'bulb')
    sideboard(b, 0, 0.27, 2.9, 0.456, 'tv')
    b.box(-0.06, 0.49, 0.33, 0.85, 0.067, 0.105, ink, 'linen', 0.015)
    books(b, -1.28, 0.456, 0.32, 2)
    b.lathe(-1.28, 0.572, 0.33, 0.036, 0.098, cream, 'matte', 1.18)
    outlet(b, -1.59, 0.27)
    b.line(
      [
        [-1.59, 0.264, 0.057],
        [-1.54, 0.043, 0.074],
        [-1.38, 0.018, 0.18],
        [-1.44, 0.016, 0.26],
        [-0.73, 0.2, 0.16],
      ],
      0.007,
      '#342723',
    )
    lamp(b, 1.927, 0, 0.368, true)
    b.hit('', 1.927, 0.75, 0.368, 0.36, 1.5, 0.36, true)
    b.face(1.945, 1.5, 0.085, 1.57, 2.1, 'halo', '#ffb76c')
    plant(b, -1.969, 0, 0.524, 1.31)
    b.hit('', -1.97, 0.42, 0.524, 0.38, 0.85, 0.38, true)
  })
  rug(b, -0.08, -0.27, 3.01, 2.12, '#c2b89f')
  // Height at the top of a loaded seat is 45 cm. Unequal cushion pitches break up the silhouette.
  b.at({ z: 1.082 }, () => {
    b.hit('', 0, 0.44, 0, 2.53, 0.88, 1.04, true)
    b.contact(0, 0, 3.73, 1.74)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) b.lathe(i * 1.1, 0.075, j * 0.372, 0.033, 0.15, walnut, 'timber')
    b.contact(0, 0.1, 2.97, 1.26, 0.024)
    b.box(0, 0.212, 0, 2.52, 0.204, 0.994, '#505746', 'linen', 0.065)
    b.box(0, 0.55, 0.377, 2.46, 0.65, 0.256, '#5e6552', 'linen', 0.088)
    for (const i of [-1, 1]) {
      b.box(i * 1.164, 0.428, -0.041, 0.204, 0.48, 0.94, '#686d56', 'linen', 0.074)
      b.box(i * 0.532, 0.37, -0.115, 1.062, 0.16, 0.827, '#87896e', 'linen', 0.06)
      b.at({ x: i * 0.531, y: 0.64, z: 0.193, rx: -0.158 + i * 0.032, rz: 0.018 * i }, () => {
        b.box(0, 0, 0, 1.059, 0.551, 0.266, i === 1 ? '#777b63' : '#73795b', 'linen', 0.11)
      })
      b.at(
        { x: i * (i === 1 ? 0.898 : 0.745), y: 0.65, z: -0.105, rx: -0.379, rz: i * -0.253, ry: i * -0.37 },
        () => {
          b.box(0, 0, 0, 0.411, 0.412, 0.178, i === 1 ? '#ad6741' : '#cfbc98', 'linen', 0.081)
          b.oval(0, 0.032, -0.094, 0.036, 0.036, 0.01, i === 1 ? '#804c2c' : '#ab956d', 'linen')
        },
      )
    }
    for (const x of [-.893,.894]) {
      for (const offset of [-.12,.078])
        b.line([[x-.035,.444,offset-.11],[x+.011,.451,offset-.04],[x+.015,.45,offset+.036],[x-.016,.444,offset+.104]],.006,'#b59c83','linen')
    }
    sofaThrow(b)
    b.box(-1.129, 0.681, 0.073, 0.365, 0.028, 0.453, '#ded2ba', 'linen', 0.013)
    b.box(-1.292, 0.492, 0.073, 0.033, 0.386, 0.453, '#ded2ba', 'linen', 0.014)
    for (const v of [-0.112, -0.072, 0.21]) b.box(-1.129, 0.696, v, 0.363, 0.003, 0.014, walnut, 'linen')
  })
  const t = coffeeTable
  b.at(t.frame, () => {
    b.contact(0, 0, 1.84, 1.07, 0.024)
    b.hit('', 0, 0.196, 0, 1.159, 0.39, 0.57, true)
    b.box(0, 0.372, 0, 1.16, 0.046, 0.572, oak, 'timber', 0.021)
    for (const i of [-1, 1]) b.box(i * 0.437, 0.192, 0.01, 0.067, 0.365, 0.412, walnut, 'timber', 0.02)
    books(b, t.books.x, t.surface, t.books.z, 2)
    phoneDock(b, t.dock.x, t.surface, t.dock.z)
    b.at(t.cup, () => {
      b.contact(0, 0, 0.215, 0.221, 0.399)
      b.lathe(0, 0.404, 0, 0.071, 0.011, '#714a35', 'timber')
      b.lathe(0, 0.453, 0, 0.042, 0.089, cream, 'matte', 1.09)
      b.lathe(0, 0.499, 0, 0.041, 0.003, '#40281e')
      b.line(
        [
          [0.041, 0.474, 0],
          [0.067, 0.474, 0],
          [0.067, 0.438, 0],
          [0.041, 0.438, 0],
        ],
        0.006,
        cream,
      )
    })
    b.at(t.remote, () => {
      b.contact(0, 0, 0.115, 0.247, 0.399)
      b.box(0, 0.414, 0, 0.059, 0.029, 0.18, ink, 'matte', 0.009)
      // Keep a comfortable touch target above the table's own collision box.
      b.hit('tv',0,0.435,0,0.149,0.067,0.243)
      b.lathe(-0.015,0.430,-0.066,0.006,0.004,'#ac453c','matte')
      b.lathe(0,0.430,-0.021,0.019,0.004,'#77736a','matte')
      b.lathe(0,0.433,-0.021,0.011,0.003,'#282827','matte')
      for (const x of [-0.014,0.014]) b.box(x,0.43,0.029,0.012,0.005,0.04,'#625e58','matte',0.002)
      for (let i = 0; i < 3; i++) b.box(-0.014+i*.014,0.43,0.066,0.009,0.004,0.007,'#aaa292')
    })
    b.at(t.bowl, () => {
      b.contact(0, 0, 0.32, 0.32, 0.399)
      b.lathe(0, 0.464, 0, 0.082, 0.139, '#ae6640', 'matte', 1.6, 28)
      b.lathe(0, 0.529, 0, 0.133, 0.013, cream)
      const rng = random(511)
      for (let i = 0; i < 43; i++) {
        const a = i * 2.4,
          r = Math.sqrt(rng()) * 0.103
        b.oval(
          Math.sin(a) * r,
          0.536 + 0.032 * (1 - r / 0.105) + rng() * 0.018,
          Math.cos(a) * r,
          0.046,
          0.038,
          0.042,
          i % 3 ? cream : '#eeb763',
        )
      }
    })
  })
  b.at({ x: x - 0.205, z: -0.12, ry: -half }, () => {
    sideboard(b, 0, 0, 1.7, 0.76)
    books(b, -0.62, 0.76, 0.03, 7, true)
    plant(b, 0.44, 0.76, 0, 0.83)
    b.box(-0.125, 1.568, -0.076, 0.885, 0.715, 0.048, walnut, 'timber')
    b.box(-0.125, 1.568, -0.046, 0.85, 0.686, 0.014, cream)
    b.face(
      -0.125,
      1.568,
      -0.036,
      0.793,
      0.529,
      'photo',
      '#fffaf1',
      b.mat.photo(asset('media/entrance-group-640.jpg'), 516, 344),
    )
    b.hit('portraits', -0.125, 1.568, -0.038, 0.9, 0.72, 0.09)
  })
}
