import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {load} from 'cheerio'
const path='src/data/programs.json'
export const channels={
 UCoK8D7IDRkrD9h7Px5zaPlQ:['hayeon','럭키 팩토리',['S19']],
 UC6vdeY4HiiAIBsb4JpYex3Q:['chaeyeon','13년 차 신인 김채연',['S04']],
 UCA2zudJ5hzqL_vW53YmpKoQ:['naseojiyu','나서지유',['S07','S01','S03','S08']]
}
const clean=s=>String(s??'').replace(/[\u0000-\u001f]+/g,' ').trim().slice(0,180)
const day=x=>/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().startsWith(x)
const date=(y,m,d)=>[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-')
const kst=t=>new Date(t+32400000).toISOString().slice(0,10)
export function channelClip({id,channelId,title,date}){
 const meta=channels[channelId]
 if(!meta||!day(date)||!clean(title)||!/^[-\w]{11}$/.test(id))return
 const [series,channel,members]=meta
 if(series==='hayeon'&&!/마법\s*소녀\s*정\s*하연|magical girl (?:jeong |jung )?ha\s*yeon/i.test(title))return
 return {id,series,channel,members,date,title:clean(title),kind:'official',official:false}
}
export function combine(base,clips,until){
 const map=new Map(base.map(x=>[x.id,x]))
 for(const row of clips)if(row.date<=until)map.set(row.id,row)
 return [...map.values()].sort((a,b)=>(b.date||'').localeCompare(a.date||''))
}
const sony=s=>JSON.parse(s.trim().replace(/^callback\s*\(/,'').replace(/\);?$/,'')).items
export function concerts(raw){
 const rows=[]
 for(const tour of sony(raw))for(const e of tour.liveItem??[]){
  const d=e.date?.replaceAll('.','-')
  if(!day(d)||!/^\/artist\/tripleS\/live\/\d+$/.test(e.link)||!clean(tour.tourName))continue
  rows.push({key:'jp-'+e.link.split('/').pop()+'-'+d,date:d,title:clean(tour.tourName),detail:clean(e.place),source:'https://www.sonymusic.co.jp'+e.link})
 }
 return rows
}
export function jump(raw){
 const $=load(raw),out=[]
 $('tr').each((_,el)=>{
  const a=$(el).find('.subject a').first(),title=a.text().trim(),posted=$(el).find('.date').first().text().trim().slice(0,10)
  const id=a.attr('href')?.match(/[?&]no=(\d+)/)?.[1]
  const md=title.match(/^\[\s*(\d{1,2})\/(\d{1,2})\s+(?:EVENT|이벤트)/i)
  if(!id||!md||!day(posted)||!/(?:\btripleS\b|트리플에스)/i.test(title)||!/팬\s*사인회|팬\s*싸인회|영상\s*통화/.test(title))return
  const year=Number(posted.slice(0,4)),month=Number(md[1])
  const d=date(year+(month===1&&posted.slice(5,7)==='12'?1:0),month,md[2])
  if(!day(d)||d<posted||Date.parse(d)-Date.parse(posted)>90*86400000)return
  const meet=title.includes('대면'),call=/영상\s*통화/.test(title)
  if(!meet&&!call)return
  out.push({key:'jump-'+id,date:d,host:'JUMP UP',kind:meet&&call?'both':call?'call':'meet',source:'https://jumpupent.com/board/free/read.html?board_no=5&no='+id,cancelled:/취소|연기/.test(title)})
 })
 return out
}
export function hello(raw,id){
 const $=load(raw),text=$('meta[property="og:description"]').attr('content')||$('meta[name="description"]').attr('content')||''
 if(!/tripleS/i.test($('title').text()+' '+$('meta[property="og:title"]').attr('content')))return
 const times=[...text.split(/Winner Announcement/i)[0].matchAll(/(20\d\d)\.\s*(\d{1,2})\.\s*(\d{1,2})\s*\(\w+\)\s*([01]\d|2[0-3]):([0-5]\d)/g)].map(m=>date(m[1],m[2],m[3])+' '+m[4]+':'+m[5])
 if(!/Entry Period/i.test(text)||!text.includes('KST')||times.length!==3||times.some(x=>!day(x.slice(0,10)))||times[1]>=times[2]||times[2]>times[0])return
 return {key:'hello-'+id,date:times[0].slice(0,10),time:times[0].slice(11),host:'HELLOLIVE',kind:/Fan Sign Event/i.test(text)?'both':'call',windows:[times.slice(1)],source:'https://hellolive.tv/detail/'+id}
}
export function japanWindows(raw){
 const out={}
 for(const x of sony(raw)){
  if(!/サイン会/.test(x.article))continue
  const text=load(x.article).text().normalize('NFKC')
  const windows=[]
  for(const m of text.matchAll(/(?:【第\d+次応募受付】|(?:^|\n)期間:)\s*(20\d\d)年(\d+)月(\d+)日\(.\)\s*(\d\d:\d\d)\s*[~〜]\s*(?:(20\d\d)年)?(\d+)月(\d+)日\(.\)\s*(\d\d:\d\d)/g)){
   const a=date(m[1],m[2],m[3]),b=date(m[5]||m[1],m[6],m[7])
   if(day(a)&&day(b)&&[m[4],m[8]].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))&&a+' '+m[4]<b+' '+m[8])windows.push([a+' '+m[4],b+' '+m[8]])
  }
  if(windows.length)out['https://www.sonymusic.co.jp/artist/tripleS/info/'+x.id]=windows
 }
 return out
}
export function sonySigns(raw){
 const rows=[]
 for(const x of sony(raw)){
  if(!/^\d+$/.test(x.id)||!/サイン会/.test(x.title))continue
  const body=load(x.article).text().normalize('NFKC')
  const dates=[...body.matchAll(/(?:【日程】|開催日程:)\s*(20\d\d)年(\d+)月(\d+)日/g)]
  if(dates.length!==1||/オンライン|ビデオ通話/.test(x.title))continue
  const [,y,m,d]=dates[0],dt=date(y,m,d)
  if(day(dt))rows.push({key:'sony-'+x.id,date:dt,host:'Sony Music Japan',kind:'meet',source:'https://www.sonymusic.co.jp/artist/tripleS/info/'+x.id,cancelled:/中止|延期/.test(x.title)})
 }
 return rows
}
async function get(url,headers={}){
 const r=await fetch(url,{headers,signal:AbortSignal.timeout(12000),redirect:'error'})
 if(!r.ok)throw Error('HTTP '+r.status)
 const text=await r.text()
 if(text.length>4000000)throw Error('oversize')
 return text
}
async function uploads(channelId,key,full){
 const out=[]
 if(!key){
  const $=load(await get('https://www.youtube.com/feeds/videos.xml?channel_id='+channelId),{xml:true})
  $('entry').each((_,el)=>{
   const v=$(el),published=Date.parse(v.find('published').text())
   if(v.find('yt\\:channelId').text()===channelId&&Number.isFinite(published))out.push(channelClip({channelId,id:v.find('yt\\:videoId').text(),date:kst(published),title:v.find('title').text()}))
  })
 }else{
  let next=''
  for(let i=0;i<(full?6:1);i++){
   const q=new URLSearchParams({part:'snippet,contentDetails,status',playlistId:'UU'+channelId.slice(2),maxResults:'50',...(next?{pageToken:next}:{})})
   const page=JSON.parse(await get('https://www.googleapis.com/youtube/v3/playlistItems?'+q,{'X-Goog-Api-Key':key}))
   for(const v of page.items){
    const d=Date.parse(v.contentDetails?.videoPublishedAt)
    if(v.status?.privacyStatus!=='public'||v.snippet.videoOwnerChannelId!==channelId||!Number.isFinite(d)||d>Date.now())continue
    out.push(channelClip({channelId,id:v.contentDetails.videoId,title:v.snippet.title,date:kst(d)}))
   }
   next=page.nextPageToken
   if(!next)break
  }
 }
 return out.filter(Boolean)
}
export function merge(old,updates,key='key'){
 const a=new Map(old.map(x=>[x[key],x]))
 for(const x of updates)a.set(x[key],x)
 return [...a.values()].sort((a,b)=>b.date.localeCompare(a.date)||a[key].localeCompare(b[key]))
}
async function main(){
 const state=JSON.parse(readFileSync(path)),key=process.env.ARCHIVE_YOUTUBE_API_KEY
 const full=!!key&&!state.backfill
 let completed=true
 async function attempt(label,fn){
  try{await fn()}catch{console.warn('::warning::'+label+' unavailable, keeping archive');return false}
  return true
 }
 for(const id of Object.keys(channels)){
  const ok=await attempt(id,async()=>{
   let v
   try{v=await uploads(id,key,full)}catch{if(!key)throw Error();completed=false;v=await uploads(id,'',false)}
   if(!v.length)throw Error()
   state.clips=merge(state.clips,v,'id')
  })
  completed=completed&&ok
 }
 if(full&&completed)state.backfill=true
 await attempt('Sony live',async()=>{
  const v=concerts(await get('https://www.sonymusic.co.jp/json/v2/artist/tripleS/live/start/0/count/30'))
  if(!v.length)throw Error()
  state.live=merge(state.live,v)
 })
 await attempt('Sony entries',async()=>{
  const raw=await get('https://www.sonymusic.co.jp/json/v2/artist/tripleS/information/start/0/count/30')
  Object.assign(state.windows,japanWindows(raw))
  state.sign=merge(state.sign,sonySigns(raw))
 })
 await attempt('HELLOLIVE listings',async()=>{
  const map=await get('https://hellolive.tv/sitemap.xml')
  const ids=[...new Set([...map.matchAll(/<loc>https:\/\/hellolive\.tv\/detail\/(\d+)<\/loc>/g)].map(m=>m[1]))].sort((a,b)=>Number(b)-Number(a))
  if(!ids.length)throw Error()
  for(const id of ids.slice(0,12).filter(id=>!state.checked?.includes(id)).slice(0,6)){
   await attempt('HELLOLIVE '+id,async()=>{
    const html=await get('https://hellolive.tv/detail/'+id)
    if(!html.includes('og:title'))throw Error()
    const entry=hello(html,id)
    if(entry)state.sign=merge(state.sign,[entry])
    if(entry||!/(?:tripleS|트리플에스)/i.test(load(html)('meta[property="og:title"]').attr('content')||''))state.checked=[id,...(state.checked||[])].slice(0,32)
   })
  }
 })
 for(let p=1;p<=2;p++)await attempt('Jump Up '+p,async()=>{
  const s=await get('https://jumpupent.com/board/free/list.html?board_no=5'+(p===1?'':'&page='+p))
  if(!s.includes('board_no=5'))throw Error()
  state.sign=merge(state.sign,jump(s))
 })
 for(const x of state.sign.filter(x=>x.host==='HELLOLIVE'&&x.date>=kst(Date.now())))await attempt(x.key,async()=>{
  const v=hello(await get(x.source),x.key.slice(6));if(v)state.sign=merge(state.sign,[v])
 })
 writeFileSync(path+'.tmp',JSON.stringify(state,null,2)+'\n');renameSync(path+'.tmp',path)
 console.log('Program archive',state.clips.length,state.live.length,state.sign.length)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
