import { object, videoId, boundedText } from '../../src/data/archiveLive.ts'
import type { MinuteVideos, PulseShow } from '../../src/data/archivePulse.ts'
import { officialChannel,japanChannel, officialUpload, archiveMVIds, youtubeRows, verifiedViews, matchesMV, retainMVTimes } from '../../src/data/pulseSources.ts'
import { broadcast, type BroadcastItem } from '../../src/data/broadcast188.ts'

// The verified catalogue goes first. Discovery cannot evict an existing MV or
// force a separate statistics request per song, browser, or visitor.
async function discover188(key:string,now:Date,fetcher:typeof fetch) {
  const tasks:Promise<unknown[]>[]=[officialChannel,japanChannel].map(channel=>
    youtubeRows('playlistItems',{playlistId:'UU'+channel.slice(2),part:'contentDetails',
      fields:'items(contentDetails/videoId)',maxResults:channel===officialChannel?'10':'5'},key,fetcher))
  // Scheduled streams need not appear among recent uploads.
  if(now.getUTCHours()%2===0 && now.getUTCMinutes()===7)
    for(const eventType of ['live','upcoming'])
      tasks.push(youtubeRows('search',{channelId:officialChannel,part:'snippet',eventType,type:'video',
        fields:'items(id/videoId)',maxResults:'6'},key,fetcher))
  const candidates:string[]=[]
  let available=false
  for(const item of await Promise.allSettled(tasks)){
    if(item.status!=='fulfilled')continue
    for(const v of item.value){
      if(!object(v))continue
      const id=object(v.contentDetails)?v.contentDetails.videoId:object(v.id)?v.id.videoId:null
      if(videoId(id)){candidates.push(id);available=true}
    }
  }
  return {candidates,available}
}

function recentTrail(old:MinuteVideos|null,latest:MinuteVideos) {
  const trail:NonNullable<MinuteVideos['trail']>=[]
  if(!old)return trail
  const before=new Map(old.value.map(x=>[x.id,x]))
  const cutoff=Date.parse(latest.at)-70*60000
  for(const v of latest.value){
    const last=before.get(v.id)
    if(!last)continue
    const t=Date.parse(last.at??old.at),end=Date.parse(v.at??latest.at)
    const points=(old.trail?.find(s=>s.id===v.id)?.points??[]).filter(p=>p[0]>cutoff&&p[0]<end)
    // First real sample in each five-minute bucket, plus the preceding minute.
    const kept=new Map<number,[number,number]>()
    for(const pair of points){
      const slot=Math.floor(pair[0]/300000)
      if(!kept.has(slot))kept.set(slot,pair)
    }
    const rows=[...kept.values()]
    if(t>cutoff&&t<end)rows.push([t,last.views])
    if(rows.length)trail.push({id:v.id,points:rows.slice(-15)})
  }
  return trail
}

function fullVideo188(row:unknown,known:Set<string>){
  if(!object(row)||!videoId(row.id))return false
  if(known.has(row.id))return true
  if(!object(row.contentDetails)||typeof row.contentDetails.duration!=='string')return false
  const m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(row.contentDetails.duration)
  return !!m&&Number(m[1]??0)*3600+Number(m[2]??0)*60+Number(m[3]??0)>=75
}

export async function collectMVMinute(
  ids:string[],old:MinuteVideos|null,key:string,now:Date,fetcher:typeof fetch,
):Promise<MinuteVideos>{
  const discovery=await discover188(key,now,fetcher)
  const earlier=old?.value.filter(r=>matchesMV(r.id,r.title)).map(x=>x.id)??[]
  const known=new Set([...ids,...earlier])
  const prior=old?.onAir?.shows.filter(x=>x.state!=='ended'||x.time>+now-21600000).map(x=>x.id)??[]
  const videos=[...new Set([...known,...prior,...discovery.candidates])].slice(0,100)
  const batches:string[][]=[videos.slice(0,50)]
  if(videos.length>50)batches.push(videos.slice(50))
  const replies=await Promise.allSettled(batches.map(batch=>youtubeRows('videos',{
    id:batch.join(','),part:'snippet,status,statistics,liveStreamingDetails,contentDetails',
    fields:'items(id,snippet(title,channelId,liveBroadcastContent),status(privacyStatus),statistics(viewCount),contentDetails(duration),liveStreamingDetails(actualStartTime,scheduledStartTime,actualEndTime,concurrentViewers))'
  },key,fetcher)))
  const publicRows=new Map<string,unknown>()
  const shows:PulseShow[]=[]
  const seen=new Set<string>()
  for(const [i,result] of replies.entries()){
    if(result.status!=='fulfilled')continue
    for(const r of result.value){
      if(!object(r)||!videoId(r.id)||!batches[i].includes(r.id)||publicRows.has(r.id)||!object(r.status)||
        r.status.privacyStatus!=='public'||!object(r.snippet)||!officialUpload(r.id,r.snippet.channelId)||
        !boundedText(r.snippet.title,180))continue
      publicRows.set(r.id,r)
      const show=broadcast(r as BroadcastItem,+now)
      if(show)shows.push(show)
    }
  }
  const eligible=videos.flatMap(id=>{
    const row=publicRows.get(id)
    if(!fullVideo188(row,known)||!object(row)||!object(row.snippet)||typeof row.snippet.title!=='string')return []
    const title=row.snippet.title.normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase()
    if(!archiveMVIds.includes(id)&&seen.has(title))return []
    seen.add(title)
    return [row]
  })
  const fresh=verifiedViews(videos,eligible,now,true,true)
  const next=retainMVTimes(fresh,old,videos)
  const order={live:0,upcoming:1,ended:2}
  const onAir=shows.length||(discovery.available&&replies.every(r=>r.status==='fulfilled'))?
    {at:+now,shows:shows.sort((a,b)=>order[a.state]-order[b.state]||a.time-b.time).slice(0,12)}:old?.onAir
  return {...next,trail:recentTrail(old,next),...(onAir?{onAir}:{})}
}
