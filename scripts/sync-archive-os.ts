import { appendFile } from 'node:fs/promises'
import {
  calculateCatalogue, calculateHome, catalogueInputs, commitManifest, journalFile, kstDay, previousManifest,
  publishChunk, verifyPublicChunks,
} from './archive-os/catalogue.ts'
import { atomic, readJson, serialize } from './archive-os/io.ts'
import { mirrorInstagram } from './archive-os/mirror.ts'
import { publishObservations } from './archive-os/observations.ts'
import { purgeMirrors, r2Client, r2Credentials } from './archive-os/r2.ts'
import { mediaBase as validOrigin } from '../src/data/archiveLive.ts'
import { readPublishedCharts, refreshPublishedCharts } from './archive-os/charts.ts'
import type { LiveManifest } from '../src/data/archiveLive.ts'

const mode = process.argv[2]
const now = new Date()

if (mode === 'verify') {
  await verifyPublicChunks()
  const previous = await previousManifest()
  if (previous?.appleCharts) await readPublishedCharts(previous.appleCharts)
} else if (mode === 'capture') {
  const file = process.env.ARCHIVE_OS_BEFORE
  if (!file) throw new Error('ARCHIVE_OS_BEFORE is required')
  await atomic(file,serialize((await catalogueInputs()).ids))
} else if (mode === 'quick' || mode === 'archive') {
  const feeds = await catalogueInputs()
  const previous = await previousManifest()
  const before = process.env.ARCHIVE_OS_BEFORE ? await readJson(process.env.ARCHIVE_OS_BEFORE).catch(()=>null) : null
  const today = kstDay(now)
  const additions = await calculateHome(before,feeds.ids,today)
  const catalogue = calculateCatalogue(feeds.objekts,today)
  const configuredPulseBase = process.env.ARCHIVE_PULSE_BASE?.trim()
  const pulseBase = validOrigin(configuredPulseBase) ? configuredPulseBase : undefined
  if (configuredPulseBase && !pulseBase) console.warn('::warning title=Archive Pulse::Worker origin is invalid')
  const appleCharts = await refreshPublishedCharts(previous?.appleCharts,now)
  let mediaBase = previous?.mediaBase ?? null
  let mirrorMonths = previous?.mirrorMonths ?? {}
  const editions = new Map<string,{title:string;season:string}>()
  for (const row of feeds.objekts) {
    if (typeof row.id === 'string' && typeof row.title === 'string' && typeof row.season === 'string') {
      editions.set(row.id,{title:row.title,season:row.season})
    }
  }

  try {
    const credentials = process.env.ARCHIVE_R2_PUBLIC_BASE || process.env.ARCHIVE_R2_ACCESS_KEY_ID
      || process.env.ARCHIVE_R2_SECRET_ACCESS_KEY ? r2Credentials(process.env) : null
    if (credentials) {
      const r2 = r2Client(credentials)
      try { await publishObservations(r2,process.env,editions,now) }
      catch { console.warn('::warning title=Archive OS::R2 observations retained') }
      if (mode === 'archive' || !previous || previous.mediaBase !== r2.publicBase) {
        try {
          const result = await mirrorInstagram(r2,previous,feeds.instagram,process.env,now)
          // Expired or removed rights must stop resolving at the bucket as well as in the manifest.
          for (const key of result.revoked) await r2.delete(key)
          await purgeMirrors(r2.publicBase,result.revoked,process.env)
          mirrorMonths = result.mirrorMonths
          mediaBase = r2.publicBase
        } catch { console.warn('::warning title=Instagram mirror::Previous verified mirror index retained') }
      }
    }
  } catch { console.warn('::warning title=Archive OS::Check R2 bucket and public domain settings') }

  const [home,objekt] = await Promise.all([publishChunk(additions.snapshot),publishChunk(catalogue)])
  const manifest: LiveManifest = {schema:1,home,objekt,mediaBase,mirrorMonths,pulseBase,appleCharts}
  const changed = await commitManifest(manifest)
  if (additions.state) await atomic(journalFile,serialize(additions.state))
  await verifyPublicChunks()
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT,'changed='+changed+'\n')
  console.log('Archive OS '+mode+' · '+(changed?'snapshot ready for Pages':'snapshot unchanged'))
} else {
  throw new Error('Choose capture, quick, archive, or verify')
}
