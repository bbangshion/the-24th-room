import { appendFile, readFile, rename, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { instagramAccount, instagramAsset, instagramDay, instagramPermalink, parseInstagram } from '../src/data/instagramSchema.mjs'

const defaultOutput = new URL('../public/data/instagram.json',import.meta.url)
const curatedInput = new URL('../content/instagram-posts.json',import.meta.url)
const maxPosts = 24
const baseFields = 'id,caption,media_type,media_url,permalink,timestamp'
const richFields = baseFields + ',thumbnail_url,children.limit(20){id,media_type,media_url,thumbnail_url}'
const classify = type => type==='CAROUSEL_ALBUM'?'carousel':type==='VIDEO'?'video':type==='IMAGE'?'image':null

function toAsset(row) {
  const kind=classify(row?.media_type)
  if (kind!=='image' && kind!=='video') return null
  const original=instagramAsset(row.media_url)
  const preview=instagramAsset(row.thumbnail_url)
  return preview || original ? { kind,preview,original } : null
}

export function normalizeDiscovery(response, now = new Date()) {
  const account=response?.business_discovery
  if (account?.username?.toLowerCase()!==instagramAccount || !Array.isArray(account.media?.data) ||
      account.media.data.length>maxPosts) throw new Error('DISCOVERY_SHAPE')
  const items=account.media.data.map(row=>{
    const link=instagramPermalink(row?.permalink)
    const kind=classify(row?.media_type)
    const date=typeof row?.timestamp==='string' ? new Date(row.timestamp) : new Date(NaN)
    if (!link || !kind || !Number.isFinite(+date) || +date>+now+3600_000) throw new Error('DISCOVERY_POST')
    const assets=kind==='carousel' && Array.isArray(row.children?.data)
      ? row.children.data.slice(0,20).map(toAsset).filter(Boolean)
      : [toAsset(kind==='carousel'?{...row,media_type:'IMAGE'}:row)].filter(Boolean)
    return {id:link.id,permalink:link.url,day:instagramDay(date),timestamp:date.toISOString(),kind,source:'meta',
      caption:typeof row.caption==='string'?row.caption.slice(0,4000):'',assets}
  })
  const unique=[...new Map(items.map(row=>[row.id,row])).values()]
  const feed=parseInstagram({schema:1,account:instagramAccount,syncedAt:now.toISOString(),items:unique})
  if (!feed) throw new Error('DISCOVERY_VALIDATION')
  return feed
}

export async function fetchDiscovery({token,owner,version='v27.0',fetcher=fetch,now}){
  if (!/^\d{5,32}$/.test(owner) || !/^v\d{1,3}\.0$/.test(version) || !token) throw new Error('DISCOVERY_CONFIGURATION')
  async function request(fields){
    const url=new URL('https://graph.facebook.com/' + version + '/' + owner)
    url.searchParams.set('fields','business_discovery.username(' + instagramAccount + '){username,media.limit('
      + maxPosts + '){' + fields + '}}')
    const response=await fetcher(url,{headers:{authorization:'Bearer '+token,accept:'application/json'},
      signal:AbortSignal.timeout(18_000),redirect:'error'})
    if (Number(response.headers.get('content-length'))>2_000_000) throw new Error('DISCOVERY_SIZE')
    const json=await response.json()
    if (response.ok && !json.error) return {json}
    return {error:Number(json?.error?.code)||response.status}
  }
  let result=await request(richFields)
  if (result.error===100) result=await request(baseFields)
  if (result.error) throw new Error('META_' + result.error)
  return normalizeDiscovery(result.json,now)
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
  return +now-Date.parse(previous.syncedAt)>12*3600_000 && hasNewUrls(next,previous)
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
      if (!last || renew(last,fetched,now)){
        posts=fetched.items
        syncedAt=fetched.syncedAt
      }
    } catch(error) {
      const code=error instanceof Error ? error.message : ''
      warning=/^(?:DISCOVERY_[A-Z]+|META_\d+|EMPTY_DISCOVERY)$/.test(code) ? code : 'NETWORK'
    }
  } else if (owner || token) warning='DISCOVERY_CONFIGURATION'
  const items=[...new Map([...archived.items,...posts].map(post=>[post.id,post])).values()]
  const next=parseInstagram({schema:1,account:instagramAccount,syncedAt,items})
  if (!next) throw new Error('INVALID_INSTAGRAM_SNAPSHOT')
  const changed=!previous || stableString(next)!==stableString(previous)
  if (changed) {
    const file=output instanceof URL?output.pathname:String(output)
    const temporary=file+'.new'
    await writeFile(temporary,stableString(next),{mode:0o644})
    await rename(temporary,output)
  }
  return {changed,warning,count:next.items.length,synced:Boolean(token&&owner&&!warning)}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const result=await syncInstagram({token:process.env.ARCHIVE_IG_TOKEN,owner:process.env.ARCHIVE_IG_USER_ID,version:process.env.ARCHIVE_IG_GRAPH_VERSION || undefined})
  if (result.warning) console.warn('::warning title=Instagram feed::' + result.warning + ' · previous verified posts retained')
  console.log('Official Instagram records ' + result.count + (result.changed?' · snapshot updated':' · snapshot unchanged'))
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT,'changed='+result.changed+'\n')
}
