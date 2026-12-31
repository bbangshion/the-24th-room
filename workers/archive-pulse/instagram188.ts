import { object, instant } from '../../src/data/archiveLive.ts'
import { pulseJson } from '../../src/data/pulseSources.ts'

type SocialApi=(route:string,method?:'GET'|'POST'|'PATCH',body?:unknown)=>Promise<Response>
type SocialSetting=(name:string)=>string|undefined
const social188='archive24_social188?id=eq.1'
const account188='triplescosmos'
function socialConfig(get:SocialSetting){
  const owner=get('ARCHIVE_IG_USER_ID')?.trim(),token=get('ARCHIVE_IG_TOKEN')?.trim()
  const version=get('ARCHIVE_IG_GRAPH_VERSION')?.trim()||'v27.0'
  if(owner&&/^\d{5,32}$/.test(owner)&&token&&/^v\d{1,3}\.0$/.test(version))return {owner,token,version}
}
function socialAsset188(value:unknown){
  if(typeof value!=='string'||value.length>2200)return
  try{
    const u=new URL(value)
    if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!/(?:^|\.)(?:cdninstagram\.com|fbcdn\.net)$/.test(u.hostname))return
    if([...u.searchParams.keys()].some(k=>/^(?:access_token|token|appsecret_proof)$/i.test(k)))return
    return u.href
  }catch{return}
}
function socialFrame188(row:unknown){
  if(!object(row)||!['IMAGE','VIDEO'].includes(String(row.media_type)))return
  const original=socialAsset188(row.media_url),preview=socialAsset188(row.thumbnail_url)
  if(!original&&!preview)return
  return {kind:row.media_type==='VIDEO'?'video':'image',original,preview}
}
export function socialProjection188(raw:unknown,now:Date){
  const account=object(raw)&&raw.business_discovery
  if(!object(account)||account.username!==account188||!object(account.media)||!Array.isArray(account.media.data)||
    !account.media.data.length||account.media.data.length>6)throw Error('Incomplete Instagram response')
  const ids=new Set<string>()
  const items=account.media.data.map((row:unknown)=>{
    if(!object(row)||typeof row.permalink!=='string'||typeof row.timestamp!=='string')throw Error('Invalid post')
    const u=new URL(row.permalink)
    const link=/^\/(p|reel)\/([A-Za-z0-9_-]{5,28})\/?$/.exec(u.pathname)
    const time=Date.parse(row.timestamp)
    const kind=row.media_type==='VIDEO'?'video':row.media_type==='IMAGE'?'image':row.media_type==='CAROUSEL_ALBUM'?'carousel':null
    if(!link||!kind||u.protocol!=='https:'||u.port||u.username||u.password||!['instagram.com','www.instagram.com'].includes(u.hostname)||
      !Number.isFinite(time)||time>+now+60000||ids.has(link[2]))throw Error('Unverified public post')
    ids.add(link[2])
    const frames=kind==='carousel'&&object(row.children)&&Array.isArray(row.children.data)?row.children.data:[row]
    if(!frames.length||frames.length>20)throw Error('Invalid carousel')
    const assets=frames.map(socialFrame188).filter(Boolean)
    return {id:link[2],permalink:'https://www.instagram.com/'+link[1]+'/'+link[2]+'/',
      day:new Date(time+32400000).toISOString().slice(0,10),timestamp:new Date(time).toISOString(),
      source:'meta',kind,caption:typeof row.caption==='string'?row.caption.slice(0,4000):'',
      assets:assets.length===frames.length?assets:[]}
  })
  return {schema:1,account:account188,items,syncedAt:now.toISOString()}
}
function highUsage188(headers:Headers) {
  for(const key of ['x-app-usage','x-business-use-case-usage']){
    try{
      const exceeds=(v:unknown,level=0):boolean=>level<4&&!!v&&typeof v==='object'&&
        Object.entries(v).some(([k,n])=>['call_count','total_cputime','total_time'].includes(k)?
          typeof n==='number'&&n>=80:exceeds(n,level+1))
      if(exceeds(JSON.parse(headers.get(key)??'{}')))return true
    }catch{}
  }
  return false
}
// Optional minute feed. Only a ticketed collector can read the Meta API.
// Keep the public projection separate from the older, full Pages archive.
export async function updateSocial188(api:SocialApi,get:SocialSetting,now:Date,fetcher:typeof fetch){
  const config=socialConfig(get)
  if(!config)return
  const state=await pulseJson(await api(social188+'&select=resume_ms'),2048)
  if(!Array.isArray(state)||!object(state[0])||typeof state[0].resume_ms!=='number'||state[0].resume_ms>+now)return
  const url=new URL('https://graph.facebook.com/'+config.version+'/'+config.owner)
  url.searchParams.set('fields','business_discovery.username('+account188+'){username,media.limit(6){caption,media_type,media_url,permalink,timestamp,thumbnail_url,children.limit(20){media_type,media_url,thumbnail_url}}}')
  let backoff=0
  let payload:ReturnType<typeof socialProjection188>|undefined
  try{
    const r=await fetcher(url,{headers:{authorization:'Bearer '+config.token,accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(9500)})
    if(r.status===429||highUsage188(r.headers))backoff=30*60000
    const raw=await pulseJson(r,550000)
    const next=socialProjection188(raw,now)
    const serialized=JSON.stringify(next)
    if(serialized.includes(config.token)||new TextEncoder().encode(serialized).length>380000)throw Error('Invalid projection')
    payload=next
  }catch{backoff=Math.max(backoff,5*60000)}
  const change={resume_ms:backoff?+now+backoff:Math.floor(+now/60000)*60000+60000,...(payload?{payload}:{})}
  const result=await pulseJson(await api(social188+'&resume_ms=eq.'+state[0].resume_ms+'&select=id','PATCH',change),1024)
  if(!payload||!Array.isArray(result)||result.length!==1)throw Error('No new public snapshot')
}
export async function readSocial188(api:SocialApi,get:SocialSetting,now:Date){
  if(!socialConfig(get))return null
  const rows=await pulseJson(await api(social188+'&select=payload'),420000)
  const data=Array.isArray(rows)&&object(rows[0])?rows[0].payload:null
  if(!object(data)||data.schema!==1||data.account!==account188||!instant(data.syncedAt)||
     Date.parse(data.syncedAt)>+now+60000||Date.parse(data.syncedAt)<+now-30*60000||!Array.isArray(data.items)||data.items.length>6)return null
  return {schema:1,account:account188,items:data.items,syncedAt:data.syncedAt}
}
