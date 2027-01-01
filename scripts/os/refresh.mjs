import fs from 'node:fs'
import {archiveMVIds,matchesMV,officialUpload} from '../../src/data/pulseSources.ts'
import {duration199,fullLength} from '../../src/features/media/partClock199.ts'
import {parseTime} from '../../src/features/os/cues.ts'
const read=(path,otherwise)=>{try{return JSON.parse(fs.readFileSync(path,'utf8'))}catch{return otherwise}}
const path='.sync-work/os/'
fs.mkdirSync(path,{recursive:true})
const key=process.env.ARCHIVE_YOUTUBE_API_KEY
const now=Date.now()
const fresh=x=>Date.parse(x.at)>now-29*86400000&&Date.parse(x.at)<=now+120000
const core=read('src/data/core.json',{})
const shows=read('public/data/videos.json',{}).items?.filter(v=>v.kind==='signal'&&v.official).map(v=>v.id)||[]
const videos=read('.sync-work/pages-live.json',{})?.observations?.videos
const mv=new Map()
const savedLengths=read(path+'mvLengths199.json',[])
const lengths=new Map((Array.isArray(savedLengths)?savedLengths:[]).filter(x=>
 x&&archiveMVIds.includes(x.id)&&fresh(x)&&fullLength(x.ms)).map(({id,ms,at})=>[id,{id,ms,at}]))
function push(x){
 if(fresh(x)&&/^[\w-]{11}$/.test(x.id)&&Number.isSafeInteger(x.views)&&x.views>=0&&matchesMV(x.id,x.title))mv.set(x.id+x.at,x)
}
for(const x of [...read('content/os-observations.json',[]),...read(path+'mv.json',[])])push(x)
for(const x of videos?.value??[])push({...x,at:x.at??videos.at})
const chapterMap=new Map(read(path+'timings.json',[]).filter(x=>fresh(x)&&shows.includes(x.video)).map(x=>[x.video,x]))
const ids=Array.from(new Set([...(process.env.ARCHIVE_YOUTUBE_VIDEO_IDS||'').split(',').map(id=>id.trim()),...archiveMVIds,...(core.releases||[]).flatMap(r=>r.tracks.map(t=>t.video))].filter(x=>/^[\w-]{11}$/.test(x)))).slice(0,100)
const start=(Math.floor(now/21600000)%Math.max(1,Math.ceil(shows.length/50)))*50
for(const [batch,charts] of [[ids.slice(0,50),true],[ids.slice(50,100),true],[shows.slice(start,start+50),false]]){
 if(!key||!batch.length)continue
 try{
  const q=new URLSearchParams({id:batch.join(','),part:charts?'snippet,status,statistics,contentDetails':'snippet',fields:charts?'items(id,snippet(channelId,title,liveBroadcastContent),status(privacyStatus),statistics(viewCount),contentDetails(duration))':'items(id,snippet(channelId,description))',key})
  const response=await fetch('https://www.googleapis.com/youtube/v3/videos?'+q,{signal:AbortSignal.timeout(15000),redirect:'error'})
  if(!response.ok){
   console.warn('WAV OS YouTube HTTP',response.status,charts?'MV':'chapters')
   if([401,403,429].includes(response.status))break
   continue
  }
  const body=await response.json()
  const at=new Date().toISOString()
  for(const x of body.items){
   if(!x||!batch.includes(x.id)||!officialUpload(x.id,x.snippet?.channelId))continue
   if(charts){
    if(['upcoming','live'].includes(x.snippet.liveBroadcastContent)||x.status?.privacyStatus!=='public'||typeof x.snippet.title!=='string'||typeof x.statistics?.viewCount!=='string'||!/^\d+$/.test(x.statistics.viewCount))continue
    const ms=duration199(x.contentDetails?.duration)
    if(ms&&archiveMVIds.includes(x.id))lengths.set(x.id,{id:x.id,ms,at})
    push({id:x.id,title:x.snippet.title,views:Number(x.statistics?.viewCount),at});continue}
   if(typeof x.snippet.description!=='string')continue
   const cues=[]
   for(const line of x.snippet.description.split(/\r?\n/)){
    const m=line.match(/^\s*(\d{1,2}:\d{2}(?::\d{2})?)\s+(.{1,120})$/)
    if(!m||/https?:\/\//i.test(m[2]))continue
    const sec=parseTime(m[1])
    if(sec<0||!m[2].trim()||cues.some(c=>c.sec===sec))continue
    cues.push({id:x.id+'.chapter.'+sec,video:x.id,sec,text:m[2].trim(),kind:'chapter'})
   }
   chapterMap.set(x.id,{video:x.id,at,cues:cues.slice(0,80)})
  }
 }catch{console.warn('WAV OS skipped unavailable YouTube metadata. Using dated observations only.')}
}
fs.writeFileSync(path+'mvLengths199.json',JSON.stringify([...lengths.values()]))
fs.writeFileSync(path+'mv.json',JSON.stringify([...mv.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-16000)))
fs.writeFileSync(path+'timings.json',JSON.stringify([...chapterMap.values()]))
console.log('Official MV readings',mv.size,'· SIGNAL videos with chapters',Array.from(chapterMap.values()).filter(v=>v.cues.length).length)
