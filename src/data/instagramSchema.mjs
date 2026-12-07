export const instagramAccount = 'triplescosmos'
export const instagramProfile = 'https://www.instagram.com/' + instagramAccount + '/'
const maxItems = 48

export function instagramPermalink(value) {
  if (typeof value !== 'string' || value.length > 500) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || !['www.instagram.com','instagram.com'].includes(url.hostname) || url.port || url.username || url.password) return null
    const match = /^\/(p|reel)\/([A-Za-z0-9_-]{5,28})\/?$/.exec(url.pathname)
    return match ? { id:match[2], url:'https://www.instagram.com/' + match[1] + '/' + match[2] + '/' } : null
  } catch { return null }
}

export function instagramAsset(value, archived = false) {
  if (typeof value !== 'string' || value.length > 2200) return undefined
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return undefined
    if ([...url.searchParams.keys()].some(key => /^(?:access_token|token|appsecret_proof)$/i.test(key))) return undefined
    const cdn = /(?:^|\.)(?:cdninstagram\.com|fbcdn\.net)$/.test(url.hostname)
    const archive = archived && url.hostname === 'raw.githubusercontent.com' && !url.search &&
      /^\/bbangshion\/(?:yeonji|shion)-archive\/main\/public\/gallery\/assets\/social\/[a-f0-9]{64}(?:\.thumb)?\.(?:webp|jpe?g|png)$/.test(url.pathname)
    return cdn || archive ? url.href : undefined
  } catch { return undefined }
}

const dayFormat = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'})
export const instagramDay = timestamp => dayFormat.format(new Date(timestamp))

/** @typedef {{kind:'image'|'video', preview?:string, original?:string}} InstagramAsset */
/** @typedef {{id:string, permalink:string, day:string, timestamp?:string, source:'meta'|'archive', kind:'image'|'video'|'carousel', caption:string, label?:string, assets:InstagramAsset[]}} InstagramPost */
/** @typedef {{schema:1, account:string, syncedAt:string|null, items:InstagramPost[]}} InstagramSnapshot */
const instant = value => typeof value==='string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : undefined
const validDay = value => typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && instant(value+'T00:00:00Z')?.slice(0,10)===value
const kinds = ['image','video','carousel']

/** @returns {InstagramSnapshot|null} */
export function parseInstagram(input) {
  if (input?.schema!==1 || input.account!==instagramAccount || !Array.isArray(input.items) || input.items.length>maxItems) return null
  const syncedAt=instant(input.syncedAt) ?? null
  if (input.syncedAt!==null && !syncedAt) return null
  const ids=new Set()
  /** @type {InstagramPost[]} */
  const items=[]
  for (const row of input.items) {
    const link=instagramPermalink(row?.permalink)
    if (!link || row.id!==link.id || ids.has(link.id) || !validDay(row.day) ||
      !kinds.includes(row.kind) || !['meta','archive'].includes(row.source) ||
      typeof row.caption!=='string' || row.caption.length>4000 || !Array.isArray(row.assets) || row.assets.length>20) return null
    const timestamp=instant(row.timestamp)
    if (row.source==='meta' && (!syncedAt || !timestamp || instagramDay(timestamp)!==row.day)) return null
    if (row.label!==undefined && (typeof row.label!=='string' || row.label.length>120)) return null
    const archived=row.source==='archive'
    /** @type {InstagramAsset[]} */
    const assets=[]
    for(const asset of row.assets) {
      if (!asset || !['image','video'].includes(asset.kind)) return null
      const preview=instagramAsset(asset.preview,archived)
      const original=instagramAsset(asset.original,archived)
      if (asset.preview!==undefined && !preview || asset.original!==undefined && !original || !preview && !original) return null
      assets.push({kind:asset.kind,preview,original})
    }
    ids.add(link.id)
    items.push({id:link.id,permalink:link.url, day:row.day,timestamp,source:row.source,kind:row.kind,caption:row.caption,label:row.label,assets})
  }
  items.sort((a,b)=>(b.timestamp ?? b.day).localeCompare(a.timestamp ?? a.day) || a.id.localeCompare(b.id))
  return {schema:1,account:instagramAccount,syncedAt,items}
}
