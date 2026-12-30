import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { availableInstagramAsset, instagramAccount, parseInstagramHistory, parseInstagramMonth } from '../../src/data/instagramSchema.mjs'

const defaultFolder = fileURLToPath(new URL('../../public/data/instagram-history/',import.meta.url))
const refreshInterval = 12*3600_000
const emptyHistory = {schema:1,account:instagramAccount,completedAt:null,months:[]}
const serialize = record => JSON.stringify(record)+'\n'
const same = (first,second) => JSON.stringify(first)===JSON.stringify(second)
const validCursor = value => typeof value==='string' && /^[A-Za-z0-9_+/-]{1,1200}={0,4}$/.test(value)

export async function writeInstagramJSON(path,contents) {
  const temporary=path+'.new'
  await writeFile(temporary,contents,{mode:0o644})
  await rename(temporary,path)
}

// A query with missing children is a reduced projection, not a deletion.
export function keepInstagramAssets(existing,post,now) {
  if (!existing || existing.source!==post.source || existing.kind!==post.kind) return post
  if (!post.assets.length) return {...post,assets:existing.assets}
  if (post.kind==='carousel' && post.assets.length<existing.assets.length && post.assets.length!==1) return {...post,assets:existing.assets}
  const assets=post.assets.map((next,i)=>{
    const old=existing.assets[i]
    if (!old || old.kind!==next.kind) return next
    const prefer=(fresh,last)=>availableInstagramAsset(fresh,+now) ?? availableInstagramAsset(last,+now) ?? fresh ?? last
    return {kind:next.kind,preview:prefer(next.preview,old.preview),original:prefer(next.original,old.original)}
  })
  if (post.kind==='carousel' && assets.length===1) assets.push(...existing.assets.slice(1))
  return {...post,assets}
}

async function collect(readPage,maxPages,start) {
  const items=new Map()
  const cursors=new Set(start?.recent ?? [])
  const signal=AbortSignal.timeout(8*60_000)
  let after=start?.after
  const checkpoint=()=>after ? {after,recent:[...cursors].slice(-24),seen:Boolean(start?.seen||items.size)} : null
  for (let page=0;page<maxPages;page++) {
    try {
      const next=await readPage({after,signal})
      for (const post of next.snapshot.items) items.set(post.id,post)
      if (next.unconfirmed) return {items,complete:false,warning:'DISCOVERY_END_UNCONFIRMED',checkpoint:null}
      if (!next.after) return {items,complete:true,warning:'',checkpoint:null}
      if (!validCursor(next.after) || cursors.has(next.after)) return {items,complete:false,warning:'HISTORY_CURSOR_REPEATED',checkpoint:null}
      cursors.add(next.after)
      after=next.after
      if (next.nearLimit) return {items,complete:false,warning:'HISTORY_RATE_LIMIT',checkpoint:checkpoint()}
      if (next.repairBudgetUsed) return {items,complete:false,warning:'HISTORY_PAGE_BUDGET',checkpoint:checkpoint()}
    } catch (error) {
      const message=error instanceof Error ? error.message : ''
      const warning=/^(?:DISCOVERY_[A-Z_]+|META_\d+)$/.test(message)?message:'HISTORY_NETWORK'
      return {items,complete:false,warning,checkpoint:warning==='META_100'?null:checkpoint()}
    }
  }
  return {items,complete:false,warning:'HISTORY_PAGE_BUDGET',checkpoint:checkpoint()}
}

export async function syncInstagramHistory({folder=defaultFolder,recent,scan=false,resumeOnly=false,force=false,readPage,now=new Date(),maxPages=120,cursorFile,scope,repairGaps=false}={}) {
  const indexPath=join(folder,'index.json')
  const before=parseInstagramHistory(await readFile(indexPath,'utf8').then(JSON.parse).catch(error=>{
    if(error.code==='ENOENT') return emptyHistory
    throw error
  }))
  if (!before) throw new Error('INVALID_INSTAGRAM_HISTORY_INDEX')
  const rawCursor=cursorFile&&scan?await readFile(cursorFile,'utf8').then(JSON.parse).catch(()=>null):null
  const cursor=rawCursor?.scope===scope && validCursor(rawCursor?.after) && Array.isArray(rawCursor.recent) && rawCursor.recent.length<=24 &&
    rawCursor.recent.every(validCursor) && Number.isFinite(Date.parse(rawCursor.startedAt)) &&
    +now-Date.parse(rawCursor.startedAt)<7*refreshInterval ? rawCursor : null
  const due=scan && (cursor || !resumeOnly && (force || !before.completedAt || +now-Date.parse(before.completedAt)>=refreshInterval))
  const count=before.months.reduce((sum,entry)=>sum+entry.count,0)
  const retain=warning=>({changed:false,warning,count,complete:Boolean(before.completedAt)})
  if (!due && !recent && !(repairGaps && scan)) return retain('')

  const previous=new Map()
  const incomplete=new Set()
  const merged=new Map()
  const months=await Promise.all(before.months.map(async entry=>{
    const month=parseInstagramMonth(JSON.parse(await readFile(join(folder,entry.month+'.json'),'utf8')))
    if (!month || month.month!==entry.month || month.items.length!==entry.count) throw new Error('INVALID_INSTAGRAM_HISTORY_MONTH')
    return month
  }))
  for (const month of months) {
    previous.set(month.month,month)
    for (const post of month.items) {
      if (merged.has(post.id)) throw new Error('DUPLICATE_INSTAGRAM_HISTORY_POST')
      merged.set(post.id,post)
      if(post.source==='meta'&&post.kind==='carousel'&&post.assets.length<2)incomplete.add(post.id)
    }
  }

  // A completed page walk can still contain cover-only albums. Use the
  // existing cursor and API budget; never start an independent crawl.
  const gaps=repairGaps && scan && !cursor && !!before.completedAt &&
    +now-Date.parse(before.completedAt)>=6*3600_000 &&
    incomplete.size>0
  const sweep=(due||gaps) ? await collect(readPage,maxPages,cursor) : null
  const emptySweep=sweep?.complete && !sweep.items.size && !cursor?.seen && merged.size>0
  const scannedMonths=new Set()
  for (const [id,post] of sweep?.items ?? []) {
    merged.set(id,keepInstagramAssets(merged.get(id),post,now))
    scannedMonths.add(post.day.slice(0,7))
  }
  const recentMonths=new Set()
  for (const post of recent?.items ?? []) {
    if (!merged.has(post.id) || post.source==='meta' && !sweep?.items.has(post.id) ||
      post.source==='meta' && post.kind==='carousel' && post.assets.length>merged.get(post.id).assets.length) merged.set(post.id,keepInstagramAssets(merged.get(post.id),post,now))
    if (post.source==='meta') recentMonths.add(post.day.slice(0,7))
  }

  const fixed=[...incomplete].filter(id=>(merged.get(id)?.assets.length??0)>1).length
  const partitions=new Map()
  for (const post of merged.values()) {
    const month=post.day.slice(0,7)
    if (!partitions.has(month)) partitions.set(month,[])
    partitions.get(month).push(post)
  }
  const sets=[...merged.values()].filter(p=>p.kind==='carousel')
  const partial=sets.filter(p=>p.assets.length<2).length
  if(process.env.GITHUB_STEP_SUMMARY) {
    const {appendFile}=await import('node:fs/promises')
    await appendFile(process.env.GITHUB_STEP_SUMMARY,'### Instagram\n\n기록 '+merged.size+' / 캐러셀 '+sets.length+' / 여러 장 확인 '+(sets.length-partial)+' / 이번에 복원 '+fixed+' / 원문 확인 필요 '+partial+'\n\n')
  }
  const stamp=now.toISOString()
  const updates=[]
  const unfinished=sweep?.checkpoint || sweep?.warning==='DISCOVERY_END_UNCONFIRMED'
  const completedAt=sweep?.complete && !emptySweep?stamp:unfinished?null:before.completedAt
  const index={...emptyHistory,completedAt,months:[]}
  for (const [month,items] of partitions) {
    const syncedAt=scannedMonths.has(month)?stamp:recentMonths.has(month)?recent.syncedAt:previous.get(month)?.syncedAt ?? null
    const snapshot=parseInstagramMonth({schema:1,account:instagramAccount,month,syncedAt,items})
    if (!snapshot) return retain('INVALID_INSTAGRAM_HISTORY_OUTPUT')
    index.months.push({month,count:snapshot.items.length})
    if (!same(previous.get(month)?.items,snapshot.items)) {
      const contents=serialize(snapshot)
      if (Buffer.byteLength(contents)>8_000_000) return retain('HISTORY_MONTH_SIZE')
      updates.push([join(folder,month+'.json'),contents])
    }
  }
  const validated=parseInstagramHistory(index)
  if (!validated) return retain('INVALID_INSTAGRAM_HISTORY_OUTPUT')
  const changed=updates.length>0 || !same(before,validated)
  if (changed) {
    await mkdir(folder,{recursive:true})
    for (const [path,json] of updates) await writeInstagramJSON(path,json)
    await writeInstagramJSON(indexPath,serialize(validated))
    for (const month of previous.keys()) if (!partitions.has(month)) await rm(join(folder,month+'.json'),{force:true})
  }
  if (cursorFile && sweep) {
    if (sweep.checkpoint) {
      await mkdir(dirname(cursorFile),{recursive:true})
      await writeInstagramJSON(cursorFile,serialize({...sweep.checkpoint,scope,startedAt:cursor?.startedAt ?? stamp}))
    } else await rm(cursorFile,{force:true})
  }
  // Empty or overlapping pages can still advance the next scheduled scan.
  const advanced=!!(cursorFile && sweep && (sweep.checkpoint?.after??null)!==(rawCursor?.after??null))
  return {changed:changed||advanced,...(repairGaps?{repaired:fixed,partial}:{}),warning:emptySweep?'HISTORY_EMPTY_SWEEP':sweep?.warning ?? '',count:merged.size,complete:Boolean(validated.completedAt)}
}
