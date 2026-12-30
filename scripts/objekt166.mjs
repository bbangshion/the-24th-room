import { appendFile,readFile } from 'node:fs/promises'
import { pathToFileURL,fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { objektApi } from '../content/curation.mjs'
import { buildCore, kstDate, makeEras, makeResolver, normalizeObjects, sortNewest } from './lib/records.mjs'
import { atomically,fetchBody } from './lib/network.mjs'

const root=new URL('../',import.meta.url)
const home=fileURLToPath(new URL('public/data/',root))
const text=doc=>JSON.stringify(doc)+'\n'
const slug=/^[a-z0-9][a-z0-9-]{2,112}$/
const reference=r=>Array.isArray(r)&&r.length===3&&typeof r[0]==='string'&&slug.test(r[0])&&['online','offline'].includes(r[1])&&typeof r[2]==='boolean'
function index(rows) {
  const ids=new Set(rows.map(r=>r.id))
  if(ids.size!==rows.length||rows.some(r=>!slug.test(r.id)||!r.season||!r.serial||!r.klass))throw Error('Invalid or duplicate edition')
  return ids
}
export function additions(previous, incoming) {
  const old=index(previous), seasons=new Set(previous.map(x=>x.season))
  index(incoming)
  const fresh=incoming.filter(r=>!old.has(r.id))
  return {fresh, seasons:[...new Set(fresh.filter(r=>!seasons.has(r.season)).map(r=>r.season))].sort()}
}
export function mergeRefs(previous,refs,rows) {
  if(![...previous,...refs].every(reference))throw Error('Bad reference')
  const ids=index(rows)
  const known=new Map(previous.map(r=>[r[0],r]))
  if(known.size!==previous.length||new Set(refs.map(r=>r[0])).size!==refs.length||refs.some(r=>!ids.has(r[0])))throw Error('Bad reference set')
  for(const r of refs)known.set(r[0],r)
  return [...known.values()].sort((a,b)=>a[0].localeCompare(b[0],'en'))
}
async function read(dir,file,fallback){
  try{return JSON.parse(await readFile(join(dir,file+'.json'),'utf8'))}
  catch(e){if(e.code==='ENOENT'&&fallback!==undefined)return fallback;throw e}
}
export async function markEditions(previous,rows,refs,day,dir=home) {
  const {fresh,seasons}=additions(previous,rows)
  const prior=await read(dir,'objekt-reference',[])
  const known=mergeRefs(prior,refs,rows)
  if(known.length>=prior.length&&known.length&&text(known)!==text(prior))
    await atomically(join(dir,'objekt-reference.json'),text(known))
  const earlier=await read(dir,'objekt-changes',null)
  if(!fresh.length&&earlier)return text(known)!==text(prior)
  // First installation records the last issue by publication day. It is not an inferred new mint.
  const newest=rows.reduce((d,r)=>r.date&&r.date<=day&&r.date>d?r.date:d,'')
  const baseline=!previous.length||!fresh.length
  const sameDay=!baseline&&earlier?.schema===1&&earlier.day===day&&!earlier.baseline
  const ids=new Set(rows.map(r=>r.id))
  const keys=[...new Set([...(baseline?rows.filter(r=>r.date===newest):fresh).map(r=>r.id),
    ...(sameDay?earlier.keys.filter(k=>ids.has(k)):[])])].sort()
  if(!keys.length||baseline&&!newest)return text(known)!==text(prior)
  const note={schema:1,day:baseline?newest:day,baseline,
    seasons:baseline?[]:[...new Set([...seasons,...(sameDay?earlier.seasons:[])])].sort(),keys}
  await atomically(join(dir,'objekt-changes.json'),text(note))
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,
    '\n### Objekt\n\n'+(baseline?'최근 발행일 기준 '+keys.length+'개':'새 시즌 '+seasons.length+'개 / 신규 에디션 '+fresh.length+'개')+' / 도감 '+rows.length+'개\n\n')
  return true
}

export async function refreshEditions({dir=home,now=new Date(),load=()=>fetchBody(objektApi,{timeout:14000,limit:32000000,restrict:true})}={}) {
  const [archive,latest,core]=await Promise.all([read(dir,'archive'),read(dir,'latest'),buildCore(root)])
  const day=kstDate(now.toISOString())
  let rows,refs
  try{
    const raw=JSON.parse(await load())
    if(!Array.isArray(raw.collections))throw Error('Bad collection')
    const all=raw.collections.filter(r=>r?.artist==='triples')
    const norm=normalizeObjects({collections:all},makeResolver(core),makeEras(core))
    rows=norm.filter(r=>r.date&&r.date<=day)
    if(norm.length!==all.length||norm.some(r=>!r.date)||rows.length<Math.max(10000,archive.objekts.length*.97)||rows.length>60000)throw Error('Incomplete listing')
    const ids=index(rows)
    const {fresh}=additions(archive.objekts,rows)
    const validImage=url=>url&&/^(?:media\.objekt\.top|imagedelivery\.net|[a-z0-9-]+\.cosmo\.fans)$/.test(new URL(url).hostname)
    if(fresh.some(r=>!r.title||!validImage(r.image)||[r.original,r.back].some(u=>u&&!validImage(u))||!r.source.startsWith('https://objekt.top/')))throw Error('Bad edition')
    refs=all.filter(x=>ids.has(x.slug)).map(x=>[x.slug,x.onOffline,x.hasAudio])
    if(!refs.every(reference)||new Set(refs.map(r=>r[0])).size!==rows.length)throw Error('Incomplete references')
  }catch{
    console.warn('::warning::Objekt 목록을 재확인할 수 없어 기존 도감을 유지합니다')
    return false
  }
  // A fast refresh is additive. The full audit owns corrections, removals and asset validation.
  const {fresh}=additions(archive.objekts,rows)
  const merged=[...archive.objekts,...fresh].sort(sortNewest)
  if(fresh.length){
    if(latest.totals.objekts!==archive.objekts.length)throw Error('Archive totals conflict')
    await atomically(join(dir,'archive.json'),text({...archive,objekts:merged}))
    await atomically(join(dir,'latest.json'),text({...latest,totals:{...latest.totals,objekts:merged.length}}))
  }
  const changed=await markEditions(archive.objekts,merged,refs,day,dir)
  console.log('Objekt checked',rows.length,'added',fresh.length,'retained',merged.length)
  return changed || !!fresh.length
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const changed=await refreshEditions(process.argv.includes('--staged')?
    {load:()=>readFile(join(process.env.RUNNER_TEMP,'editions166.json'))}:{})
  if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,'changed='+changed+'\n')
}
