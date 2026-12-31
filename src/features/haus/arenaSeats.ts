import type { WalkStart } from './arenaWalk'
// Approximate sightlines, not ticketing coordinates. The public plan places
// B2 between A2 and C2. Aisle, rear rake and production rigging vary by show.
export const seats = [
  { name: 'B2 · 171', text: '2층 B2구역 171번', eye: [-13.54, 9.56, 23.93], look: [6.8, 6.54, -11.9] },
  { name: '1층', text: '1층 오른쪽 스탠드', eye: [14.1, 4.71, 11.39], look: [0, 3.85, -12.4] },
  { name: '플로어', text: '플로어 중앙', eye: [-0.35, 1.63, 13.3], look: [0, 4.3, -14] },
  { name: 'VIP', text: 'VIP 돌출 무대 옆', eye: [-7.8, 1.72, 2.8], look: [0, 4.8, -13.8] },
  { name: 'SSS', text: 'SSS 앞줄', eye: [4.9, 1.65, -5.4], look: [0, 4.85, -15] },
] as const
export const moods = ['잔잔하게', '점프', '손하트', '앙코르'] as const
export const tones176=['show','amber','violet','calm'] as const
export type Tone176=typeof tones176[number]
export const tone176=(s:unknown):Tone176=>tones176.find(t=>t===s)??'show'
export type StageOptions = {
  tone?:Tone176
  trip?: WalkStart
  frozen?: boolean
  audio?: boolean
  arrival?: number | null
  ripple?: boolean
  pan?: { x: number; y: number }
  seat: number
  day: number
  mood: number
  dim: boolean
  media: boolean
  held: boolean
  zoom: number
  clarity: 'ultra' | 'auto' | 'eco'
  wave: number
  free: boolean
  debug: boolean
  playing: boolean
  focus: boolean
  label: string
  number: string
  stick: string
  reset: number
  opened?: number | null
  ignition?: number
  seconds?: () => number
  local?: boolean
}
export const showDate = (d: number) => '2026.10.' + (9 + d)

// The opening clock runs independently of frame cadence and player buffering.
export const openingDuration = 2800
export type LightCue = ReturnType<typeof cueAt>
export function cueAt(o: StageOptions, now: number, reduced = false) {
  function fade(start: number, end: number, t: number) {
    const n = Math.min(1, Math.max(0, (t - start) / (end - start)))
    return n * n * (3 - 2 * n)
  }
  if(o.tone==='calm')reduced=true
  const intro = o.opened != null && !o.media && !reduced
  const ms = intro ? Math.max(0, now - o.opened!) : 0
  const wait = o.media ? 0 : 1 - fade(0, 1200, ms)
  const lights = intro ? fade(1200, 1810, ms) : Number(o.media)
  const sweep = intro ? fade(2020, 2450, ms) : 0
  const ignite = o.media ? (reduced ? 1 : fade(0, 640, now - (o.ignition ?? now - 700))) : 0
  const time = reduced ? 0 : o.media ? Math.max(0, o.seconds?.() || 0) : ms / 1000
  const pulse = reduced ? 0.5 : (0.5 + 0.5 * Math.cos((time - 1.62) * Math.PI * 3.6)) ** 2
  const glow = lights * (1 - ignite * 0.42)
  return {
    wait,
    glow,
    pulse,
    sweep,
    ignite,
    time,
    fans: o.media || ms >= 1200,
    level: wait + ignite * 0.46 + sweep * 0.039,
    tip: wait * 0.08 + lights * (0.71 + 0.38 * pulse),
    rise: sweep * (1 - ignite),
  }
}
