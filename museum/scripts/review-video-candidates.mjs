import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const channel = 'UCJnL-TBcsYrF2SLs7tmiC8Q'
const feed = 'https://www.youtube.com/feeds/videos.xml?channel_id='+channel

function field(entry,tag) {
  return entry.match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>'))?.[1]?.trim()
}

const decode = text => text.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&apos;',"'").replaceAll('&amp;','&')

export function videoCandidates(xml, since='') {
  const header=xml.split('<entry>',1)[0]
  if (xml.length>200_000 || !xml.includes('<feed ') || ![channel,channel.slice(2)].includes(field(header,'yt:channelId'))) {
    throw new Error('Expected tripleS public Atom feed')
  }
  const known = new Set()
  return [...xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map(([entry])=>{
    const id=field(entry,'yt:videoId')
    const published=field(entry,'published')
    const title=field(entry,'title')
    if (field(entry,'yt:channelId')!==channel || !id || !/^[\w-]{11}$/.test(id) || known.has(id) || !title || !published ||
        !Number.isFinite(Date.parse(published)) || (since && Date.parse(published)<Date.parse(since))) return null
    known.add(id)
    return {id,title:decode(title),published,source:'https://www.youtube.com/watch?v='+id,verificationStatus:'UNVERIFIED'}
  }).filter(Boolean)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  try {
    const [since='',file]=process.argv.slice(2)
    if (since && !Number.isFinite(Date.parse(since))) throw new Error('Supply an ISO date as the first argument')
    let xml
    if (file) {
      xml=await readFile(file,'utf8')
    } else {
      const response=await fetch(feed,{signal:AbortSignal.timeout(8500)})
      if (!response.ok) throw new Error('Official feed unavailable (HTTP '+response.status+')')
      xml=await response.text()
    }
    console.log(JSON.stringify(videoCandidates(xml,since),null,2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
