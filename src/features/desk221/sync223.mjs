import {readFile, writeFile, rename, mkdir, appendFile} from 'node:fs/promises'
import {dirname, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {roles223} from './roles223.mjs'

const playlist = 'PLNvNnMPXeHEDrG9RFLGoyNcDnXBsqLS2V'
const owner = 'UC5CR5fN2QtsKMnGXqr0UgVA'
const atomURL = 'https://www.youtube.com/feeds/videos.xml?playlist_id=' + playlist
const apiURL = 'https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails,status&maxResults=50&playlistId=' + playlist
const target = fileURLToPath(new URL('../../../public/data/cosmo-replay223.json', import.meta.url))
const maxBytes = 2_000_000

function iso(stamp, now){
  if(typeof stamp !== 'string' || !/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(stamp)) return ''
  const t = Date.parse(stamp)
  if(!Number.isFinite(t) || t > now) return ''
  const result = new Date(t).toISOString()
  return result.slice(0,19) === stamp.slice(0,19) ? result : ''
}

function row(id, title, date, description, now){
  if(typeof id !== 'string' || !/^[\w-]{11}$/.test(id)) return null
  const publishedAt = iso(date, now)
  if(!publishedAt || typeof title !== 'string' || !title.trim() || title.length>300 || /^(?:private video|deleted video)$/i.test(title.trim())) return null
  title = title.trim()
  const {hosts, guests, voices, day, label, joined=[]} = roles223(title, typeof description === 'string' ? description.slice(0,10000) : '')
  if(!hosts.length && !guests.length && !voices.length) return null
  return {id,title,publishedAt,hosts,guests,voices,day,label,joined}
}

function unique(rows) {
  const seen = new Set()
  return rows.filter(r => r && !seen.has(r.id) && seen.add(r.id)).slice(0,50)
}

export function api223(data, now = Date.now()){
  if(!Array.isArray(data?.items) || data.items.length > 50) return []
  return unique(data.items.map(item => {
    const s = item?.snippet, c = item?.contentDetails
    if(!s || !c || s.playlistId !== playlist || s.channelId !== owner || s.videoOwnerChannelId !== owner ||
        item.status?.privacyStatus !== 'public' || s.resourceId?.videoId !== c.videoId) return null
    return row(c.videoId, s.title, c.videoPublishedAt, s.description, now)
  }))
}

// Only the plain-text fields of YouTube's Atom feed. Never resolve declared entities.
const entities = {amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'}
function field(block, tag){
  const start = '<'+tag+'>', i = block.indexOf(start)
  if(i<0) return ''
  const j = block.indexOf('</'+tag+'>',i+start.length)
  if(j<0) return ''
  const raw = block.slice(i+start.length,j)
  if(raw.includes('<')) return ''
  return raw.replace(/&(amp|quot|apos|lt|gt|#\d{1,7}|#x[\da-fA-F]{1,6});/g,(_,k)=>{
    if(k[0] !== '#') return entities[k]
    const n = k.startsWith('#x') ? parseInt(k.slice(2),16) : Number(k.slice(1))
    return n > 0 && n <= 0x10ffff && !(n>=0xd800 && n<=0xdfff) ? String.fromCodePoint(n) : ''
  }).trim()
}

export function atom223(xml, now = Date.now()){
  if(typeof xml !== 'string' || xml.length > maxBytes || !xml.includes('<feed ') ||
      !xml.trimEnd().endsWith('</feed>') || /<!DOCTYPE|<!ENTITY|<!--/i.test(xml)) return []
  const [head, ...entries] = xml.split('<entry>')
  if(field(head,'yt:playlistId') !== playlist || field(head,'yt:channelId') !== owner ||
      entries.length > 50 || entries.some(e=>!e.includes('</entry>'))) return []
  return unique(entries.map(part=>{
    const entry = part.slice(0,part.indexOf('</entry>'))
    if(field(entry,'yt:channelId') !== owner) return null
    return row(field(entry,'yt:videoId'), field(entry,'title'), field(entry,'published'), field(entry,'media:description'), now)
  }))
}

async function request(fetcher, url, headers){
  const res = await fetcher(url,{headers,signal:AbortSignal.timeout(9000),redirect:'error'})
  if(!res.ok || Number(res.headers.get('content-length'))>maxBytes) throw Error('playlist unavailable')
  const parts = []
  let bytes = 0
  for await(const chunk of res.body){
    bytes += chunk.byteLength
    if(bytes > maxBytes) throw Error('playlist too large')
    parts.push(chunk)
  }
  return Buffer.concat(parts).toString('utf8')
}

function validPrior(item, now, before){
  if(!item || !iso(item.publishedAt,now) || Date.parse(item.publishedAt) >= before ||
      Date.parse(item.publishedAt) < now - 30*86400000 || typeof item.title !== 'string' || !item.title.trim() || item.title.length>300 ||
      typeof item.id !== 'string' || !/^[\w-]{11}$/.test(item.id) || typeof item.day !== 'string' || typeof item.label !== 'string') return false
  if(!Array.isArray(item.joined) || !Array.isArray(item.guests) || !item.joined.every(id=>item.guests.includes(id)))return false
  return ['hosts','guests','voices'].every(k=> Array.isArray(item[k]) && item[k].length <= 24 &&
    item[k].every(id=>typeof id==='string' && /^S(?:0[1-9]|1\d|2[0-4])$/.test(id)))
}

export async function sync223({file=target, key=process.env.ARCHIVE_YOUTUBE_API_KEY?.trim(), fetcher=fetch, now=Date.now()}={}){
  let previous
  try {previous=JSON.parse(await readFile(file,'utf8'))} catch {}
  const prior = previous?.schema===1 && previous.playlist===playlist && Array.isArray(previous.items) ? previous.items : []
  let source='api', items=[]
  if(key){
    try { items=api223(JSON.parse(await request(fetcher,apiURL,{'X-Goog-Api-Key':key})),now) } catch {}
  }
  if(!items.length){
    source='atom'
    try {items=atom223(await request(fetcher,atomURL,{}),now)} catch {}
    if(!items.length) return {changed:false,source:'unavailable',count:prior.length}
    // The feed usually covers only 15 uploads. Replace its complete time window
    // (including removals), retaining only recent older records from prior runs.
    const before = Math.min(...items.map(r=>Date.parse(r.publishedAt)))
    items = unique([...items,...prior.filter(r=>validPrior(r,now,before)).map(({id,title,publishedAt,hosts,guests,voices,day,label,joined})=>
      ({id,title,publishedAt,hosts,guests,voices,day,label,joined}))])
  }
  const changed = JSON.stringify(prior)!==JSON.stringify(items) || !iso(previous?.updatedAt,now)
  if(changed){
    await mkdir(dirname(file),{recursive:true})
    const temp = file+'.tmp-'+process.pid
    await writeFile(temp, JSON.stringify({schema:1,playlist,updatedAt:new Date(now).toISOString(),items})+'\n',{flag:'wx'})
    await rename(temp,file)
  }
  return {changed,source,count:items.length}
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {changed,source,count}=await sync223()
  if(process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT,'changed='+changed+'\n')
  if(source==='unavailable') console.warn('::warning::COSMO replay source unavailable. Keeping the last good snapshot.')
  console.log('COSMO replay',source,'items',count,'changed',changed)
}
