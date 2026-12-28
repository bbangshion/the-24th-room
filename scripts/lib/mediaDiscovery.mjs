// Metadata only. A failed response can never replace a stored catalog.
import {blocked,eligibleClip,titleMembers} from './castRules.mjs'
import {clean,kstDate} from './records.mjs'
import {photoKeys,makePhoto} from './mediaGrowth.mjs'
import {channel} from '../../content/curation.mjs'

const videosHost='https://www.googleapis.com/youtube/v3/'
const wiki='https://triples.fandom.com/api.php'
const codes='YSY JHR LJW KCY KYY KSM KNK GYB YKD SDH KKT KYJ HNT PSH ZXY KMY KWL JBN JHY PSO KCW NSL JSA JSY'.split(' ')
const pageNames=['S09','S11','S13','S15','S16','S17','S18','S22','S23','S24']
const clipId=x=>typeof x==='string'&&/^[\w-]{11}$/.test(x)
async function metadata(fetcher,base,params,signal,key){
  const url=new URL(base)
  url.search=new URLSearchParams(params)
  const response=await fetcher(url,{redirect:'error',signal,headers:key?{'X-Goog-Api-Key':key}:{Accept:'application/json'}})
  const limit=1200000
  if(!response.ok||!response.body||Number(response.headers.get('Content-Length'))>limit)throw Error('Feed unavailable')
  const parts=[]
  let size=0
  for await(const chunk of response.body){
    size+=chunk.byteLength
    if(size>limit)throw Error('Feed size limit')
    parts.push(chunk)
  }
  return JSON.parse(Buffer.concat(parts).toString())
}
export async function discoverPictures(photos,members,slot,day,fetcher=fetch,signal=AbortSignal.timeout(12000)){
  const m=members[slot%24]
  const isArchive=Math.floor(slot/24)%2===1
  const title=(pageNames.includes(m.id)?m.en:m.fullNameEn)+'/Gallery'+(isArchive?'/SNS Archive':'')
  const query=params=>metadata(fetcher,wiki,{action:'query',format:'json',formatversion:'2',...params},signal)
  const data=await query({titles:title,prop:'revisions',rvprop:'content',rvslots:'main'})
  const page=data.query?.pages?.[0]
  const text=page?.revisions?.[0]?.slots?.main?.content
  if(page?.title!==title||typeof text!=='string'||text.length>500000)throw Error('Gallery mismatch')
  const known=photoKeys(photos),candidates=new Set(),rejected=new Set()
  const prefixes=[codes[m.index-1],m.en,'S'+m.index].map(s=>s.toLowerCase())
  for(const section of text.matchAll(/<gallery\b[^>]*>([\s\S]*?)<\/gallery>/gi)){
    for(const line of section[1].split('\n')){
      const name=line.trim().replace(/^(?:file|image):/i,'').split('|')[0].trim().replace(/ +/g,'_')
      if(!/^[\p{L}\d_!&(),.'+-]{2,140}\.(?:jpe?g|png|webp)$/iu.test(name)||known.has(name.toLowerCase()))continue
      if(!prefixes.includes(name.split(/[_-]/)[0].toLowerCase()))continue
      if(blocked.test(line)||/photocard|Teaser_Schedule|_signed|_logo|_poster|_packag|_sticker|_wallpaper|_fromm|_screenshot|\d{3}[azb]\.|\bpaid\b|exclusive|_mtg_|_gravity|_md_|_album_cover|_sns(?!.*(?:twitter|x\.com|twt))/i.test(line.replaceAll(' ','_'))){
        rejected.add(name);continue
      }
      if(/behind|shoot|fanmeet|fansign|showcase|concert|twt|twitter|polaroid|jacket|concept|music_bank|inkigayo|_snap|profile|performance|_stage|_naver|_mcountdown|[._-](MBC|KBS|TSO)[._-]/i.test(name))candidates.add(name)
    }
  }
  const names=[...candidates].filter(n=>!rejected.has(n)).sort()
  if(!names.length)return []
  const start=(Math.floor(slot/48)*12)%names.length
  const batch=names.slice(start).concat(names.slice(0,start)).slice(0,12)
  const info=await query({titles:batch.map(x=>'File:'+x).join('|'),prop:'imageinfo',iiprop:'url|size|sha1|mime'})
  const rows=[],roster=new Map(members.map(v=>[v.id,v]))
  for(const file of info.query?.pages??[]){
    const n=file.title?.replace(/^File:/,'').replaceAll(' ','_')
    const img=file.imageinfo?.[0]
    if(file.ns!==6||!batch.includes(n)||!img||!/^image\/(?:jpeg|png|webp)$/.test(img.mime)||
       ![img.height,img.width,img.size].every(Number.isSafeInteger)||Math.min(img.width,img.height)<440||
       Math.max(img.width,img.height)<700||img.size<36000||img.size>24000000||
       typeof img.url!=='string'||!img.url.startsWith('https://static.wikia.nocookie.net/triples/images/'))continue
    const ids=[m.id]
    for(const code of n.match(/^(?:S(?:[1-9]|1\d|2[0-4])_)+/i)?.[0].split('_').filter(Boolean)||[]){
      const id='S'+code.slice(1).padStart(2,'0')
      if(!ids.includes(id))ids.push(id)
    }
    const tuple=[n,img.url.split('/triples/images/')[1],img.sha1,ids.sort(),title.replaceAll(' ','_')]
    if(makePhoto(tuple,roster,day)&&!known.has(tuple[2]))rows.push(tuple)
  }
  return rows
}
export async function discoverClips(items,members,slot,day,key,fetcher=fetch,signal=AbortSignal.timeout(13000)){
  if(!key)return []
  const m=members[slot%24]
  const years=Number(day.slice(0,4))-Number(m.reveal.slice(0,4))+1
  if(years<1)return []
  const year=Number(m.reveal.slice(0,4))+Math.floor(slot/24)%years
  const after=[year+'-01-01',m.reveal].sort().at(-1)
  const before=year===Number(day.slice(0,4))?new Date(Date.parse(day)+86400000).toISOString().slice(0,10):(year+1)+'-01-01'
  const query=async(method,params)=>{
    const json=await metadata(fetcher,videosHost+method,{maxResults:'50',...params},signal,key)
    if(!Array.isArray(json.items)||json.items.length>50)throw Error('Bad response')
    return json.items
  }
  const hits=await query('search',{part:'snippet',type:'video',videoEmbeddable:'true',videoSyndicated:'true',
    q:Math.floor(slot/24/years)%2?'tripleS '+m.en+' fancam':'트리플에스 '+m.ko+' 직캠',
    publishedAfter:after+'T00:00:00+09:00',publishedBefore:before+'T00:00:00+09:00',order:'relevance'})
  const ids=new Set(items.flatMap(v=>[v.id,...(v.alternateIds||[])]))
  const candidates=[...new Set(hits.map(x=>x?.id?.videoId).filter(id=>clipId(id)&&!ids.has(id)))]
  if(!candidates.length)return []
  const rows=[]
  for(const {id,status,snippet:s} of await query('videos',{id:candidates.join(','),part:'snippet,status'})){
    if(!candidates.includes(id)||status?.privacyStatus!=='public'||status?.embeddable!==true||
      status?.uploadStatus!=='processed'||s?.liveBroadcastContent!=='none'||s.channelId===channel||
      !s.channelTitle||blocked.test(s.channelTitle)||!eligibleClip(s.title))continue
    const date=kstDate(s.publishedAt)
    const tags=titleMembers(s.title,members,date)
    if(!date||date<after||date>=before||date>day||tags.length!==1||tags[0]!==m.id)continue
    rows.push({id,title:clean(s.title),channel:clean(s.channelTitle,100),date,dateBasis:'published',published:date,
      kind:'fancam',official:false,members:tags,memberBasis:'title'})
  }
  return rows
}
export async function mediaDiscovery(archive,videos,members,day,key,fetcher=fetch,at=Date.now()){
  const slot=Math.floor(at/21600000)
  const results=await Promise.allSettled([
    discoverPictures(archive.photos,members,slot,day,fetcher),
    discoverClips(videos.items,members,slot,day,key,fetcher)
  ])
  return results.map((r,i)=>{
    const name=i?'YouTube':'Gallery'
    if(r.status==='fulfilled'){console.log(name+' discovery:',i&&!key?'no API key':r.value.length);return r.value}
    // No remote response text, URLs containing credentials, or API errors in CI logs.
    console.warn(name+' discovery unavailable. Keeping the saved catalog.')
    return []
  })
}
