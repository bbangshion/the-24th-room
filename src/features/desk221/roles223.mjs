// Parse only the uploader's cast fields, never free text, hashtags or chapters.
import core from '../../data/core.json' with { type: 'json' }

const names = new Map()
for (const {id, ko, en} of core.members) {
  names.set(ko, id)
  names.set(en.toLowerCase(), id)
  if (/^[윤정이김공서곽박][가-힣]{2}$/.test(ko)) names.set(ko.slice(1), id)
}

const roles = ['hosts', 'guests', 'voices']
const empty = () => ({hosts: [], guests: [], voices: []})
const unique = list => [...new Set(list)]
const cleaned = value => typeof value === 'string' ? value.normalize('NFC').trim() : ''

// A comma-delimited credit must be a list of complete names or a bilingual
// pair for the same member. Reject entire unrecognised phrases like "서아 엄마".
function cast(credit) {
  return credit.toLowerCase().split(/[,，、;·]/).flatMap(part => {
    part = part.trim()
    const pair = /^([a-z가-힣]+)\s*\(([a-z가-힣]+)\)$/.exec(part)
    if (pair) {
      const id = names.get(pair[1])
      return id && names.get(pair[2]) === id ? [id] : []
    }
    const ids = part.split(/(?:\s+and\s+|[\s&/]+)/).map(token => names.get(token))
    return ids.every(Boolean) ? ids : []
  })
}

function credits(description) {
  const result = empty()
  result.joined = []
  for (const line of description.split(/[\r\n]+/)) {
    const field = /^\s*([^:：]{1,60})[:：]\s*(.+)$/.exec(line)
    if (!field) continue
    const key = field[1].split('/').map(s => s.trim().toLowerCase()).map(s => {
      if (/^(hosts?|호스트|진행(?:자)?)$/.test(s)) return 'hosts'
      if (/^(guests?|joined later|중간 합류|게스트)$/.test(s)) return 'guests'
      if (/^(voices?(?: only)?|목소리(?: 출연)?)$/.test(s)) return 'voices'
    })
    if (key[0] && key.every(k => k === key[0])) {
      const ids = cast(field[2])
      result[key[0]].push(...ids)
      if (key[0] === 'guests' && /joined later|중간 합류/i.test(field[1])) result.joined.push(...ids)
    }
  }
  return result
}

function titleCredits(section) {
  const parts = /^(.+?)\s+(?:코스모\s*라이브|cosmo\s*live)\s*(\+.*)?$/i.exec(section.trim())
  if (!parts) return null
  const result = empty()
  result.hosts = cast(parts[1])
  for (const part of (parts[2] || '').split('+')) {
    const line = part.trim()
    if (!line) continue
    const plain = line.replace(/^voices? of\s+|\s+목소리(?: 출연)?$/i, '')
    result[plain === line ? 'guests' : 'voices'].push(...cast(plain))
  }
  return result
}

function episode(raw) {
  const prefix = /^(?:\[[^\]]{1,60}\]\s*)?(\d{2})(\d{2})(\d{2})(?:\s+|$)/.exec(raw)
  let day = ''
  if (prefix) {
    const date = '20' + prefix.slice(1,4).join('-')
    const at = Date.parse(date+'T00:00:00Z')
    if (Number.isFinite(at) && new Date(at).toISOString().slice(0,10) === date) day = date
  }
  const text = raw.slice(prefix?.[0].length || 0).replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim()
  const chars = Array.from(text)
  return {day, label: chars.length > 72 ? chars.slice(0,71).join('').trimEnd() + '…' : text}
}

export function roles223(title, description) {
  const sections = cleaned(title).slice(0,512).split(/[|｜]/)
  const creditsInTitle = sections.map(titleCredits)
  const first = creditsInTitle.findIndex(Boolean)
  const result = empty()
  const details = credits(cleaned(description).slice(0,10000))
  // If multiple sources explicitly name a role, require agreement. Additional
  // description-only credits are common. Voice credits never imply a camera role.
  for (const role of roles) {
    const groups = [details, ...creditsInTitle.filter(Boolean)].map(c => c[role]).filter(a => a.length)
    if (groups.length) result[role] = unique(groups[0].filter(id => groups.every(a => a.includes(id))))
  }
  result.hosts = result.hosts.filter(id => !result.voices.includes(id))
  result.guests = result.guests.filter(id => !result.voices.includes(id) && !result.hosts.includes(id))
  const joined = result.guests.filter(id => details.joined.includes(id))
  if (joined.length) result.joined = joined
  const raw = (first < 0 ? sections : sections.slice(0,first)).join('|').trim()
  return {...result, ...episode(raw)}
}
