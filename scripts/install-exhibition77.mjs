// Run inside the temporary, checked-out tree. The uncompressed originals never enter Git.
import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
const root = 'public/portraits/dec26'
const log = 'src/features/exhibition/installed.json'
const targets = JSON.parse(await readFile(process.argv[2], 'utf8'))
const sourceDir = process.argv[3]
const digest = (b) => createHash('sha256').update(b).digest('hex')
const successful = {}
const current = existsSync(log) ? JSON.parse(await readFile(log, 'utf8')) : {}
if (Object.keys(current).some((k) => !Object.hasOwn(targets, k))) throw Error('Unknown HD photo in manifest')
const entries = Object.entries(targets)
if (entries.length !== 132) throw Error('Unexpected number of profiles')
await mkdir(root, { recursive: true })
async function download(r) {
  for (let pass = 0; pass < 2; pass++) {
    try {
      const url = new URL(r.url)
      if (!['pbs.twimg.com', 'resources.cosmo.fans'].includes(url.hostname) || url.protocol !== 'https:')
        throw Error('Photo host')
      const file = sourceDir
        ? await readFile(join(sourceDir, r.file))
        : await (async () => {
            const response = await fetch(url, { signal: AbortSignal.timeout(11500), redirect: 'error' })
            if (!response.ok) throw Error(String(response.status))
            if (Number(response.headers.get('content-length')) > 6000000) throw Error('Too large')
            return Buffer.from(await response.arrayBuffer())
          })()
      if (file.length !== r.size || digest(file) !== r.sha) throw Error('Source changed')
      return file
    } catch {
      if (!pass) await new Promise((resolve) => setTimeout(resolve, 600))
    }
  }
}
async function run() {
  while (entries.length) {
    const [slug, r] = entries.shift()
    if (!/^[a-z0-9-]+$/.test(slug)) throw Error('Invalid image path')
    const dest = join(root, slug + '-hd.webp'),
      small = join(root, slug + '-m.webp')
    if (existsSync(dest)) {
      if (current[slug] !== digest(await readFile(dest)) + digest(await readFile(small)))
        throw Error('Local photo differs: ' + slug)
      successful[slug] = current[slug]
      continue
    }
    if (current[slug]) throw Error('Missing previously installed photo: ' + slug)
    if (existsSync(small)) throw Error('Local preview exists: ' + slug)
    const bytes = await download(r)
    if (!bytes) {
      console.log('::warning::Using included preview and external original for ' + slug)
      continue
    }
    const image = sharp(bytes, { limitInputPixels: 12000000 }).rotate()
    const meta = await image.metadata()
    if (!['webp', 'jpeg'].includes(meta.format) || Math.min(meta.width, meta.height) < 800) throw Error(slug)
    const out = await image
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86, effort: 4 })
      .toBuffer()
    await writeFile(dest, out, { flag: 'wx' })
    const grid = await sharp(out)
      .resize({ width: 480, height: 720, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 83 })
      .toBuffer()
    await writeFile(small, grid, { flag: 'wx' })
    successful[slug] = digest(out) + digest(grid)
  }
}
await Promise.all(Array.from({ length: 6 }, () => run()))
const sorted = Object.fromEntries(
  Object.keys(successful)
    .sort()
    .map((k) => [k, successful[k]]),
)
await writeFile(log, JSON.stringify(sorted, null, 1) + '\n')
console.log('Local HD', Object.keys(sorted).length, '/ 132')
