import { appendFile, rm } from 'node:fs/promises'
import {
  calculateCatalogue, calculateHome, catalogueInputs, commitManifest, journalFile, kstDay, previousManifest,
  publishChunk, verifyPublicChunks,
} from './archive-os/catalogue.ts'
import { atomic, readJson, serialize } from './archive-os/io.ts'
import { mirrorInstagram } from './archive-os/mirror.ts'
import { publishObservations } from './archive-os/observations.ts'
import { pagesCache, updatePages } from './archive-os/pagesLive.ts'
import { purgeMirrors, r2Client, r2Credentials, supabaseStorageCredentials } from './archive-os/r2.ts'
import { mediaBase as validOrigin, supabaseOrigin, storageBase } from '../src/data/archiveLive.ts'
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
  const configuredPulseBase = process.env.ARCHIVE_PULSE_BASE?.trim().replace(/\/+$/,'')
  const pulseBase = validOrigin(configuredPulseBase) ? configuredPulseBase : undefined
  if (configuredPulseBase && !pulseBase) console.warn('::warning title=Archive Pulse::Pulse origin is invalid')
  const appleCharts = await refreshPublishedCharts(previous?.appleCharts,now)
  let mediaBase = previous?.mediaBase ?? null
  let mirrorMonths = previous?.mirrorMonths ?? {}
  const editions = new Map<string,{title:string;season:string}>()
  for (const row of feeds.objekts) {
    if (typeof row.id === 'string' && typeof row.title === 'string' && typeof row.season === 'string') {
      editions.set(row.id,{title:row.title,season:row.season})
    }
  }

  const configuredStorage = Boolean(process.env.ARCHIVE_SUPABASE_BUCKET || process.env.ARCHIVE_SUPABASE_ACCESS_KEY_ID
    || process.env.ARCHIVE_SUPABASE_SECRET_ACCESS_KEY || process.env.ARCHIVE_SUPABASE_REGION)
  const portable = configuredStorage || supabaseOrigin(pulseBase)
  const credentials = (() => {
    try {
      if (portable) return supabaseStorageCredentials(process.env)
      if (process.env.ARCHIVE_R2_PUBLIC_BASE || process.env.ARCHIVE_R2_ACCESS_KEY_ID
        || process.env.ARCHIVE_R2_SECRET_ACCESS_KEY) return r2Credentials(process.env)
    } catch { console.warn('::warning title=Archive OS::Check optional storage settings') }
    return null
  })()
  const pages = credentials && !credentials.region ? {enabled:false,changed:false}
    : await updatePages(process.env,editions,now)
  if (!pages.enabled) await rm(pagesCache,{force:true})
  if (portable && !credentials && !storageBase(mediaBase)) { mediaBase=null;mirrorMonths={} }
  if (credentials) {
    const bucket = r2Client(credentials)
    if (!credentials.region) {
      try { await publishObservations(bucket,process.env,editions,now) }
      catch { console.warn('::warning title=Archive OS::R2 observations retained') }
    }
    if (mode === 'archive' || !previous || previous.mediaBase !== bucket.publicBase) {
      try {
        const result = await mirrorInstagram(bucket,previous,feeds.instagram,process.env,now)
        for (const key of result.revoked) await bucket.delete(key)
        if (!credentials.region) await purgeMirrors(bucket.publicBase,result.revoked,process.env)
        mirrorMonths = result.mirrorMonths
        mediaBase = bucket.publicBase
      } catch { console.warn('::warning title=Instagram mirror::Previous verified mirror index retained') }
    }
  }

  const [home,objekt] = await Promise.all([publishChunk(additions.snapshot),publishChunk(catalogue)])
  const manifest: LiveManifest = {schema:1,home,objekt,mediaBase,mirrorMonths,pulseBase,appleCharts,
    pagesLive:pages.enabled?true:undefined}
  const changed = (await commitManifest(manifest)) || pages.changed
  if (additions.state) await atomic(journalFile,serialize(additions.state))
  await verifyPublicChunks()
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT,'changed='+changed+'\n')
  console.log('Archive OS '+mode+' · '+(changed?'snapshot ready for Pages':'snapshot unchanged'))
} else {
  throw new Error('Choose capture, quick, archive, or verify')
}
