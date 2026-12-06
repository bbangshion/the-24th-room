import type { Activity, Dimension, MemberId, Video } from '../../data/model'
import type { BadgeSeason } from '../../data/competitions'

export type Pair = readonly [MemberId, MemberId]
export type JointKind = 'signal' | 'badge' | 'activity'
export interface JointEntry {
  id: string
  title: string
  date?: string
  kind: JointKind
  source: string
  season?: string
  house?: boolean
  meeting?: boolean
}
export interface ChemistryInput {
  dimensions: readonly Dimension[]
  signals: readonly Video[]
  seasons: readonly BadgeSeason[]
  activities: readonly Activity[]
}
export interface ChemistryResult {
  pair: Pair
  shared: Dimension[]
  union: number
  signals: number
  badges: number
  activities: number
  entries: JointEntry[]
  first?: JointEntry
  house?: JointEntry
  meeting?: JointEntry
}
type Indexed<T> = { value: T; members: number }
export interface ChemistryIndex {
  dimensions: Indexed<Dimension>[]
  entries: Indexed<JointEntry>[]
}

export function memberBit(id: MemberId) {
  const number = /^S(0[1-9]|1\d|2[0-4])$/.exec(id)
  return number ? 1 << (Number(number[1]) - 1) : 0
}
export function mask(ids: Iterable<MemberId>) {
  let result = 0
  for (const id of ids) result |= memberBit(id)
  return result
}

const footage = (id: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`
const majorActivities = new Set(['release','tour','broadcast','award','event','milestone'])
const house = /(?:하우스|입주|welcome to the haus|move[- ]?in|ハウス|入居)/iu

export function buildChemistryIndex(input: ChemistryInput): ChemistryIndex {
  const entries = new Map<string,Indexed<JointEntry>>()
  function add(value: JointEntry, members: Iterable<MemberId>) {
    const bits = mask(members)
    if (bits) entries.set(`${value.kind}:${value.id}`, { value, members:bits })
  }
  for (const video of input.signals) {
    if (video.kind !== 'signal' || !video.official) continue
    add({ id:video.id,kind:'signal',title:video.title,date:video.date,source:footage(video.id),house:house.test(video.title) },video.members)
  }
  for (const season of input.seasons) for (const episode of season.episodes) {
    const participants = new Set<MemberId>()
    for (const round of episode.rounds ?? []) for (const entry of round.changes) participants.add(entry.id)
    for (const step of episode.steps ?? []) for (const group of step.groups) {
      for (const member of group.members) participants.add(member)
    }
    add({ id:episode.id,kind:'badge',title:episode.title,date:episode.date,source:footage(episode.id),season:season.id },participants)
  }
  for (const activity of input.activities) {
    if (activity.status !== 'confirmed' || !majorActivities.has(activity.type)) continue
    add({ id:activity.id,kind:'activity',title:activity.title,date:activity.date,source:activity.source,
      house:activity.chemistryEvidence==='house-entry' || house.test(`${activity.title} ${activity.detail ?? ''}`),
      meeting:activity.chemistryEvidence==='first-meeting' && activity.members.length===2 },activity.members)
  }
  return {
    dimensions:input.dimensions.map(value=>({ value,members:mask(value.members) })),
    entries:[...entries.values()].sort((a,b)=>(a.value.date ?? '9999').localeCompare(b.value.date ?? '9999') || a.value.id.localeCompare(b.value.id)),
  }
}

export function analyzeChemistry(index: ChemistryIndex, pair: Pair, today: string): ChemistryResult {
  const bits = mask(pair)
  if (pair[0] === pair[1] || !memberBit(pair[0]) || !memberBit(pair[1])) throw new Error('Invalid pair')
  const shared: Dimension[] = []
  let union = 0
  for (const dimension of index.dimensions) {
    const matched=dimension.members & bits
    if (matched) union++
    if (matched===bits) shared.push(dimension.value)
  }
  const entries: JointEntry[] = []
  let signals = 0, badges = 0, activities = 0
  for (const row of index.entries) {
    if ((row.members & bits) !== bits || (row.value.date && row.value.date > today)) continue
    entries.push(row.value)
    if (row.value.kind === 'signal') signals++
    else if (row.value.kind === 'badge') badges++
    else activities++
  }
  return {
    pair,shared,union,signals,badges,activities,entries,
    first:entries.find(entry=>Boolean(entry.date)),
    house:entries.find(entry=>entry.house && Boolean(entry.date)),
    meeting:entries.find(entry=>entry.meeting && Boolean(entry.date)),
  }
}
