import { appendFile, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { availableInstagramAsset, instagramAccount, instagramAsset, instagramDay, instagramPermalink, parseInstagram } from '../src/data/instagramSchema.mjs'
import {mergeInstagram192} from '../src/data/socialTags192.ts'
import { syncInstagramHistory, writeInstagramJSON } from './lib/instagram-history.mjs'

const defaultOutput = new URL('../public/data/instagram.json',import.meta.url)
const curatedInput = new URL('../content/instagram-posts.json',import.meta.url)
const maxPosts = 24
const historyPageSize = 100
const baseFields = 'id,caption,media_type,media_url,permalink,timestamp'
const previewFields = baseFields + ',thumbnail_url'
const richFields = previewFields + ',children.limit(20){id,media_type,media_url,thumbnail_url}'
const classify = type => type==='CAROUSEL_ALBUM'?'carousel':type==='VIDEO'?'video':type==='IMAGE'?'image':null
const cursorToken = /^[A-Za-z0-9_+/-]{1,1200}={0,4}$/

function toAsset(row) {
  const kind=classify(row?.media_type)
  if (kind!=='image' && kind!=='video') return null
  const original=instagramAsset(row.media_url)
  const preview=instagramAsset(row.thumbnail_url)
  return preview || original ? { kind,preview,original } : null
}

export function normalizeDiscovery(response, now = new Date(), limit = maxPosts) {
  const account=response?.business_discovery
  if (account?.username?.toLowerCase()!==instagramAccount || !Array.isArray(account.media?.data) ||
      account.media.data.length>limit) throw new Error('DISCOVERY_SHAPE')
  const items=account.media.data.map(row=>{
    const link=instagramPermalink(row?.permalink)
    const kind=classify(row?.media_type)
    const date=typeof row?.timestamp==='string' ? new Date(row.timestamp) : new Date(NaN)
    if (!link || !kind || !Number.isFinite(+date) || +date>+now+3600_000) throw new Error('DISCOVERY_POST')
    const children=Array.isArray(row.children?.data)?row.children.data:[]
    const ids=children.map(c=>c?.id).filter(Boolean)
    const assets=kind==='carousel' && children.length && children.length<=20 && !row.children.paging?.next &&
      new Set(ids).size===ids.length && children.every(child=>toAsset(child))
      ? row.children.data.slice(0,20).map(toAsset).filter(Boolean)
      : [toAsset(kind==='carousel'?{...row,media_type:'IMAGE'}:row)].filter(Boolean)
    return {id:link.id,permalink:link.url,day:instagramDay(date),timestamp:date.toISOString(),kind,source:'meta',
      caption:typeof row.caption==='string'?row.caption.slice(0,4000):'',assets}
  })
  const byId=new Map()
  for(const row of items){
    const prev=byId.get(row.id)
    if(prev&&(prev.permalink!==row.permalink||prev.kind!==row.kind||prev.timestamp!==row.timestamp))
      throw new Error('DISCOVERY_CONFLICT')
    if(!prev||row.assets.length>prev.assets.length)byId.set(row.id,row)
  }
  const unique=[...byId.values()]
  const feed=parseInstagram({schema:1,account:instagramAccount,syncedAt:now.toISOString(),items:unique},limit)
  if (!feed) throw new Error('DISCOVERY_VALIDATION')
  return feed
}

function nearRateLimit(headers){
  try {
    const usage=JSON.parse(headers.get('x-app-usage') || '{}')
    return ['call_count','total_cputime','total_time'].some(key=>typeof usage?.[key]==='number' && usage[key]>=80)
  } catch { return false }
}

export async function fetchDiscoveryPage({token,owner,version='v27.0',fetcher=fetch,now,history=false,expanded=false,after,signal,repairRecent=false,budget}){
  if (!/^\d{5,32}$/.test(owner) || !/^v\d{1,3}\.0$/.test(version) || !token) throw new Error('DISCOVERY_CONFIGURATION')
  if (after!==undefined && !cursorToken.test(after)) throw new Error('DISCOVERY_CURSOR')
  let limit=history?(expanded?40:historyPageSize):maxPosts
  async function request(fields){
    const page=`media.limit(${limit})`+(after?`.after(${after})`:'')
    const url=new URL('https://graph.facebook.com/' + version + '/' + owner)
    url.searchParams.set('fields',`business_discovery.username(${instagramAccount}){username,${page}{${fields}}}`)
    const deadline=AbortSignal.timeout(18_000)
    const response=await fetcher(url,{headers:{authorization:'Bearer '+token,accept:'application/json'},
      signal:signal?AbortSignal.any([signal,deadline]):deadline,redirect:'error'})
    if (Number(response.headers.get('content-length'))>2_000_000) throw new Error('DISCOVERY_SIZE')
    if (!response.ok && [429,500,502,503,504].includes(response.status)) {
      await response.body?.cancel().catch(()=>{})
      return {error:response.status,nearLimit:nearRateLimit(response.headers)}
    }
    const json=await response.json().catch(error=>{
      if(!response.ok)return {error:{code:response.status}}
      throw error
    })
    if (response.ok && !json.error) return {json,nearLimit:nearRateLimit(response.headers)}
    return {error:Number(json?.error?.code)||response.status,nearLimit:nearRateLimit(response.headers)}
  }
  let reduced=false
  let result=await request(history && !expanded?previewFields:richFields)
  if (history && expanded && (result.error===1 || result.error===100)) {
    limit=16
    result=await request(richFields)
    if (result.error===100) { reduced=true;result=await request(previewFields) }
  }
  if (result.error===100) { reduced=true;result=await request(baseFields) }
  if (result.error) throw new Error(result.nearLimit?'META_429':'META_' + result.error)
  // Ask the same account for one smaller projection. Match by parent ID,
  // canonical link and existing child prefix, never by row position.
  const items=result.json?.business_discovery?.media?.data
  const usable=c=>{
    const a=toAsset(c)
    return !!a && !!availableInstagramAsset(a.original,+(now??new Date()))
  }
  const needs=r=>r?.media_type==='CAROUSEL_ALBUM' && r.id && instagramPermalink(r.permalink)
    && (!Array.isArray(r.children?.data)||r.children.data.length<2||r.children.paging?.next||r.children.data.some(c=>!usable(c)))
  if (((history&&expanded)||(repairRecent&&!reduced)) && !result.nearLimit && (!budget||budget.left>0)
      && Array.isArray(items) && items.some(needs)) {
    if(budget)budget.left--
    try{
      const compact=await request('id,permalink,children.limit(20){id,media_type,media_url}')
      if(compact.nearLimit||[4,17,32,613,429,80000,80004].includes(compact.error))result.nearLimit=true
      const account=compact.json?.business_discovery, rows=account?.media?.data
      if(account?.username?.toLowerCase()===instagramAccount&&Array.isArray(rows)&&rows.length<=limit){
        for(const parent of items.filter(needs)){
          const found=rows.filter(r=>r?.id===parent.id)
          if(found.length!==1||instagramPermalink(found[0].permalink)?.url!==instagramPermalink(parent.permalink).url)continue
          const children=found[0].children, data=children?.data, old=parent.children?.data??[]
          if(children?.paging?.next||!Array.isArray(data)||data.length<2||data.length>20||!Array.isArray(old)||
            data.length<old.length||!data.every(c=>c?.id&&usable(c))||new Set(data.map(c=>c.id)).size!==data.length||
            old.some((c,j)=>!c?.id||c.id!==data[j].id||c.media_type!==data[j].media_type))continue
          parent.children={data:data.map((row,i)=>usable(old[i])?old[i]:{...old[i],...row})}
        }
      }
    }catch(e){if(signal?.aborted)throw e}
  }
  const snapshot=normalizeDiscovery(result.json,now,limit)
  const media=result.json.business_discovery.media
  let paging=history?media.paging:undefined
  // A full page without a cursor can be a truncated field expansion. Ask
  // once for just the identifiers and only use its cursor on identical rows.
  const checkEnd=history && expanded && media.data.length===limit
  if (checkEnd && paging?.cursors?.after==null && typeof paging?.next!=='string' && !result.nearLimit) {
    const probe=await request('id,permalink')
    if (probe.error) throw new Error('META_'+probe.error)
    const account=probe.json?.business_discovery
    const rows=account?.media?.data
    if (account?.username?.toLowerCase()!==instagramAccount || !Array.isArray(rows) ||
        rows.length!==media.data.length || rows.some((row,i)=>instagramPermalink(row?.permalink)?.id!==
          instagramPermalink(media.data[i].permalink)?.id || row?.id!==media.data[i].id)) {
      throw new Error('DISCOVERY_PAGE_SHIFT')
    }
    paging=account.media.paging
    result.nearLimit=probe.nearLimit
  }
  // Business Discovery can return just the cursor on a nested media edge.
  // Never follow (or persist) a next URL carrying credentials.
  const next=paging?.cursors?.after
  if ((next!=null || typeof paging?.next==='string') && (typeof next!=='string' || !cursorToken.test(next) || next.includes(token))) {
    throw new Error('DISCOVERY_CURSOR')
  }
  // Pause at the validated cursor once the optional lookups run out. Otherwise
  // the tail of every batch would always miss its chance to repair albums.
  return {snapshot,after:next ?? undefined,nearLimit:result.nearLimit,
    ...(history&&next&&budget?.left===0?{repairBudgetUsed:true}:{}),
    ...(checkEnd&&!next?{unconfirmed:true}:{})}
}

export async function fetchDiscovery(options){
  return (await fetchDiscoveryPage(options)).snapshot
}

const signature = snapshot => JSON.stringify(snapshot.items.map(post=>({
  ...post,assets:post.assets.map(asset=>({...asset,
    preview:asset.preview?.split('?')[0],original:asset.original?.split('?')[0]})),
})))
const hasNewUrls=(next,previous)=>JSON.stringify(next.items)!==JSON.stringify(previous.items)
const stableString = data => JSON.stringify(data,null,2)+'\n'
function renew(previous,next,now){
  if (!previous?.syncedAt || signature(previous)!==signature(next)) return true
  // Signed CDN URLs rotate even when the posts have not changed.
  const expiring=previous.items.some(p=>p.assets.some(a=>[a.original,a.preview].some(u=>u&&!availableInstagramAsset(u,+now+3600_000))))
  return (expiring || +now-Date.parse(previous.syncedAt)>12*3600_000) && hasNewUrls(next,previous)
}

// Only the newest page gets one retry. A history sweep already has a bounded
// page budget and a checkpoint, and resumes on the next scheduled pass.
async function readRecent(options){
  try{return await fetchDiscoveryPage(options)}
  catch(error){
    if(error?.name!=='TimeoutError'&&!(error instanceof TypeError)&&!/^META_(?:2|408|500|502|503|504)$/.test(error?.message))throw error
    await new Promise(resolve=>setTimeout(resolve,350))
    return fetchDiscoveryPage(options)
  }
}

// Keep the latest page and the long scan separate. A valid recent feed can
// coexist with a paused multi-year scan, but is never proof of its completion.
export function instagramStatus220(result,history){
  const recent=result.warning==='DISCOVERY_STALE'?'stale':result.warning?'failed':
    !result.synced?'unconfigured':result.incomplete?'partial':'ok'
  const reasonOf=code=>{
    if(/^(?:META_(?:4|17|32|613|429|80000|80004)|HISTORY_RATE_LIMIT)$/.test(code))return 'rate'
    if(/^(?:META_(?:10|102|190|200|401|403)|DISCOVERY_CONFIGURATION)$/.test(code))return 'auth'
    if(code==='HISTORY_PAGE_BUDGET')return 'history'
    if(code==='HISTORY_MONTH_SIZE')return 'capacity'
    if(/NETWORK|^META_(?:1|2|408|5\d\d)$/.test(code))return 'unavailable'
    return 'invalid'
  }
  if(recent!=='ok')return {recent,status:recent,reason:result.warning?reasonOf(result.warning):recent==='unconfigured'?'disabled':'invalid'}
  if(result.nearLimit)return {recent,status:'partial',reason:'rate'}
  if(history.warning)return {recent,status:'partial',reason:reasonOf(history.warning)}
  if(!history.complete||history.partial>0)return {recent,status:'partial',reason:'history'}
  return {recent,status:'ok',reason:'ok'}
}

export async function syncInstagram({
  output=defaultOutput,curation=curatedInput,token,owner,version,fetcher,now=new Date(),
}={}){
  const archived=parseInstagram(JSON.parse(await readFile(curation,'utf8')))
  if (!archived || archived.syncedAt || archived.items.some(row=>row.source!=='archive')) throw new Error('INVALID_CURATED_POSTS')
  const previous=await readFile(output,'utf8').then(JSON.parse).then(parseInstagram).catch(()=>null)
  let posts=previous?.items.filter(post=>post.source==='meta') ?? []
  let syncedAt=previous?.syncedAt ?? null
  let warning='',nearLimit=false,incomplete=false
  if (token && owner) {
    try {
      const current=await readRecent({token,owner,version,fetcher,now,repairRecent:true})
      const fetched=current.snapshot
      nearLimit=current.nearLimit
      if (!fetched.items.length) throw new Error('EMPTY_DISCOVERY')
      if(posts.length&&fetched.items[0].timestamp<posts[0].timestamp)throw new Error('DISCOVERY_STALE')
      for(const item of fetched.items){
        const prior=posts.find(p=>p.id===item.id)
        if(prior&&(item.kind!==prior.kind||item.permalink!==prior.permalink||item.day!==prior.day))
          throw new Error('DISCOVERY_CONFLICT')
      }
      incomplete=fetched.items.length<posts.length||fetched.items.some(item=>
        item.assets.length<(item.kind==='carousel'?2:1)||
        item.assets.length<(posts.find(p=>p.id===item.id)?.assets.length??0))
      const last=parseInstagram({schema:1,account:instagramAccount,syncedAt,items:posts})
      // A short discovery page can be a partial response. Keep the previous tail up to the normal page size.
      fetched.items=mergeInstagram192(posts,fetched.items,+now).slice(0,maxPosts)
      if (!last || renew(last,fetched,now)){
        posts=fetched.items
        syncedAt=fetched.syncedAt
      }
    } catch(error) {
      const code=error instanceof Error ? error.message : ''
      warning=/^(?:DISCOVERY_[A-Z_]+|META_\d+|EMPTY_DISCOVERY)$/.test(code) ? code : 'NETWORK'
    }
  } else if (owner || token) warning='DISCOVERY_CONFIGURATION'
  const items=[...new Map([...archived.items,...posts].map(post=>[post.id,post])).values()]
  const next=parseInstagram({schema:1,account:instagramAccount,syncedAt,items})
  if (!next) throw new Error('INVALID_INSTAGRAM_SNAPSHOT')
  const changed=!previous || stableString(next)!==stableString(previous)
  if (changed) {
    await writeInstagramJSON(output instanceof URL?fileURLToPath(output):String(output),stableString(next))
  }
  return {changed,warning,count:next.items.length,synced:Boolean(token&&owner&&!warning),...(nearLimit?{nearLimit:true}:{}),...(incomplete?{incomplete:true}:{})}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const options={token:process.env.ARCHIVE_IG_TOKEN,owner:process.env.ARCHIVE_IG_USER_ID,version:process.env.ARCHIVE_IG_GRAPH_VERSION || undefined,now:new Date()}
  const result=await syncInstagram(options)
  const checkedAt=result.synced||result.warning?new Date().toISOString():''
  if (result.warning) console.warn('::warning title=Instagram feed::' + result.warning + ' · previous verified posts retained')
  console.log('Official Instagram records ' + result.count + (result.changed?' · snapshot updated':' · snapshot unchanged'))
  const archiveRun=process.env.SYNC_KIND!=='instagram'
  const recent=parseInstagram(JSON.parse(await readFile(defaultOutput,'utf8')))
  const scope=createHash('sha256').update('expanded-v74:'+(options.owner ?? '')+':'+(options.version ?? 'v27.0')).digest('hex')
  const budget={left:archiveRun?14:6}
  const history=await syncInstagramHistory({recent,scan:result.synced&&!result.nearLimit,repairGaps:true,resumeOnly:!archiveRun,force:process.env.ARCHIVE_REFRESH_HISTORY==='true',
    now:options.now,maxPages:archiveRun?28:12,
    cursorFile:fileURLToPath(new URL('../content/archive-os-instagram-cursor.json',import.meta.url)),scope,
    readPage:({after,signal})=>fetchDiscoveryPage({...options,history:true,expanded:true,after,signal,budget})})
  if (history.warning) console.warn('::warning title=Instagram history::' + history.warning + ' · verified history retained')
  console.log('Instagram history records ' + history.count + (history.complete?' · full scan recorded':' · collecting'))
  const {status,recent:recentStatus,reason}=instagramStatus220(result,history)
  console.log('Instagram check',status,reason,'recent',recentStatus)
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT,'changed='+(result.changed || history.changed)+'\nstatus='+status+'\nchecked_at='+checkedAt+'\nreason='+reason+'\nrecent_status='+recentStatus+'\n')
}
