import type { MemberId } from './model'

export type GravityType = 'grand' | 'event' | 'special'
export interface GravityChoice {
  chainId?:string
  title: string
  members: MemberId[]
  como: number | null
  selected?: boolean
}
export interface GravityPoll {
  tallyBlock?: number
  tallyVotes?: number
  id: string
  title: string
  start?: string
  end?: string
  totalComo: number | null
  choices: GravityChoice[]
  source: string
}
export interface GravityTarget {
  type: 'dimension' | 'release' | 'video' | 'badge-war'
  id: string
  label: string
  track?: string
}
export interface GravityRecord {
  id: string
  number: number
  category: GravityType
  publishedCategory?: string
  title: string
  topic?: string
  start: string
  end?: string
  members: MemberId[]
  result?: string
  polls: GravityPoll[]
  targets: GravityTarget[]
  source: string
  references?: string[]
}
export interface GravityIndex {
  schema: 1
  items: GravityRecord[]
}
export interface BadgePlayer {
  id: MemberId
  badges: number
  benefits?: number
}
export interface BadgeRound {
  label: string
  changes: { id: MemberId; count: number }[]
}
export interface BadgeStep {
  label: string
  groups: { label: string; members: MemberId[] }[]
}
export interface BadgeEpisode {
  number: number
  id: string
  date: string
  title: string
  rule?: string
  place?: string
  rounds?: BadgeRound[]
  steps?: BadgeStep[]
}
export interface BadgeSeason {
  id: string
  number?: number
  title: string
  place?: string
  theme: string
  rules: string[]
  members: MemberId[]
  winners: MemberId[]
  result?: string
  scoring?: string
  players: BadgePlayer[]
  episodes: BadgeEpisode[]
  source: string
  gravity?: string
}
export interface BadgeIndex {
  schema: 1
  seasons: BadgeSeason[]
}
export const gravityCategories = { grand:'Grand', event:'Event', special:'Special' } as const
export const isMemberId = (value: string): value is MemberId => /^S(?:0[1-9]|1\d|2[0-4])$/.test(value)

export function gravityTotal(record: GravityRecord) {
  const known = record.polls.filter(poll => poll.totalComo !== null)
  return { count: known.length, total: known.reduce((sum, poll) => sum + (poll.totalComo ?? 0), 0) }
}

export function gravityResult(record: GravityRecord) {
  const selected = [...new Set(record.polls.flatMap(poll => poll.choices.filter(choice => choice.selected).map(choice => choice.title)))]
  return record.result || (selected.length ? selected.join(' ') : undefined)
}

export function badgeTotals(seasons: BadgeSeason[]) {
  const totals = new Map<MemberId, { badges: number; seasons: number }>()
  for (const season of seasons) {
    for (const player of season.players) {
      const total = totals.get(player.id) ?? { badges: 0, seasons: 0 }
      totals.set(player.id, { badges: total.badges + player.badges, seasons: total.seasons + 1 })
    }
  }
  return totals
}
