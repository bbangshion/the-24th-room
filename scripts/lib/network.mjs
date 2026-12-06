import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { hash, local } from './records.mjs'

const knownHosts = [
  'www.youtube.com','i.ytimg.com','img.youtube.com','www.youtube-nocookie.com',
  'objekt.top','media.objekt.top','resources.cosmo.fans','raw.githubusercontent.com','bbangshion.github.io',
  'www.triples-official.jp','www.sonymusic.co.jp','www.ticketlink.co.kr','hellolive.tv',
  'linktr.ee','www.asiaartistawards.com','program.kbs.co.kr','world.kbs.co.kr','www.etnews.com',
  'sports.khan.co.kr','commons.wikimedia.org','upload.wikimedia.org','music.apple.com','www.melon.com',
  'apollo.cafe','namu.moe','www.namu.moe','x.com','www.instagram.com','triples.fandom.com','static.wikia.nocookie.net','triplesfans.com','www.sina.cn',
]
export const canFetch = href => {
  try {
    const parsed=new URL(href)
    return parsed.protocol==='https:' && knownHosts.includes(parsed.hostname) && !parsed.username && !parsed.password && !parsed.port
  } catch { return false }
}

export async function mapLimit(items, limit, fn) {
  let cursor=0
  const values=new Array(items.length)
  await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{
    while (cursor<items.length) {
      const index=cursor++
      values[index]=await fn(items[index],index)
    }
  }))
  return values
}

export async function request(url, options={}) {
  let href=url
  for (let attempt=0;attempt<5;attempt++) {
    if (options.restrict && !canFetch(href)) throw new Error('Unrecognized network source')
    const response=await fetch(href, { method:options.method || 'GET',redirect:'manual',
      headers:{'User-Agent':'24th-Room-Archive/1.0 (public catalog metadata)',...options.headers},
      signal:AbortSignal.timeout(options.timeout || 16000) })
    if (![301,302,303,307,308].includes(response.status)) return response
    const location=response.headers.get('location')
    await response.body?.cancel()
    if (!location) throw new Error('Redirect has no destination')
    href=new URL(location,href).href
  }
  throw new Error('Too many redirects')
}

export async function bytes(response, limit) {
  const announced=Number(response.headers.get('content-length'))
  if (announced>limit) { await response.body?.cancel(); throw new Error('Response exceeds size limit') }
  const reader=response.body?.getReader()
  if (!reader) return Buffer.alloc(0)
  const parts=[]
  let size=0
  try {
    for (;;) {
      const {done,value}=await reader.read()
      if (done) return Buffer.concat(parts,size)
      size+=value.length
      if (size>limit) { await reader.cancel(); throw new Error('Response exceeds size limit') }
      parts.push(value)
    }
  } finally { reader.releaseLock() }
}

export async function fetchBody(url, options={}) {
  let recent
  for (let attempt=0;attempt<2;attempt++) {
    try {
      const response=await request(url,options)
      if (!response.ok) {await response.body?.cancel(); throw new Error(`HTTP ${response.status}`)}
      return await bytes(response, options.limit || 22_000_000)
    } catch (error) { recent=error }
  }
  throw recent
}

export async function atomically(path, content) {
  await mkdir(dirname(path),{recursive:true})
  const old=await readFile(path).catch(()=>null)
  const data=Buffer.isBuffer(content)?content:Buffer.from(content)
  if (old?.equals(data)) return false
  const draft=`${path}.${randomUUID()}.tmp`
  await writeFile(draft,data)
  await rename(draft,path)
  return true
}

async function probe(href, image) {
  try {
    let response=await request(href,{method:'HEAD',restrict:true,timeout:6500})
    if ([403,404,405,410,501].includes(response.status) || (image && !response.headers.has('content-type'))) {
      await response.body?.cancel()
      response=await request(href,{headers:image?{Range:'bytes=0-1023'}:undefined,restrict:true,timeout:6500})
    }
    const type=response.headers.get('content-type') || ''
    const status=response.status
    await response.body?.cancel()
    if ([404,410].includes(status)) return 'missing'
    if (status>=200 && status<300 && (!image || /^image\//i.test(type))) return 'ok'
    return 'unverified'
  } catch { return 'unverified' }
}

export async function auditMedia({entries,previous={},known=new Set(),limit=180,rotation=0}) {
  const targets=new Map()
  for (const {href,image=false,preferred=false} of entries) {
    if (canFetch(href)) targets.set(href,{href,image,preferred:preferred || targets.get(href)?.preferred})
  }
  const missing=[...targets.values()].filter(x=>previous[hash(x.href)]?.state==='missing')
  const isFresh=x=>x.preferred || (!known.has(x.href) && !previous[hash(x.href)])
  const fresh=[...missing,...[...targets.values()].filter(x=>previous[hash(x.href)]?.state!=='missing' && isFresh(x))]
  const recurring=[...targets.values()].filter(x=>!isFresh(x) && previous[hash(x.href)]?.state!=='missing')
  const priority=fresh.slice(0,Math.floor(limit/3))
  const windowSize=Math.min(Math.max(0,limit-priority.length),recurring.length)
  const recurringWindow=Array.from({length:windowSize},(_,i)=>recurring[(rotation+i)%recurring.length])
  const picked=[...priority,...recurringWindow,...fresh.slice(priority.length,priority.length+Math.max(0,limit-priority.length-windowSize))]
  const history=Object.fromEntries(Object.entries(previous).filter(([,value])=>targets.has(value.href)))
  const results=await mapLimit(picked,12,async target=>({ ...target, state:await probe(target.href,target.image) }))
  for (const {href,state} of results) {
    const prior=previous[hash(href)]
    if (state==='unverified' && prior?.state==='missing') continue
    history[hash(href)]={href,state,misses:state==='missing'?(prior?.misses || 0)+1:0}
  }
  return {history,rotation:recurring.length?(rotation+windowSize)%recurring.length:0,
    checked:results.length,unverified:results.filter(r=>r.state==='unverified').length,
    broken:new Set(Object.values(history).filter(row=>row.misses>=2).map(row=>row.href))}
}

export async function optimize(row, root, old) {
  const source=row.original || row.image
  if (!row.optimize || !canFetch(source)) return row
  try {
    const buffer=await fetchBody(source,{limit:12_000_000,restrict:true,timeout:16000})
    const input=sharp(buffer,{limitInputPixels:40_000_000,failOn:'error',pages:1}).autoOrient()
    const [thumbnail,large]=await Promise.all([384,960].map(width=>input.clone().resize({width,withoutEnlargement:true}).webp({quality:82,effort:4}).toBuffer()))
    const short=hash(buffer)
    const thumbPath=`media/cache/${row.id}-${short}-384.webp`
    const largePath=`media/cache/${row.id}-${short}-960.webp`
    await Promise.all([atomically(resolve(root,'public',thumbPath),thumbnail),atomically(resolve(root,'public',largePath),large)])
    return {...row,image:thumbPath,high:largePath}
  } catch {
    if (old?.original===source && local(old.image)) return {...row,image:old.image,high:old.high}
    return row
  }
}
