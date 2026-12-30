import { appendFile, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { availableInstagramAsset, instagramAccount, instagramAsset, instagramDay, instagramPermalink, parseInstagram } from '../src/data/instagramSchema.mjs'
import { keepInstagramAssets, syncInstagramHistory, writeInstagramJSON } from './lib/instagram-history.mjs'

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
    const assets=kind==='carousel' && Array.isArray(row.children?.data) && row.children.data.length && row.children.data.every(child=>toAsset(child))
      ? row.children.data.slice(0,20).map(toAsset).filter(Boolean)
      : [toAsset(kind==='carousel'?{...row,media_type:'IMAGE'}:row)].filter(Boolean)
    return {id:link.id,permalink:link.url,day:instagramDay(date),timestamp:date.toISOString(),kind,source:'meta',
      caption:typeof row.caption==='string'?row.caption.slice(0,4000):'',assets}
  })
  const unique=[...new Map(items.map(row=>[row.id,row])).values()]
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

export async function fetchDiscoveryPage({token,owner,version='v27.0',fetcher=fetch,now,history=false,expanded=false,after,signal}){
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
    const json=await response.json()
    if (response.ok && !json.error) return {json,nearLimit:nearRateLimit(response.headers)}
    return {error:Number(json?.error?.code)||response.status}
  }
  let result=await request(history && !expanded?previewFields:richFields)
  if (history && expanded && (result.error===1 || result.error===100)) {
    limit=16
    result=await request(richFields)
    if (result.error===100) result=await request(previewFields)
  }
  if (result.error===100) result=await request(baseFields)
  if (result.error) throw new Error('META_' + result.error)
  // When a large expansion only returns covers, retry with a compact projection once.
  // Keep the original cursor. A shifted page or a rate limit cannot overwrite good items.
  const items=result.json?.business_discovery?.media?.data
  if (history && expanded && !result.nearLimit && Array.isArray(items) &&
       items.some(r=>r?.media_type==='CAROUSEL_ALBUM'&&(!r.children?.data?.length||r.children.data.some(child=>!toAsset(child))))){
    try{
      const compact=await request('id,permalink,children.limit(20){id,media_type,media_url}')
      if([4,17,32,613,429,80000,80004].includes(compact.error))result.nearLimit=true
      const account=compact.json?.business_discovery, rows=account?.media?.data
      if(compact.nearLimit)result.nearLimit=true
      if(account?.username?.toLowerCase()===instagramAccount && Array.isArray(rows) && rows.length===items.length &&
         rows.every((r,i)=>r?.id && items[i]?.id===r.id && items[i].permalink===r.permalink)){
        rows.forEach((r,i)=>{
          const data=r.children?.data, current=items[i].children?.data
          if(items[i].media_type==='CAROUSEL_ALBUM' && Array.isArray(data) && data.length>=2 && data.length<=20 &&
             data.every(c=>toAsset(c)) && (!current?.length || current.length===data.length&&
             data.every((c,j)=>!!c.id&&c.id===current[j].id))){
            items[i].children={data:data.map((c,j)=>toAsset(current?.[j])?current[j]:c)}
          }
        })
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
  return {snapshot,after:next ?? undefined,nearLimit:result.nearLimit,...(checkEnd&&!next?{unconfirmed:true}:{})}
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

export async function syncInstagram({
  output=defaultOutput,curation=curatedInput,token,owner,version,fetcher,now=new Date(),
}={}){
  const archived=parseInstagram(JSON.parse(await readFile(curation,'utf8')))
  if (!archived || archived.syncedAt || archived.items.some(row=>row.source!=='archive')) throw new Error('INVALID_CURATED_POSTS')
  const previous=await readFile(output,'utf8').then(JSON.parse).then(parseInstagram).catch(()=>null)
  let posts=previous?.items.filter(post=>post.source==='meta') ?? []
  let syncedAt=previous?.syncedAt ?? null
  let warning=''
  if (token && owner) {
    try {
      const fetched=await fetchDiscovery({token,owner,version,fetcher,now})
      if (!fetched.items.length && posts.length) throw new Error('EMPTY_DISCOVERY')
      const last=parseInstagram({schema:1,account:instagramAccount,syncedAt,items:posts})
      const prior=new Map(posts.map(p=>[p.id,p]))
      fetched.items=fetched.items.map(post=>keepInstagramAssets(prior.get(post.id),post,now))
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
  return {changed,warning,count:next.items.length,synced:Boolean(token&&owner&&!warning)}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const options={token:process.env.ARCHIVE_IG_TOKEN,owner:process.env.ARCHIVE_IG_USER_ID,version:process.env.ARCHIVE_IG_GRAPH_VERSION || undefined,now:new Date()}
  const result=await syncInstagram(options)
  if (result.warning) console.warn('::warning title=Instagram feed::' + result.warning + ' · previous verified posts retained')
  console.log('Official Instagram records ' + result.count + (result.changed?' · snapshot updated':' · snapshot unchanged'))
  const archiveRun=process.env.SYNC_KIND!=='instagram'
  const recent=parseInstagram(JSON.parse(await readFile(defaultOutput,'utf8')))
  const scope=createHash('sha256').update('expanded-v74:'+(options.owner ?? '')+':'+(options.version ?? 'v27.0')).digest('hex')
  const history=await syncInstagramHistory({recent,scan:result.synced,resumeOnly:!archiveRun,force:process.env.ARCHIVE_REFRESH_HISTORY==='true',
    now:options.now,maxPages:archiveRun?44:20,
    cursorFile:fileURLToPath(new URL('../content/archive-os-instagram-cursor.json',import.meta.url)),scope,
    readPage:({after,signal})=>fetchDiscoveryPage({...options,history:true,expanded:true,after,signal})})
  if (history.warning) console.warn('::warning title=Instagram history::' + history.warning + ' · verified history retained')
  console.log('Instagram history records ' + history.count + (history.complete?' · full scan recorded':' · collecting'))
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT,'changed='+(result.changed || history.changed)+'\n')
}
