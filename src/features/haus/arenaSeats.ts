// Approximate sightlines, not ticketing coordinates. The public plan places
// B2 between A2 and C2. Aisle, rear rake and production rigging vary by show.
export const seats = [
  { name: 'B2 · 171', text: '2층 B2구역 171번', eye: [-14.9, 9.24, 22.7], look: [0, 3.45, -11.9] },
  { name: '1층', text: '1층 오른쪽 스탠드', eye: [15.4, 4.7, 12.4], look: [0, 3.85, -12.4] },
  { name: '플로어', text: '플로어 중앙', eye: [-0.35, 1.63, 13.3], look: [0, 4.3, -14] },
  { name: 'VIP', text: 'VIP · 돌출 무대 옆', eye: [-7.8, 1.72, 2.8], look: [0, 4.8, -13.8] },
  { name: 'SSS', text: 'SSS · 앞줄', eye: [4.9, 1.65, -5.4], look: [0, 4.85, -15] },
] as const
export const moods = ['잔잔하게', '점프', '손하트', '앙코르'] as const
export type StageOptions = {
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
}
export const showDate = (d: number) => '2026.10.' + (9 + d)
