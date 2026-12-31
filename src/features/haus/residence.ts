import { type Design, placed, fabrics } from './furnishing'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { PlaneGeometry } from 'three'
import { deck, H } from './skyline'
import { printUrl } from './collection'
import {
  walnut,
  ink,
  oak,
  cream,
  bronze,
  half,
  books,
  plant,
  lamp,
  pendant,
  sideboard,
  label,
  door,
  outlet,
  windowBay,
} from './fittings'
import type { Batch } from './surfaces'
import type { SceneData } from './scene'

const stone = '#ded6c5',
  metal = '#aaa59b',
  chalk = '#eee7d7',
  forest = '#364e45',
  black = '#1c1e1c'
function mug(b: Batch, x: number, y: number, z: number, fill = false) {
  b.contact(x, z, 0.16, 0.16, y + 0.002)
  b.lathe(x, y + 0.041, z, 0.039, 0.082, chalk, 'matte', 1.07, 24)
  b.lathe(x, y + 0.082, z, 0.037, 0.002, fill ? '#793e20' : '#aba292')
  if (fill) b.lathe(x, y + 0.083, z, 0.033, 0.002, '#492519')
  b.line(
    [
      [x + 0.038, y + 0.068, z],
      [x + 0.063, y + 0.071, z],
      [x + 0.067, y + 0.031, z],
      [x + 0.038, y + 0.02, z],
    ],
    0.005,
    cream,
  )
}
function seat(b: Batch, x: number, z: number, yaw: number, wide = false) {
  b.at({ x, z, ry: yaw }, () => {
    const w = wide ? 0.62 : 0.448
    b.contact(0, 0, w * 1.55, 0.81)
    b.hit(wide ? 'rest' : '', 0, 0.42, 0, w, 0.84, 0.472, true)
    for (const s of [-1, 1]) {
      for (const a of [-1, 1])
        b.at({ x: s * w * 0.39, y: 0.22, z: a * 0.178, rz: s * 0.081, rx: -a * 0.074 }, () =>
          b.lathe(0, 0, 0, 0.017, 0.45, walnut, 'timber', 1.22, 10),
        )
      b.box(s * w * 0.39, 0.62, 0.19, 0.04, 0.435, 0.045, walnut, 'timber')
      if (wide) b.box(s * w * 0.47, 0.605, 0, 0.054, 0.047, 0.49, oak, 'timber', 0.012)
    }
    b.box(0, 0.4, 0, w, 0.044, 0.466, oak, 'timber', 0.02)
    b.box(0, 0.439, 0, w - 0.04, 0.066, 0.444, wide ? '#978165' : forest, 'linen', 0.026)
    b.at({ y: 0.72, z: 0.19, rx: 0.128 }, () => {
      b.box(0, 0.035, 0.032, w, 0.204, 0.048, oak, 'timber', 0.019)
      if (wide) b.box(0, -0.069, -0.043, w - 0.077, 0.415, 0.135, '#788475', 'linen', 0.061)
      else for (let i = -6; i <= 6; i++) b.box(i * 0.03, 0.036, 0.005, 0.006, 0.167, 0.01, walnut, 'timber')
    })
  })
}
function brewer(b: Batch, coffee: string, blend=0) {
  b.at({ x: 0.83, y: 0.91, z: 0.329 }, () => {
    b.hit('brew', 0, 0.22, 0.035, 0.51, 0.49, 0.42)
    b.contact(0, 0, 0.59, 0.54, 0.002)
    b.box(0, 0.19, -0.07, 0.314, 0.38, 0.19, forest, 'matte', 0.026)
    b.box(0, 0.318, 0.062, 0.315, 0.137, 0.195, forest, 'matte', 0.023)
    b.box(0, 0.321, 0.161, 0.286, 0.084, 0.01, metal, 'brass', 0.005)
    for (const x of [-0.097, 0, 0.097])
      b.at({ x, y: 0.32, z: 0.176, rx: half }, () => {
        b.lathe(0, 0, 0, 0.027, 0.025, x === 0 ? bronze : ink, 'brass')
        b.lathe(0, 0.014, 0, 0.02, 0.004, x === 0 ? cream : black)
        b.box(0, 0.017, -0.009, 0.003, 0.002, 0.009, x === 0 ? ink : stone)
      })
    b.box(0, 0.023, 0, 0.31, 0.046, 0.37, ink, 'matte', 0.011)
    for (let i = -8; i <= 8; i++) b.box(0.016 * i, 0.048, 0.094, 0.009, 0.004, 0.143, metal, 'brass')
    b.lathe(0, 0.236, 0.089, 0.056, 0.05, metal, 'brass', 1.18)
    b.box(0.102, 0.226, 0.12, 0.161, 0.029, 0.035, walnut, 'timber', 0.012)
    b.lathe(0, 0.201, 0.089, 0.012, 0.026, ink)
    b.line(
      [
        [-0.112, 0.254, 0.093],
        [-0.119, 0.16, 0.093],
        [-0.168, 0.108, 0.135],
      ],
      0.008,
      metal,
      'brass',
    )
    mug(b, 0, 0.051, 0.09, coffee === 'ready')
    if (coffee==='ready'&&blend){
      b.lathe(0,.136,.09,.034,.002,blend===1?'#d89d66':'#894425')
      for(const d of [-1,1])b.oval(.007*d,.138,.087,.019,.002,.022,'#f7e6c5')
      b.oval(0,.138,.095,.017,.002,.022,'#f7e6c5')
    }
    if (coffee === 'running') b.lathe(0, 0.159, 0.09, 0.003, 0.062, '#66341c')
    b.oval(0.141, 0.371, 0.145, 0.011, 0.011, 0.011, coffee === 'running' ? '#f09a47' : '#a6c692', 'bulb')
  })
}
export function kitchen(b: Batch, x: number, z: number, data: SceneData) {
  b.at({ z: -z }, () => {
    b.box(0, 1.32, 0.019, x * 2, 0.91, 0.037, '#9a9988', 'lime')
    for (let i = -8; i <= 8; i++)
      for (let j = 0; j < 4; j++)
        b.box(
          i * 0.244,
          1.014 + j * 0.18,
          0.041,
          0.241,
          0.176,
          0.017,
          ['#c8c7b4', '#cdcdb8', '#c6c5b1'][(i + 9 + j) % 3],
          'matte',
        )
    b.box(-1.5, 1.012, 0.336, 0.878, 2.024, 0.616, metal, 'matte', 0.039)
    b.hit('fridge', -1.5, 1.04, 0.47, 0.91, 2.08, 0.5, true)
    b.box(-1.5, 1.04, 0.66, 0.89, 1.946, 0.04, ink)
    for (const [y, h] of [
      [0.423, 0.68],
      [1.395, 1.227],
    ]) {
      b.box(-1.5, y, 0.664, 0.884, h, 0.109, '#c4c3b7', 'matte', 0.024)
      b.box(-1.16, y, 0.735, 0.025, h * 0.61, 0.028, metal, 'brass', 0.01)
    }
    data.magnets.forEach((id, i) => {
      b.at(
        {
          x: -1.759 + (i % 2) * 0.26,
          y: 1.64 - Math.floor(i / 2) * 0.35,
          z: 0.727,
          rz: [0.12, -0.088, -0.066, 0.053][i],
        },
        () => {
          b.box(0, 0, 0, 0.17, 0.244, 0.008, cream)
          b.face(0, 0.012, 0.006, 0.152, 0.198, 'photo', '#fffaf3', b.mat.photo(printUrl(id), 132, 172))
          b.oval(0.003, 0.115, 0.014, 0.032, 0.032, 0.024, [bronze, walnut, forest, '#964a3e'][i])
          b.hit('face-' + id, 0, 0, 0.02, 0.195, 0.256, 0.042)
        },
      )
    })
    b.hit('', 0.505, 0.44, 0.345, 3.067, 0.89, 0.69, true)
    b.box(0.505, 0.419, 0.329, 3.05, 0.836, 0.56, ink)
    b.box(0.505, 0.88, 0.355, 3.08, 0.06, 0.693, stone, 'lime', 0.008)
    b.box(0.505, 0.831, 0.629, 3.047, 0.025, 0.013, walnut, 'timber')
    for (let j = 0; j < 5; j++) {
      const cx = -0.714 + j * 0.609
      b.box(cx, 0.46, 0.609, 0.604, 0.734, 0.056, j % 2 ? '#896245' : '#916c50', 'timber')
      b.box(cx, 0.775, 0.658, 0.212, 0.012, 0.025, bronze, 'brass')
      if (j > 1) for (let k = 0; k < 2; k++) b.box(cx, 0.32 + k * 0.245, 0.638, 0.602, 0.005, 0.003, ink)
      b.box(cx, 2.057, 0.18, 0.604, 0.842, 0.344, chalk, 'matte', 0.007)
      b.box(cx, 1.687, 0.36, 0.16, 0.011, 0.027, bronze, 'brass')
      b.face(cx, 1.571, 0.063, 0.97, 0.827, 'halo', '#ffd496')
    }
    b.box(0.5, 1.628, 0.258, 3.03, 0.012, 0.033, '#ffe0a5', 'bulb')
    b.box(-0.388, 0.915, 0.36, 0.71, 0.012, 0.425, metal, 'brass')
    b.box(-0.388, 0.924, 0.36, 0.658, 0.01, 0.381, '#615f59', 'matte', 0.004)
    b.line(
      [
        [-0.402, 0.916, 0.121],
        [-0.402, 1.206, 0.121],
        [-0.402, 1.245, 0.271],
        [-0.402, 1.177, 0.337],
      ],
      0.019,
      metal,
      'brass',
    )
    b.lathe(-0.402, 0.972, 0.121, 0.032, 0.122, metal, 'brass')
    b.box(-0.357, 1.016, 0.118, 0.089, 0.018, 0.021, metal, 'brass')
    for (let i = 0; i < 3; i++) {
      const cx = 0.106 + i * 0.167
      b.lathe(cx, 0.996, 0.159, 0.066, 0.172, i === 0 ? forest : chalk)
      b.lathe(cx, 1.09, 0.159, 0.069, 0.023, walnut, 'timber')
    }
    brewer(b, data.coffee,data.blend)
    b.box(1.604, 0.916, 0.362, 0.663, 0.013, 0.52, black, 'matte', 0.006)
    for (const s of [-1, 1]) b.lathe(1.604 + s * 0.148, 0.924, 0.343, 0.112, 0.003, '#454743', 'matte', 1, 30)
    b.lathe(1.48, 1.015, 0.347, 0.102, 0.182, forest, 'matte', 1.02)
    b.lathe(1.48, 1.115, 0.347, 0.11, 0.028, forest, 'matte', 0.87)
    b.lathe(1.48, 1.139, 0.347, 0.032, 0.034, walnut, 'timber')
    for (const s of [-1, 1]) b.box(1.48 + s * 0.117, 1.07, 0.347, 0.06, 0.026, 0.037, ink)
    outlet(b, 0.365, 1.306)
  })
  b.at({ x: -x, z: 0.035, ry: half }, () => windowBay(b, 1.53))
  b.at({ z, ry: Math.PI, x: -0.66 }, () => door(b, 'lounge', 'LOUNGE', forest, true))
  b.at({ x: x - 0.17, z: 0.01, ry: -half }, () => {
    for (const h of [1.45, 1.92]) {
      b.box(0, h, 0, 1.72, 0.043, 0.29, oak, 'timber')
      b.face(0, h - 0.083, -0.146, 1.96, 0.36, 'shade', ink)
    }
    books(b, -0.6, 1.473, 0, 6, true)
    plant(b, 0.56, 1.944, 0, 0.435)
    for (let i = 0; i < 5; i++) mug(b, -0.593 + 0.195 * i, 1.944, 0.024)
  })
  const tx = 0.612,
    tz = 0.419
  pendant(b, tx, tz, 1.765, 0.94)
  b.hit('', tx, 0.385, tz, 1.132, 0.77, 1.132, true)
  b.contact(tx, tz, 1.64, 1.6)
  b.lathe(tx, 0.043, tz, 0.287, 0.06, walnut, 'timber', 0.79)
  b.lathe(tx, 0.389, tz, 0.088, 0.675, walnut, 'timber', 0.68)
  b.lathe(tx, 0.744, tz, 0.566, 0.052, oak, 'timber', 1, 48)
  b.lathe(tx, 0.714, tz, 0.556, 0.01, bronze, 'brass', 1, 48)
  b.lathe(tx, 0.773, tz, 0.379, 0.005, '#c7ba96', 'linen', 1, 40)
  b.lathe(tx + 0.13, 0.829, tz - 0.152, 0.11, 0.105, cream, 'matte', 1.42)
  for (let j = 0; j < 5; j++)
    b.oval(
      tx + 0.13 + Math.sin(j * 2.51) * 0.075,
      0.89 + (j % 2) * 0.022,
      tz - 0.15 + Math.cos(j * 2.51) * 0.075,
      0.106,
      0.096,
      0.106,
      j % 2 ? '#ae5536' : '#e5ad43',
    )
  b.at({x:tx-.159,y:.779,z:tz-.204,ry:-.21},()=>{
    b.contact(0,0,.328,.31,.002)
    b.lathe(0,.008,0,.106,.01,cream,'matte',1.16,28)
    b.lathe(0,.019,0,.094,.011,'#d9ccb0','matte',1.05,28)
    for(const sign of [-1,1]){
      b.oval(sign*.034,.034,.005,.062,.024,.061,'#ab642f')
      b.oval(sign*.034,.04,.005,.058,.019,.059,'#dc9951')
    }
    b.at({x:-.089,z:.068,y:.022,ry:-.51},()=>{
      b.box(0,0,.033,.012,.004,.117,bronze,'brass')
      b.oval(0,.002,-.039,.029,.007,.043,bronze,'brass')
    })
  })
  mug(b, tx - 0.258, 0.778, tz + 0.053, true)
  books(b, tx + 0.06, 0.778, tz + 0.164, 1)
  seat(b, tx + 0.048, tz + 0.858, 0.098)
  seat(b, tx + 0.869, tz - 0.089, 1.676)
}
export function balcony(b: Batch, x: number, z: number) {
  // The guard, outdoor furniture and skyline are separate planes for near-field parallax.
  b.at({ z: -z }, () => {
    b.face(0, 1.295, 0.024, 2 * x, 2.58, 'seoul')
    if (b.mat.rain) b.face(0, 1.295, 0.03, 2 * x, 2.58, 'droplets')
    for (const i of [0, 1])
      b.face(
        0,
        1.295 + (0.5 - deck[i] / H) * 2.58,
        0.027 + i * 0.001,
        2 * x,
        (28 / H) * 2.58,
        i ? 'lane1' : 'lane0',
      )
    b.hit('seoul', 0, 1.32, 0.035, 2 * x, 2.48, 0.067)
    b.hit('', 0, 0.6, 0.275, 2 * x, 1.2, 0.47, true)
    for (let j = 0; j < 4; j++) {
      const cx = (j - 1.5) * 1.12
      b.face(cx, 0.593, 0.451, 1.111, 1.044, 'glass', '#a3bfcc')
      for (const a of [-0.46, 0.46]) {
        b.box(cx + a, 0.111, 0.45, 0.067, 0.217, 0.074, metal, 'brass')
        b.oval(cx + a, 0.18, 0.495, 0.019, 0.019, 0.013, ink)
      }
    }
    b.box(0, 1.114, 0.451, x * 2, 0.033, 0.045, '#504d45', 'brass')
    b.box(0, 0.088, 0.452, x * 2, 0.041, 0.048, metal, 'brass')
  })
  for (let i = 0; i < 24; i++)
    b.box(0, 0.016, -1.351 + i * 0.117, x * 2, 0.024, 0.113, i % 3 ? '#957960' : '#957258', 'timber')
  for (const s of [-1, 1]) {
    b.box(s * (x - 0.052), 1.285, -z + 0.24, 0.103, 2.57, 0.48, stone, 'lime')
    b.at({ x: (x - 0.01) * s, z: 0.38, ry: -half * s }, () => {
      b.box(0, 1.71, 0.05, 0.174, 0.375, 0.075, black)
      b.box(0, 1.71, 0.109, 0.145, 0.288, 0.062, '#ffe0ab', 'bulb')
      b.face(0, 1.71, 0.02, 1.41, 1.87, 'halo', '#ffc879')
    })
    const px = s * 1.81
    b.box(px, 0.234, -0.014, 0.552, 0.416, 1.52, walnut, 'timber', 0.012)
    b.hit('', px, 0.365, 0, 0.58, 0.73, 1.58, true)
    for (let i = 0; i < 3; i++) plant(b, px, 0.442, -0.502 + i * 0.502, 0.92 + ((i + s + 2) % 3) * 0.226)
  }
  seat(b, -0.96, 0.14, -0.34, true)
  b.hit('', -0.326, 0.254, 0.037, 0.368, 0.508, 0.368, true)
  b.lathe(-0.326, 0.253, 0.037, 0.115, 0.502, walnut, 'timber', 1.16)
  b.lathe(-0.326, 0.511, 0.037, 0.184, 0.024, oak, 'timber', 1, 28)
  mug(b, -0.35, 0.524, 0.012, true)
  b.at({ x: 0.28, z, ry: Math.PI }, () => door(b, 'lounge', 'LOUNGE', forest, true))
}
export function liftDoors(b: Batch, floor = 1) {
  b.hit('lift', 0, 1.18, 0.08, 1.67, 2.342, 0.185)
  b.box(0, 1.138, 0.04, 1.478, 2.276, 0.076, walnut, 'timber')
  b.box(0, 1.076, 0.079, 1.281, 2.152, 0.035, ink)
  for (const s of [-1, 1]) {
    b.box(0.316 * s, 1.063, 0.103, 0.625, 2.12, 0.021, '#a7957a', 'brass')
    b.box(0.626 * s, 1.066, 0.115, 0.022, 2.127, 0.02, bronze, 'brass')
    b.box(0.721 * s, 1.124, 0.074, 0.028, 2.239, 0.058, bronze, 'brass')
    for (let i = 1; i < 7; i++)
      b.box((0.48 + i * 0.017) * s, 1.069, 0.115, 0.005, 2.112, 0.004, '#92806c', 'brass')
  }
  b.print(0, 2.194, 0.081, 0.298, 0.092, 111, 34, label('▲   0' + floor, black, '#f6c17f'))
  b.box(0.81, 1.148, 0.026, 0.114, 0.317, 0.052, metal, 'brass')
  for (const s of [-1, 1])
    b.oval(0.81, 1.143 + s * 0.064, 0.061, 0.069, 0.069, 0.014, s < 0 ? ink : cream, 'bulb')
  b.box(0, 0.016, 0.111, 1.4, 0.032, 0.226, metal, 'brass')
}
export function entry(b: Batch, x: number, z: number, data: SceneData) {
  b.at({ z, ry: Math.PI, x: 0.55 }, () => liftDoors(b))
  b.at({ z: -z }, () => {
    b.at({ x: 0.24 }, () => {
      door(b, 'lobby', 'RESIDENCE', forest, true, '24   /   HAUS')
    })
    b.box(0.942, 1.333, 0.049, 0.186, 0.272, 0.081, black, 'matte', 0.012)
    b.hit('lobby', 0.942, 1.333, 0.09, 0.21, 0.31, 0.122)
    for (let i = 0; i < 3; i++)
      b.print(
        0.942,
        1.396 - 0.051 * i,
        0.094,
        0.129,
        0.044,
        60,
        22,
        label(['1   2   3', '4   5   6', '7   8   9'][i], black),
      )
    b.box(0.942, 1.236, 0.094, 0.088, 0.004, 0.01, '#b2d88d', 'bulb')
    b.box(-0.857, 1.216, 0.048, 0.81, 2.14, 0.093, walnut, 'timber', 0.036)
    b.box(-0.857, 1.216, 0.096, 0.761, 2.095, 0.011, '#918b7e', 'brass')
    const plane = new PlaneGeometry(0.746, 2.078)
    const mirror = new Reflector(plane, {
      color: 0x989590,
      textureWidth: 256,
      textureHeight: 384,
      clipBias: 0.003,
      multisample: 0,
    })
    mirror.position.set(-0.857, 1.216, -z + 0.109)
    b.geometry.push(plane)
    b.root.add(mirror)
    b.mirror = mirror
    b.box(-0.857, 2.334, 0.123, 0.705, 0.019, 0.082, bronze, 'brass')
    b.box(-0.857, 2.321, 0.143, 0.691, 0.009, 0.049, '#fff1cb', 'bulb')
  })
  b.at({ x: -x, ry: half, z: -0.43 }, () => {
    sideboard(b, 0, 0.23, 1.85, 0.848)
    b.box(0, 1.791, 0.133, 1.84, 1.354, 0.253, ink)
    for (let i = 0; i < 4; i++) {
      b.box(-0.685 + i * 0.458, 1.791, 0.246, 0.453, 1.349, 0.078, stone, 'matte')
      b.box(-0.685 + i * 0.458, 1.137, 0.289, 0.452, 0.009, 0.023, bronze, 'brass')
    }
    b.box(0, 1.105, 0.215, 1.835, 0.015, 0.041, '#ffe4b3', 'bulb')
    b.face(0, 1.052, 0.051, 2.246, 0.497, 'halo', '#ffb05c')
    b.box(0.25, 0.867, 0.224, 0.304, 0.022, 0.192, forest, 'linen', 0.009)
    b.box(0.25, 0.88, 0.224, 0.28, 0.009, 0.164, chalk)
    b.box(0.25, 0.887, 0.224, 0.014, 0.004, 0.178, walnut)
    b.hit('book', 0.25, 0.91, 0.27, 0.37, 0.145, 0.255)
    b.lathe(-0.56, 0.894, 0.203, 0.125, 0.085, walnut, 'timber', 1.24)
  })
  for (const s of [-1, 1])
    b.at({ x: -0.478 + s * 0.093, z: 0.315 + s * 0.046, ry: -0.143 * s }, () => {
      b.contact(0, 0, 0.288, 0.43)
      b.box(0, 0.021, 0, 0.131, 0.038, 0.276, '#86725e', 'linen', 0.018)
      b.box(0, 0.041, 0, 0.124, 0.017, 0.248, '#c6b69a', 'linen', 0.008)
      b.oval(0, 0.057, -0.047, 0.14, 0.092, 0.155, cream, 'linen')
      b.oval(0, 0.059, -0.011, 0.119, 0.069, 0.092, '#907c67', 'linen')
    })
  b.at({ x, z: -0.11, ry: -half }, () => {
    for (let i = 0; i < 28; i++) b.box(-1.35 + i * 0.098, 1.244, 0.039, 0.084, 2.481, 0.07, oak, 'timber')
    b.box(0, 1.704, 0.106, 2.34, 0.039, 0.094, walnut, 'timber')
    for (const h of [-0.68, -0.412, -0.144, 0.124, 0.392, 0.66])
      b.box(h, 1.66, 0.169, 0.017, 0.09, 0.068, bronze, 'brass')
  })
  b.at({ x: 1.14, z: -0.971, ry: -0.105 }, () => {
    b.hit('delivery', 0, 0.2465, 0, 0.604, 0.493, 0.412, true)
    b.box(0, 0.237, 0, 0.587, 0.427, 0.393, walnut, 'timber', 0.021)
    b.box(0, 0.466, 0, 0.593, 0.054, 0.411, forest, 'linen', 0.017)
    b.contact(0, 0, 0.975, 0.75)
    if (data.exhibits.waiting) {
      b.hit('delivery', 0, 0.626, 0, 0.396, 0.262, 0.298)
      b.box(0, 0.626, 0, 0.396, 0.263, 0.298, '#b88a58')
      b.box(0, 0.626, 0, 0.054, 0.267, 0.306, '#9b6941')
      b.print(-0.095, 0.635, 0.151, 0.131, 0.067, 76, 42, label('HAUS', cream, ink))
    }
  })
  plant(b, -1.13, 0, 1.17, 1.18)
  b.hit('', -1.13, 0.42, 1.17, 0.43, 0.84, 0.43, true)
  pendant(b, -0.33, 0.16, 2.218, 0.88)
}
import {friend} from './suites17'
export function daybed(b: Batch, decor: Design, bear=true, asleep=false) {
  placed(b, 'bed', decor, () => {
    b.at({ x: -0.515, z: 1.972 }, () => {
      if(bear){
        if(asleep)b.at({x:-.38,y:.754,z:.12,ry:2.52,rz:1.42},()=>friend(b,true))
        else b.at({x:-.194,y:.59,z:.21,ry:2.74},()=>friend(b))
        b.hit('bear17',asleep?-.255:-.194,.814,.21,asleep?.57:.343,.36,.327)
      }
      b.hit('rest', 0, 0.314, 0, 2.092, 0.628, 1.085, true)
      b.contact(0, 0, 2.83, 1.67, 0.024)
      for (const a of [-1, 1])
        for (const s of [-1, 1]) b.lathe(0.9 * a, 0.12, 0.429 * s, 0.033, 0.24, walnut, 'timber')
      b.box(0, 0.223, 0, 2.069, 0.166, 1.071, walnut, 'timber', 0.029)
      b.box(-1.016, 0.481, 0, 0.09, 0.868, 1.079, '#797e6a', 'linen', 0.043)
      b.box(0, 0.385, 0, 1.966, 0.196, 1.036, '#e6ddc9', 'linen', 0.073)
      b.at({ x: -0.716, y: 0.58, z: -0.011, rz: -0.227, ry: -0.054 }, () => {
        b.box(0, 0, 0, 0.476, 0.171, 0.808, '#eee8dc', 'linen', 0.079)
        b.box(0, 0, 0, 0.482, 0.018, 0.812, '#c8b798', 'linen', 0.008)
      })
      b.box(0.231, 0.482, 0, 1.501, 0.124, 1.065, '#cac4b0', 'linen', 0.06)
      // Raised quilt squares and a falling front seam, all on the shared fabric draw.
      const g = b.shape('quilt', () => {
        const geo = new PlaneGeometry(1, 1, 50, 42)
        const { position: p, uv } = geo.attributes
        for (let i = 0; i < p.count; i++) {
          const u = uv.getX(i),
            v = uv.getY(i)
          const a = 1.57 * u - 0.532
          const z = 0.661 - 1.322 * v
          const fall = Math.max(0, Math.abs(z) - 0.466)
          const crease = 0.012 * Math.sin(39 * u + 7 * v) + 0.008 * Math.sin(17 * u - 22 * v)
          const height =
            0.56 + 0.026 * Math.sin(u * Math.PI * 6) ** 2 * Math.sin(v * Math.PI * 5) ** 2 + crease
          p.setXYZ(i, a + 0.016 * Math.sin(14 * v), height - fall * 1.55, z - Math.sign(z) * fall * 0.56)
          uv.setXY(i, u * 1.57, v * 1.322)
        }
        geo.computeVertexNormals()
        return geo
      })
      b.add(g, 'linen', fabrics[decor.linen], 0, 0, 0, 1, 1, 1)
      b.box(-0.401, 0.573, 0, 0.244, 0.074, 1.094, '#efe5d1', 'linen', 0.036)
      for (let i = 0; i < 11; i++) {
        const x = 0.332 + i * 0.045
        const tint = i === 2 || i === 9 ? '#ddd1ba' : '#814c35'
        b.box(x, 0.612, 0.012, 0.046, 0.033, 1.142, tint, 'linen')
        b.box(x, 0.431, -0.554, 0.046, 0.353 + Math.sin(i * 1.55) * 0.032, 0.032, tint, 'linen')
      }
    })
  })
  b.at({ x: -1.872, z: 1.944 }, () => {
    sideboard(b, 0, 0, 0.345, 0.569)
    lamp(b, 0, 0.569, 0)
  })
}
export function refinements(b: Batch, room: SceneData['room'], x: number, z: number) {
  if (room === 'lobby') {
    b.at({ x: -1.26, z, ry: Math.PI }, () => door(b, 'entry', 'ENTRY', forest, true))
    b.at({ x, z: -1.41, ry: -half }, () => liftDoors(b, 2))
  }
  if (room === 'lounge') {
    b.at({ x, z: -1.61, ry: -half }, () => door(b, 'kitchen', 'KITCHEN', forest, true))
    b.at({ x: 1.63, z, ry: Math.PI }, () => door(b, 'balcony', 'TERRACE', '#779196', true))
    // The remote and its hit area share the coffee table's local transform in living().
    b.at({ z, x: -0.16, ry: Math.PI }, () => {
      b.box(0, 2.157, 0.147, 1.12, 0.287, 0.226, chalk, 'matte', 0.037)
      for (let i = 0; i < 4; i++) b.box(0, 2.064 + i * 0.012, 0.26, 0.976, 0.008, 0.009, metal)
      b.oval(-0.46, 2.215, 0.261, 0.012, 0.012, 0.008, forest)
    })
  }
  if (room === 'hall') {
    b.at({ z, ry: Math.PI, x: -0.667 }, () => {
      b.box(0, 0.576, 0.034, 0.366, 0.896, 0.067, metal, 'matte', 0.014)
      b.box(0, 0.575, 0.072, 0.324, 0.853, 0.018, stone)
      b.oval(0, 0.786, 0.086, 0.074, 0.074, 0.026, '#cd381d', 'bulb')
      b.box(0, 0.457, 0.085, 0.118, 0.128, 0.012, '#954539')
      b.print(0, 0.467, 0.097, 0.114, 0.049, 62, 27, label('소화전', '#954539'))
    })
    for (const s of [-1, 1])
      for (let i = 0; i < 11; i++) {
        const p = 6.98 - i * 1.4
        b.at({ x: s * (x - 0.027), z: p, ry: -s * half }, () => {
          b.box(0, 0.263, 0, 0.108, 0.071, 0.036, walnut, 'timber')
          b.box(0, 0.26, 0.02, 0.091, 0.019, 0.006, '#ffe5b3', 'bulb')
          b.face(0, 0.154, 0.006, 0.246, 0.293, 'halo', '#ffcb86')
        })
      }
  }
  if (room === 'gallery') {
    for (const s of [-1, 1]) {
      b.box(s * 1.99, 2.49, 0, 0.046, 0.066, 6.23, ink)
      for (let i = -2; i <= 2; i++)
        b.at({ x: s * 1.99, y: 2.38, z: 1.24 * i, rz: 0.648 * s }, () => {
          b.lathe(0, 0, 0, 0.069, 0.17, ink)
          b.lathe(0, -0.087, 0, 0.06, 0.008, '#ffedbc', 'bulb')
        })
      b.box(s * 1.46, 0.007, -0.031, 0.012, 0.006, 5.899, bronze, 'brass')
    }
  }
}
