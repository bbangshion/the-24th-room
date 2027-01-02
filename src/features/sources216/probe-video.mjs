// Node-only metadata check. The quick job runs before npm ci.
import {appendFile,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {channel} from '../../../content/curation.mjs'

const limit=1_500_000
const complete=(rows,now)=>{
  const seen=new Map()
  for(const row of rows){
    const time=Date.parse(row.published)
    if(!/^[\w-]{11}$/.test(row.id||'') || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(row.published)
      || !Number.isFinite(time)||time<Date.UTC(2005,0,1)||
      new Date(row.published.slice(0,10)+'T00:00:00Z').toISOString().slice(0,10)!==row.published.slice(0,10))
      throw Error('Invalid upload metadata')
    if(time>+now)continue // scheduled premieres are not new uploads yet
    if(seen.has(row.id)&&seen.get(row.id).time!==time)throw Error('Conflicting upload dates')
    seen.set(row.id,{...row,time,published:new Date(time).toISOString()})
  }
  if(!seen.size)throw Error('No current public uploads')
  return [...seen.values()].sort((a,b)=>b.time-a.time)
}
// Some feeds only expose their channel in the Atom author URI. Normalize a
// missing header only after matching that URI; never replace a conflicting ID.
function channelHeader(xml,owner){
  const header=xml.split(/<entry\b/,1)[0]
  if(/<yt:channelId\b/.test(header)||!header.includes('<uri>https://www.youtube.com/channel/'+owner+'</uri>'))return xml
  return xml.replace(/<feed\b[^>]*>/,s=>s+'<yt:channelId>'+owner+'</yt:channelId>')
}
export function rssMetadata(xml,owner,now=Date.now()){
  if(typeof xml!=='string'||xml.length>limit||/<!DOCTYPE|<!ENTITY/i.test(xml)||
    !/^\s*(?:<\?xml[^>]*>\s*)?<feed\b/.test(xml)||!/<\/feed>\s*$/.test(xml))throw Error('Incomplete feed')
  const body=channelHeader(xml.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g,''),owner)
  const parts=body.split(/<entry\b[^>]*>/)
  const idOf=text=>text.match(/<yt:channelId>\s*([^<>\s]+)\s*<\/yt:channelId>/)?.[1]
  if(![owner,owner.slice(2)].includes(idOf(parts.shift())))throw Error('Unexpected channel')
  return complete(parts.map(part=>{
    const [entry,end,...extra]=part.split('</entry>')
    if(end===undefined||extra.length||idOf(entry)!==owner)throw Error('Invalid entry')
    return {id:entry.match(/<yt:videoId>\s*([\w-]+)\s*<\/yt:videoId>/)?.[1],
      published:entry.match(/<published>\s*([^<>\s]+)\s*<\/published>/)?.[1]}
  }),now)
}
export function assessUploads(rows,previous,now=Date.now()){
  const known=new Set()
  let latest=0
  for(const v of previous){
    known.add(v.id)
    for(const alias of v.alternateIds||[])known.add(alias)
    if(v.rss||v.official&&v.channel==='tripleS official'){
      const time=Date.parse(v.published)
      if(time>latest&&time<=+now)latest=time
    }
  }
  const stale=rows[0].time<latest
  // Older gaps are handled during the normal archive run, not on every quick build.
  return {status:stale?'stale':'ok',needed:!stale&&rows.some(v=>v.time>=latest&&!known.has(v.id))}
}
async function requestMetadata(url,key,fetcher){
  const res=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(8500),
    headers:key?{'X-Goog-Api-Key':key}:{'Accept':'application/atom+xml, application/xml'}})
  if(!res.ok||!res.body||Number(res.headers.get('content-length'))>limit)throw Error('Feed unavailable')
  let size=0
  const chunks=[]
  for await(const chunk of res.body){
    size+=chunk.byteLength
    if(size>limit)throw Error('Oversized feed')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}
export async function readUploads({owner=channel,key,previous=[],now=Date.now(),fetcher=fetch,decode}={}){
  const playlist='UU'+owner.slice(2)
  const attempts=[]
  for(const via of key?['rss','api','playlist']:['rss','playlist']){
    try{
      let rows,xml
      if(via==='api'){
        const params=new URLSearchParams({part:'snippet,contentDetails,status',playlistId:playlist,maxResults:'30',
          fields:'items(snippet(title,videoOwnerChannelId),contentDetails(videoId,videoPublishedAt),status/privacyStatus)'})
        const payload=JSON.parse(await requestMetadata('https://www.googleapis.com/youtube/v3/playlistItems?'+params,key,fetcher))
        rows=complete(payload.items.filter(x=>x.status?.privacyStatus==='public'&&x.snippet?.videoOwnerChannelId===owner&&
          typeof x.snippet.title==='string'&&x.snippet.title.trim()).map(x=>({id:x.contentDetails.videoId,
            published:x.contentDetails.videoPublishedAt,title:x.snippet.title})),now)
      }else{
        xml=await requestMetadata('https://www.youtube.com/feeds/videos.xml?'+
          (via==='rss'?'channel_id='+owner:'playlist_id='+playlist),null,fetcher)
        rows=rssMetadata(xml,owner,now)
        xml=channelHeader(xml,owner)
      }
      const check=assessUploads(rows,previous,now)
      if(check.status==='stale'){attempts.push({via,status:'stale'}); continue}
      const value=decode?decode({xml,rows,via}):rows
      attempts.push({via,status:'ok',count:rows.length})
      return {...check,via,value,attempts}
    }catch{attempts.push({via,status:'failed'})}
  }
  return {status:attempts.some(a=>a.status==='stale')?'stale':'failed',needed:false,via:'none',attempts}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {items}=JSON.parse(await readFile(new URL('../../../public/data/videos.json',import.meta.url),'utf8'))
  if(!Array.isArray(items)||!items.length)throw Error('Missing video archive')
  const {needed,status,via,attempts}=await readUploads({previous:items,key:process.env.ARCHIVE_YOUTUBE_API_KEY})
  console.log('Official upload check',JSON.stringify({needed,status,via,attempts}))
  if(status!=='ok')console.warn('::warning::YouTube metadata '+status+', retaining verified videos until archive sync')
  if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,'needed='+needed+'\nstatus='+status+'\nvia='+via+'\nchecked_at='+new Date().toISOString()+'\n')
}
