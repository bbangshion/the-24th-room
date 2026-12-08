import { spawnSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { mediaBase, publicHttps } from '../../src/data/archiveLive.ts'
import { parseVideoIds, releaseVideoIds } from '../../src/data/pulseSources.ts'
import { readJson } from './io.ts'

const env = process.env
const dryRun = process.argv.includes('--dry-run')

if (!dryRun && (!env.ARCHIVE_PULSE_BASE || !env.CLOUDFLARE_API_TOKEN)) {
  console.log('Pulse Worker deployment uses the configured Cloudflare credentials when present')
} else {
  const origin = env.ARCHIVE_PULSE_BASE?.trim()
  const bucket = env.ARCHIVE_R2_BUCKET || (dryRun ? 'archive-pulse-dry-run' : '')
  const name = env.ARCHIVE_PULSE_WORKER_NAME || 'the-24th-archive-pulse'
  const account = env.CLOUDFLARE_ACCOUNT_ID
  if ((!dryRun || origin) && !mediaBase(origin) || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)
    || !/^[a-z][a-z0-9-]{1,58}[a-z0-9]$/.test(name) || !dryRun && !/^[a-f0-9]{32}$/i.test(account??'')) {
    throw new Error('The Pulse Worker origin, name, account, or bucket is invalid')
  }
  if (origin && new URL(origin).hostname.endsWith('.workers.dev') && !new URL(origin).hostname.startsWith(name+'.')) {
    throw new Error('The Pulse Worker name must match the workers.dev origin')
  }
  const objektUrl = env.ARCHIVE_OBJEKT_ACTIVITY_URL
  const objektChain = env.ARCHIVE_OBJEKT_CHAIN
  if (Boolean(objektUrl)!==Boolean(objektChain) || objektUrl && !publicHttps(objektUrl)
    || objektChain && (objektChain.length>48 || /[\u0000-\u001f\u007f]/u.test(objektChain))) throw new Error('Invalid Objekt activity provider settings')

  const videoIds = env.ARCHIVE_YOUTUBE_VIDEO_IDS ? parseVideoIds(env.ARCHIVE_YOUTUBE_VIDEO_IDS)
    : releaseVideoIds(await readJson('src/data/core.json'))
  const folder = await mkdtemp(join(env.RUNNER_TEMP??tmpdir(),'archive-pulse-'))
  try {
    const config = join(folder,'wrangler.json')
    const secrets = join(folder,'secrets.json')
    await writeFile(config,JSON.stringify({
      name,main:resolve('workers/archive-pulse/index.ts'),compatibility_date:'2026-12-07',
      workers_dev:true,preview_urls:false,triggers:{crons:['* * * * *']},
      vars:{VIDEO_IDS:videoIds.join(','),OBJEKT_ACTIVITY_URL:objektUrl??'',OBJEKT_CHAIN:objektChain??''},
      r2_buckets:[{binding:'PULSE_STORE',bucket_name:bucket}],
    }),{mode:0o600})
    const privateConfig = {
      ...(env.ARCHIVE_YOUTUBE_API_KEY ? {YOUTUBE_KEY:env.ARCHIVE_YOUTUBE_API_KEY} : {}),
      ...(env.ARCHIVE_OBJEKT_ACTIVITY_TOKEN ? {OBJEKT_ACTIVITY_TOKEN:env.ARCHIVE_OBJEKT_ACTIVITY_TOKEN} : {}),
    }
    const args = ['--yes','wrangler@4.171.1','deploy','--config',config]
    if (dryRun) args.push('--dry-run','--outdir',join(folder,'build'))
    else if (Object.keys(privateConfig).length) {
      await writeFile(secrets,JSON.stringify(privateConfig),{mode:0o600})
      args.push('--secrets-file',secrets)
    }
    const result = spawnSync('npx',args,{stdio:'inherit',env:{...env,WRANGLER_SEND_METRICS:'false'}})
    if (result.error || result.status!==0) throw new Error('Pulse Worker deployment did not complete')
  } finally {
    await rm(folder,{recursive:true,force:true})
  }
}
