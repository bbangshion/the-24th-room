import { spawnSync } from 'node:child_process'
import { cp, readFile, writeFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const museum = new URL('museum/', root)
const site = new URL(process.env.SITE_URL || 'https://bbangshion.github.io/the-24th-room/')
if (!site.pathname.endsWith('/')) site.pathname += '/'
const address = new URL('museum/', site)
const result = spawnSync(process.execPath, ['scripts/build.mjs'], {
  cwd: museum, stdio: 'inherit',
  env: { ...process.env, PAGES_BASE: address.pathname.slice(0, -1), SITE_URL: address.href },
})
if (result.status !== 0) throw result.error || new Error('Exhibition build failed')
await cp(new URL('dist/', museum), new URL('dist/museum/', root), { recursive: true })
const entrance = new URL('dist/museum/index.html', root)
await cp(new URL('scripts/museum-copy.js', root),new URL('dist/museum/platform-copy.js', root))
await cp(new URL('src/i18n/wording.js', root),new URL('dist/museum/platform-words.js', root))
const back = '<script type="module" src="./platform-copy.js"></script><a href="../#/exhibition" class="platform-return">통합 플랫폼으로 돌아가기</a>'
const style = '<style>.platform-return{position:fixed;z-index:1000;right:1rem;bottom:1rem;padding:.65rem .85rem;background:#151417;color:#f5f2eb;border:1px solid #777;text-decoration:none;font:13px system-ui}.platform-return:focus-visible{outline:3px solid #d9b796}</style>'
await writeFile(entrance, (await readFile(entrance, 'utf8')).replace('</head>', `${style}</head>`).replace('</body>', `${back}</body>`))
await writeFile(new URL('dist/.nojekyll', root), '')

const shell = await readFile(new URL('dist/index.html', root), 'utf8')
const files = Array.from(shell.matchAll(/(?:src|href)="(\.\/assets\/[^"?#]+)"/g), match => match[1])
const sw = (await readFile(new URL('scripts/platform-worker.js', root), 'utf8'))
  .replace('__CORE_FILES__', JSON.stringify(['./index.html', ...files]))
  .replace('__BUILD_ID__', files.find(file => file.endsWith('.js')) || 'platform')
await writeFile(new URL('dist/sw.js', root), sw)

// Keep the short-lived observation file in the Pages artifact, outside Git history.
const manifest = JSON.parse(await readFile(new URL('dist/data/archive-os/current.json',root),'utf8'))
if (manifest.pagesLive) {
  const snapshot = new URL('.sync-work/pages-live.json',root)
  const raw = await readFile(snapshot,'utf8').catch(error=>{
    if (error.code==='ENOENT' && !process.env.GITHUB_ACTIONS) return null
    throw error
  })
  if (raw!==null) {
    const { validPagesReading } = await import('../src/data/archivePulse.ts')
    if (Buffer.byteLength(raw)>240000 || !validPagesReading(JSON.parse(raw))) throw new Error('Invalid Pages live data')
    await writeFile(new URL('dist/data/archive-os/pages-live.json',root),raw)
  }
}
