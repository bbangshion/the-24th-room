import { validDay } from '../../app/dates'
import type { MemberId, Video } from '../../data/model'
import { kstMinute } from '../archive/activity186'

// Lead with Andless from the LOVE&POP portraits. Keep the original Korean
// videos from pt.1 alongside them, without matching tour or remix titles.
const mv = ['uqJ6GDJSyfY', '6q8UMVXhXsE']
const behind = [
  'KUbtFCuYOBw', '0talaqW7xZA', 'EWztG9YCMp8', 'S7dzyUNfrBs', // Andless jacket, MV days 1/2, broadcast
  '4nqvTKZdKlY', 'Os6THyFtIM8', 'szUF-Ttv_ZU', '2QCmz2S_TcU', // Bangkok, Tokyo, Taipei, Seoul
]
const signal = [
  'zKJj9C61Q-8', '-NoGdOfyygQ', // Andless live, LOVE&POP showcase
  'Ra9s_n5WOTQ', 'hOavoHSG7qc', 'd29DuxHBm00', '7tpXQDC56Tk', // Baby Flower promotions
]
// The archive's official flag refers to the group's own channel. Broadcasts
// come from the networks, so verify the channel and full performance cut.
const stages = new Map([
  ['aMm2DzS-mMM', 'Mnet K-POP'], // Andless
  ['DFx9isenQx8', 'Mnet K-POP'], ['jabNTDOwpuc', 'MBCkpop'],
  ['-a1I31v4tcg', 'SBSKPOP X INKIGAYO'], ['dNOghipqkqE', 'MBCkpop'],
  ['3_wW0kBNKkI', 'KBS Kpop'], ['m9IF8GQUVpM', 'ALL THE K-POP'],
  ['qZNp6rkmPYA', 'ALL THE K-POP'], ['DFsbbVbB6Cs', 'SBSKPOP X INKIGAYO'],
  ['R7MIW2qXtT8', 'MBCkpop'], ['aZ2g95xuIQw', 'KBS Kpop'], ['76JOTa9UsDM', 'Mnet K-POP'],
])
const picks = new Set([...mv, ...behind, ...signal, ...stages.keys()])

export function storyFilms208(videos: Video[], stamp: string, member?: MemberId) {
  const index = new Map<string, Video>()
  for (const v of videos) {
    if (picks.has(v.id) && !index.get(v.id)?.unavailable) index.set(v.id, v)
  }
  const seen = new Set<string>()
  const limit = validDay(stamp) ? stamp + 'T23:59' : stamp
  function select(ids: Iterable<string>, kind: Video['kind']) {
    const result: Video[] = []
    for (const id of ids) {
      const v = index.get(id)
      if (!v || v.unavailable || v.kind !== kind || v.shortForm || v.fanFocus) continue
      if (!validDay(v.date) || v.date > limit.slice(0, 10)) continue
      if (validDay(v.published)) {
        if (v.published > limit.slice(0, 10)) continue
      } else if (v.published) {
        const at = Date.parse(v.published)
        if (!Number.isFinite(at) || kstMinute(at) > limit) continue
      }
      if (member && !v.members.includes(member)) continue
      if (seen.has(id) || v.alternateIds?.some(alt => seen.has(alt))) continue
      if (kind === 'stage') {
        const b = v.broadcast
        if (v.channel !== stages.get(id) || b?.cut !== 'stage' || b.edition === 'encore') continue
        if (b.song !== (id === 'aMm2DzS-mMM' ? 'Andless' : 'Baby Flower')) continue
        const key = [v.date, b.show, b.song].join('|')
        if (seen.has(key)) continue
        seen.add(key)
      } else if (!v.official || v.channel !== 'tripleS official') continue
      seen.add(id)
      v.alternateIds?.forEach(alt => seen.add(alt))
      result.push(v)
    }
    // A confirmed unit shoot comes before the full group's footage.
    return member ? result.sort((a, b) => a.members.length - b.members.length) : result
  }
  return {
    mv: select(mv, 'official'),
    behind: select(behind, 'official'),
    signal: select(signal, 'signal'),
    stage: select(stages.keys(), 'stage'),
  }
}
