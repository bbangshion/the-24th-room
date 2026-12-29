// No video or database key is sent to the browser. Only aggregate counts cross the public boundary.
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { collect } from './collect.ts'
import { validBulletin } from '../../src/features/pulse15/metrics.ts'
import { featuredMusicVideos } from '../../src/data/pulseSources.ts'
const [previousFile, nextFile] = process.argv.slice(2)
const previous = JSON.parse(readFileSync(previousFile, 'utf8'))
if (previous !== null && !validBulletin(previous)) throw Error('Invalid previous live snapshot')
const output = { schema: 1 }
const key = process.env.YT
async function youtube(method, args) {
  const u = new URL('https://www.googleapis.com/youtube/v3/' + method)
  u.search = new URLSearchParams({ ...args, key }).toString()
  const r = await fetch(u, { signal: AbortSignal.timeout(12000), redirect: 'error' })
  if (!r.ok) throw Error('Source status ' + r.status)
  const data = await r.json()
  if (!Array.isArray(data.items)) throw Error('No payload')
  return data.items
}
if (key) {
  const core = JSON.parse(readFileSync('src/data/core.json'))
  const ids = [
    ...featuredMusicVideos.map((x) => x.id),
    ...(previous?.music?.series ?? []).map((x) => x.id),
    ...core.releases.flatMap((r) => r.tracks.map((t) => t.video)),
  ]
  try {
    output.music = await collect(previous?.music, ids, youtube)
  } catch {
    console.log('::warning::YouTube unavailable. Keeping previous observation times.')
  }
} else console.log('::warning::ARCHIVE_YOUTUBE_API_KEY is not configured')
if (process.env.DB) {
  try {
    const raw = execFileSync('python3', ['scripts/live15/read.py'], {
      env: { PATH: process.env.PATH, DB: process.env.DB },
      timeout: 35000,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64000,
    })
    const radar = JSON.parse(raw)
    if (!validBulletin({ schema: 1, radar }) || radar.through < (previous?.radar?.through ?? 0))
      throw Error('Invalid checkpoint')
    output.radar = radar
  } catch {
    console.log('::warning::Edition summary unavailable. Keeping the previous closed interval.')
  }
} else console.log('::warning::WAV_DATABASE_URL is not configured')
if (!output.music && !output.radar)
  throw Error('No fresh source. Existing feeds and last readings are unchanged.')
output.music ??= previous?.music
output.radar ??= previous?.radar
const text = JSON.stringify(output)
if (!validBulletin(output) || Buffer.byteLength(text) > 196000) throw Error('Invalid live snapshot')
console.log(
  'MV',
  output.music?.series.length ?? 0,
  'Broadcasts',
  output.music?.shows.length ?? 0,
  'Edition records',
  output.radar?.rows.length ?? 0,
)
writeFileSync(nextFile, text + '\n', { mode: 0o600 })
