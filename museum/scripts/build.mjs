import { createHash } from 'node:crypto'
import { readFile, writeFile, readdir, mkdir, cp, rm, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { rooms } from '../src/registry.js'
import { artDirection } from '../src/art-direction.js'
import { currentCollection } from '../src/tour-routes.js'
import { entrancePhoto } from '../src/museum-entry.js'
import { checkContent, writeContent } from './content-data.mjs'
import { checkObjekt, writeObjekt } from './objekt-index.mjs'

const project = fileURLToPath(new URL('../', import.meta.url))
const dist = join(project,'dist')
const layout = ['src','public','index.html','scripts/build.mjs','scripts/worker.js','scripts/content-data.mjs','scripts/objekt-index.mjs','scripts/catalog-tools.mjs']
const base = (process.env.PAGES_BASE || '').replace(/\/$/,'')
const siteUrl = new URL(process.env.SITE_URL || 'https://bbangshion.github.io/the-24th-room/')
if (siteUrl.protocol !== 'https:' || siteUrl.username || siteUrl.password || siteUrl.search || siteUrl.hash) {
  throw new Error('SITE_URL must be a public HTTPS origin or base path')
}
if (!siteUrl.pathname.endsWith('/')) siteUrl.pathname += '/'
if (base && !/^\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/.test(base)) throw new Error('PAGES_BASE must be an absolute URL path')

async function list(path) {
  const full = join(project,path)
  if (!(await stat(full)).isDirectory()) return [path]
  const entries = (await readdir(full)).sort()
  return (await Promise.all(entries.map(name=>list(join(path,name))))).flat()
}

const hash = createHash('sha256')
for (const path of (await Promise.all(layout.map(list))).flat()) {
  hash.update(path)
  hash.update(await readFile(join(project,path)))
}
const release = 'r' + hash.digest('hex').slice(0,12)
const archive = JSON.parse(await readFile(join(project,'src/portraits.json'),'utf8'))
const roomIds = new Set(rooms.map(room=>room.id))
if (Object.keys(archive).length !== roomIds.size) throw new Error('The ASSEMBLE24 archive must contain all 24 portraits')
const photoFiles = new Set()
for (const [id,photo] of Object.entries(archive)) {
  if (!roomIds.has(id) || !photo.width || !photo.height || !photo.event || !photo.author || !photo.license || !photo.variants?.length) {
    throw new Error('Invalid photo record: ' + id)
  }
  for (const href of [photo.source,photo.licenseUrl]) if (new URL(href).protocol !== 'https:') throw new Error('Use HTTPS photo credits: ' + id)
  for (const {avif,webp,width} of photo.variants) {
    if (!Number.isInteger(width) || width<1 || width>photo.width) throw new Error('Invalid width: ' + id)
    for (const path of [avif,webp]) {
      if (!/^portraits\/[a-zA-Z0-9_-]+\.(avif|webp)$/.test(path)) throw new Error('Invalid portrait path: ' + id)
      if (!path.startsWith('portraits/'+id+'-') || photoFiles.has(path)) throw new Error('Duplicate or mismatched portrait path: ' + path)
      photoFiles.add(path)
      const file = await stat(join(project,'public',path))
      if (!file.isFile() || !file.size) throw new Error('Empty portrait file: ' + path)
    }
  }
}
await stat(join(project,'public','media','sharing.jpg'))
for (const [,path] of entrancePhoto.variants) await stat(join(project,'public',path))
const [collection,objekt] = await Promise.all([checkContent(),checkObjekt(project)])
await rm(dist,{recursive:true,force:true})
const published = join(dist,release)
await mkdir(published,{recursive:true})
await Promise.all([cp(join(project,'src'),join(published,'src'),{recursive:true}),cp(join(project,'public'),published,{recursive:true})])
await Promise.all([writeContent(published,collection),writeObjekt(published,objekt)])
await writeFile(join(published,'src','portraits.js'),`export const archivePortraits = ${JSON.stringify(archive)}\nexport default archivePortraits\n`)
await rm(join(published,'src','portraits.json'))
const birthdays = Object.fromEntries(await Promise.all(rooms.map(async room=>{
  const profile = JSON.parse(await readFile(join(project,'src','exhibition','profiles',room.id+'.json'),'utf8'))
  return [room.id,profile.birth]
})))
await writeFile(join(published,'src','museum','birthdays.js'),'export const birthdays = '+JSON.stringify(birthdays)+'\n')

const shareImage = new URL(release + '/media/sharing.jpg',siteUrl).href
const portraitHints = Object.fromEntries(Object.entries(archive).map(([id,photo])=>[
  id,[artDirection[id].narrow[2],artDirection[id].wide[2],photo.variants.map(({width,avif})=>[width,avif])],
]))
const html = (await readFile(join(project,'index.html'),'utf8'))
  .replaceAll('{{release}}',release)
  .replaceAll('{{siteUrl}}',siteUrl.href)
  .replaceAll('{{shareImage}}',shareImage)
  .replaceAll('{{currentCollection}}',currentCollection)
  .replace('{{portraitHints}}',JSON.stringify(portraitHints))
  .replace('{{entrancePhotoHints}}',JSON.stringify(entrancePhoto))
await writeFile(join(dist,'index.html'),html)
await writeFile(join(dist,'.nojekyll'),'')
const essential = ['museum-entry.js','app.js','registry.js','i18n.js','stage.js','art-direction.js','floor-plan.js','journey.js','audio.js','ticket.js','portraits.js','portrait-view.js','exhibition/shared.js','style.css','tour-routes.js','rooms/draw.js']
const workers = [
  './index.html',
  ...essential.map(path=>`./${release}/src/${path}`),
  ...['fonts/instrument.woff2','fonts/instrument-italic.woff2','media/grain.png','media/mark.png','media/triples-mark.webp',
    ...entrancePhoto.variants.map(([,path])=>path)].map(path=>`./${release}/${path}`),
]
const worker = (await readFile(join(project,'scripts/worker.js'),'utf8'))
  .replaceAll('{{release}}',release).replace('{{core}}',JSON.stringify(workers))
await writeFile(join(dist,'sw.js'),worker)
const fallback = base + '/#/map'
function redirect(url) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="0;url=${url}"><title>THE 24TH ROOM</title><p><a href="${url}">THE 24TH ROOM</a></p></html>`
}
await writeFile(join(dist,'404.html'),redirect(fallback))
for (const room of rooms) {
  const path = join(dist,'room',room.id)
  await mkdir(path,{recursive:true})
  await writeFile(join(path,'index.html'),redirect(`../../#/${room.id}`))
}
console.log(`Built ${rooms.length} rooms with ${Object.keys(archive).length} credited portraits and ${objekt.report.total} Objekt records in ${release}`)
