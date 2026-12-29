import type { MemberId } from '../../data/model'
import type { Batch } from './surfaces'

export const furniture = {
  bed: ['침대', 2.12, 1.16, -0.515, 1.972, 0],
  desk: ['책상과 의자', 1.36, 1.28, -1.412, -0.12, 1],
  albums: ['음반장', 0.93, 0.36, 1.872, 0.039, 3],
  badges: ['배지장', 0.88, 0.44, 1.835, -1.116, 3],
  drawer: ['서랍', 0.62, 0.44, -1.821, 0.951, 1],
  rug: ['러그', 1.79, 1.95, 0.26, 0.2, 0],
} as const
export type Item = keyof typeof furniture
export const items = Object.keys(furniture) as Item[]
export type Placement = { x: number; z: number; q: number }
export type Design = {
  layout: Record<Item, Placement>
  wall: number
  floor: number
  linen: number
  kelvin: number
  poster: { member: MemberId | ''; x: number; y: number; size: number; frame: number }
}
export const walls = [
  '#dfdcd4',
  '#dad3c1',
  '#d5d2c2',
  '#cfb8b1',
  '#b5c2b1',
  '#9daaa8',
  '#b7c5ce',
  '#ccc4d3',
  '#bba187',
  '#9f9181',
  '#677e75',
  '#54565e',
]
export const floors = ['#b89374', '#cca783', '#e2cda8', '#ae8060', '#81543d', '#694c3e', '#d7cfbb', '#8b8982']
export const fabrics = [
  '#b4ae98',
  '#e5dcca',
  '#cbaea6',
  '#b68377',
  '#844e56',
  '#8f9d85',
  '#526b62',
  '#829798',
  '#5f6b83',
  '#9e8caa',
  '#c9a16e',
  '#68615c',
]
export const themes = [
  ['오크 서재', 0, 0, 0, 3200],
  ['연분홍 필름', 3, 2, 2, 3400],
  ['숲의 오후', 4, 3, 6, 4100],
  ['비 오는 서울', 6, 7, 8, 4800],
  ['해 질 무렵', 8, 4, 10, 2700],
  ['흑백 사진관', 11, 6, 1, 5200],
] as const
export function original(): Design {
  const layout = {} as Design['layout']
  for (const id of items) {
    const [, , , x, z, q] = furniture[id]
    layout[id] = { x, z, q }
  }
  return {
    layout,
    wall: 0,
    floor: 0,
    linen: 0,
    kelvin: 3200,
    poster: { member: '', x: 50, y: 50, size: 80, frame: 0 },
  }
}
export function box(id: Item, p: Placement) {
  const [, w, d] = furniture[id]
  return { ...p, w: p.q % 2 ? d : w, d: p.q % 2 ? w : d }
}
// Reserve the entrance, the fixed collection wall, the bedside lamp and the delivery footprint even after opening.
export const fixed = [
  { x: 0.118, z: -2.5, w: 3.12, d: 0.46, name: '전시대' },
  { x: -1.872, z: 1.944, w: 0.35, d: 0.43, name: '조명' },
  { x: -0.52, z: -1.06, w: 0.55, d: 0.43, name: '택배' },
  { x: 1.31, z: 2.08, w: 1.38, d: 1.36, name: '출입구' },
]
export function problem(d: Design) {
  const occupied = [...fixed]
  for (const id of items) {
    const r = box(id, d.layout[id]),
      name = furniture[id][0]
    if (Math.abs(r.x) + r.w / 2 > 2.055 || Math.abs(r.z) + r.d / 2 > 2.68) return name + '이 벽에 닿아요.'
    if (id === 'rug') continue
    for (const f of occupied)
      if (Math.abs(r.x - f.x) < (r.w + f.w) / 2 + 0.008 && Math.abs(r.z - f.z) < (r.d + f.d) / 2 + 0.008)
        return name + ' · ' + f.name + ' 사이에 공간이 필요해요.'
    occupied.push({ ...r, name })
  }
  return ''
}
export function safeDesign(v?: Design): Design {
  const d = original()
  if (!v) return d
  for (const key of items) {
    const p = v.layout?.[key]
    if (p && Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isInteger(p.q) && p.q >= 0 && p.q < 4)
      d.layout[key] = { x: p.x, z: p.z, q: p.q }
  }
  if (problem(d)) d.layout = original().layout
  const idx = (n: number, len: number) => (Number.isInteger(n) && n >= 0 && n < len ? n : 0)
  d.wall = idx(v.wall, walls.length)
  d.linen = idx(v.linen, fabrics.length)
  d.floor = idx(v.floor, floors.length)
  if (Number.isFinite(v.kelvin) && v.kelvin >= 2600 && v.kelvin <= 5400) d.kelvin = v.kelvin
  const p = v.poster
  if (
    p &&
    typeof p.member === 'string' &&
    /^S(0[1-9]|1[0-9]|2[0-4])$/.test(p.member) &&
    [p.x, p.y, p.size].every((n) => Number.isFinite(n) && n >= 0 && n <= 100) &&
    p.size >= 40
  )
    d.poster = { ...p, frame: idx(p.frame, 3) }
  return d
}
export function placed(b: Batch, id: Item, d: Design, draw: () => void) {
  const p = d.layout[id],
    [, , , x, z, q] = furniture[id]
  b.at({ x: p.x, z: p.z, ry: ((p.q - q) * Math.PI) / 2 }, () => b.at({ x: -x, z: -z }, draw))
}
export function bedSeat(d: Design) {
  const { x, z, q } = d.layout.bed,
    angle = (q * Math.PI) / 2
  return {
    x: x - 0.24 * Math.sin(angle),
    z: z - 0.24 * Math.cos(angle),
    yaw: angle - 0.115,
    pitch: -0.048,
    y: 1.18,
    fov: 64,
  }
}
export type RoomSave = { name: string; design: Design }
