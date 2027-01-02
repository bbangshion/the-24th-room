// Read only public post metadata via the official X API. No photo/video bytes,
// full captions, credentials, or third-party API URLs are stored or emitted.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {buildSocial192,kst192,parseSocial192,posted192,socialPhotos192} from '../../data/socialIndex192.ts'
import {makeTagReader192} from '../../data/socialTags192.ts'
import {atomically,bytes as responseBytes} from '../../../scripts/lib/network.mjs'
import {sortNewest} from '../../../scripts/lib/records.mjs'
import {assertCoverage,checkCoverage} from '../../../scripts/lib/coverage.mjs'
import {offline186} from '../../../scripts/lib/home186.mjs'

const handles=['triplescosmos','gapyeonghaus','S21Base']
const validId=id=>typeof id==='string'&&/^\d{19}$/.test(id)
const bytes=value=>Buffer.byteLength(JSON.stringify(value))
const day=ms=>new Date(ms+32400000).toISOString().slice(0,10)
const fileKey=value=>value?.match(/^https:\/\/pbs\.twimg\.com\/media\/([\w-]+)/)?.[1]
const postKey=p=>p.source?.match(/^https:\/\/(?:www\.)?(?:twitter|x)\.com\/\w+\/status\/(\d+)/i)?.[1]
const latest=values=>values.filter(Boolean).sort().at(-1)??null
function roomDate(text,post){
 const dates=new Set()
 for(const m of text.matchAll(/(?:^|[^0-9])(?:20)?(2[2-9])[-./]?(0[1-9]|1[012])[-./]?([012]\d|3[01])(?!\d)/g)){
   const d='20'+m[1]+'-'+m[2]+'-'+m[3]
   if(Math.abs(Date.parse(d)-Date.parse(kst192(post)))<=4*86400000&&new Date(d).toISOString().startsWith(d))dates.add(d)
 }
 return dates.size===1?[...dates][0]:null
}

export function readPost(row,media,account,handle,members,now){
 if(!handles.includes(handle)||!validId(row?.id)||row.author_id!==account||posted192(row.id)>now||
    typeof row.text!=='string'||row.referenced_tweets?.length||row.referenced_posts?.length||row.possibly_sensitive||row.withheld||
    !Number.isFinite(Date.parse(row.created_at))||Math.abs(Date.parse(row.created_at)-posted192(row.id))>2000)return
 const keys=row.attachments?.media_keys
 if(!Array.isArray(keys)||!keys.length||keys.length>20||new Set(keys).size!==keys.length)return
 const images=keys.map(key=>{
   const frame=media.get(key)
   if(frame?.type!=='photo'||typeof frame.url!=='string')return null
   return /^https:\/\/pbs\.twimg\.com\/media\/([\w-]{12,24}\.(?:jpg|png|jpeg))$/.exec(frame.url)?.[1]??null
 })
 if(!images.some(Boolean))return
 const official=handle===handles[0],text=row.text.normalize('NFKC')
 const tagged=makeTagReader192(members)(text)
 // A Room repost must explicitly identify the Room, the member and the date.
 // A generic fan update, subscription post or ambiguous owner is never used.
 if(!official&&(!/(?:cosmo[\s#_-]*room|\broom\b|코스모\s*룸)/i.test(text)||
    /private|paid|fromm|bubble|subscription|subscriber|cosmo[\s_-]*(?:chat|talk)|구독|유료|프롬|코톡|코스모\s*톡|비공개/i.test(text)||tagged.length!==1))return
 const date=official?kst192(row.id):roomDate(text,row.id)
 if(!date||date>day(now)||tagged.some(id=>members.find(m=>m.id===id)?.reveal>date))return
 // Multiple tags identify an official post, not the faces in a specific photo.
 const post={post:row.id,handle,day:date,owner:tagged.length===1?tagged[0]:null,guests:[],images,clips:0}
 return parseSocial192({schema:1,posts:[post]})?.posts[0]
}

// 22.0. Checkpoints hold only public post IDs and our UTC observation time.
// Never persist a provider pagination token, private account data or a response.
class Failure extends Error{}
const reject=code=>{throw new Failure(code)}
const failure=e=>e instanceof Failure?e.message:'unavailable'
const past=(iso,now)=>typeof iso==='string'&&Date.parse(iso)<=now?new Date(iso).toISOString():null
async function request(fetcher,token,path,params){
 const url=new URL('https://api.x.com/2/'+path)
 url.search=new URLSearchParams(params).toString()
 const r=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(9000),headers:{Authorization:'Bearer '+token}})
 if(!r.ok){
   await r.body?.cancel().catch(()=>{})
   reject(({400:'fields',401:'auth',402:'credits',403:'auth',429:'rate'})[r.status]??'unavailable')
 }
 try{return JSON.parse((await responseBytes(r,6000000)).toString('utf8'))}
 catch{reject('invalid')}
}

// Validate the whole page before moving its lower bound or exposing any rows.
function parsePage(result,user,handle,members,now,since,before){
 if(!result||result.errors?.length||!Array.isArray(result.data)&&!(result.data===undefined&&result.meta?.result_count===0))reject('invalid')
 const rows=result.data??[],count=result.meta?.result_count,next=result.meta?.next_token
 if(rows.length>50||count!==undefined&&count!==rows.length||
    next!=null&&(typeof next!=='string'||!next.length||next.length>4096))reject('invalid')
 const media=new Map(),posts=[]
 if(result.includes?.media!==undefined&&!Array.isArray(result.includes.media))reject('invalid')
 for(const m of result.includes?.media??[]){
   if(!m?.media_key||media.has(m.media_key))reject('invalid')
   media.set(m.media_key,m)
 }
 let low=before,high
 for(const row of rows){
   if(!validId(row?.id)||row.author_id!==user.id||posted192(row.id)>now||
      since&&row.id<=since||low&&row.id>=low||typeof row.text!=='string'||
      !Number.isFinite(Date.parse(row.created_at))||Math.abs(Date.parse(row.created_at)-posted192(row.id))>2000)reject('invalid')
   const keys=row.attachments?.media_keys
   if(keys&&(!Array.isArray(keys)||new Set(keys).size!==keys.length||keys.some(k=>{
     const frame=media.get(k)
     return !frame||!['photo','video','animated_gif'].includes(frame.type)||
       frame.type==='photo'&&!/^https:\/\/pbs\.twimg\.com\/media\/[\w-]{12,24}\.(jpg|png|jpeg)$/.test(frame.url)
   })))reject('invalid')
   high??=row.id
   low=row.id
   const entry=readPost(row,media,user.id,handle,members,now)
   if(entry)posts.push({entry,publishedAt:new Date(row.created_at).toISOString()})
 }
 return {low,high,posts,next}
}
function resume(raw,since,now){
 if(!validId(raw?.high)||!validId(raw.before)||raw.high<raw.before||
    since&&raw.before<=since||!past(raw.started,now)||posted192(raw.high)>Date.parse(raw.started))return null
 return {high:raw.high,before:raw.before,started:past(raw.started,now)}
}
async function poll(token,fetcher,members,now,cursors,pending){
 const reports=Object.fromEntries(handles.map(h=>[h,{
   status:token?'error':'off',reason:token?'account':'disabled',
   range:pending[h],through:pending[h]?.started??new Date(now).toISOString(),posts:[]
 }]))
 if(!token)return reports
 let users
 try{
   users=await request(fetcher,token,'users/by',{usernames:handles.join(','),'user.fields':'protected,username'})
   if(!Array.isArray(users?.data))reject('invalid')
 }catch(e){
   for(const report of Object.values(reports))report.reason=failure(e)==='fields'?'invalid':failure(e)
   return reports
 }
 await Promise.all(handles.map(async handle=>{
   const report=reports[handle]
   const user=users.data.find(u=>typeof u?.username==='string'&&u.username.toLowerCase()===handle.toLowerCase())
   if(user?.protected!==false||typeof user.id!=='string'||!/^\d{1,20}$/.test(user.id))return
   const since=cursors[handle],until=report.range?.before
   let next,postFields=false
   try{
     // Cap attempts, including any parameter compatibility fallback, at 3 x 50.
     // Tokens are used only within this process. After a stop or rate limit,
     // fetch (since, last accepted ID) and retain the first page's high ID.
     for(let attempt=0;attempt<3;attempt++){
       let result
       try{
         result=await request(fetcher,token,'users/'+user.id+'/tweets',{
           max_results:'50',exclude:'replies,retweets',expansions:'attachments.media_keys',
           [postFields?'post.fields':'tweet.fields']:'author_id,created_at,attachments,'+(postFields?'referenced_posts':'referenced_tweets')+',possibly_sensitive,withheld',
           'media.fields':'media_key,type,url',
           ...(since?{since_id:since}:{}),...(until?{until_id:until}:{}),...(next?{pagination_token:next}:{})
         })
       }catch(e){
         if(!attempt&&failure(e)==='fields'){postFields=true;continue}
         throw e
       }
       const part=parsePage(result,user,handle,members,now,since,report.range?.before)
       report.posts.push(...part.posts)
       const high=report.range?.high??part.high
       if(!part.next){
         report.status='ok'
         report.reason='ok'
         report.cursor=high??since
         return
       }
       if(part.high)report.range={high,before:part.low,started:report.through}
       if(next===part.next&&!part.high)reject('invalid')
       next=part.next
     }
     report.status='partial'
     report.reason='backlog'
   }catch(e){
     if(report.range)report.status='partial'
     report.reason=failure(e)==='fields'?'invalid':failure(e)
   }
 }))
 return reports
}
export async function refresh216({root=process.cwd(),token='',fetcher=fetch,now=Date.now()}={}){
 const read=async(name,empty)=>{
   try{return JSON.parse(await readFile(resolve(root,name+'.json'),'utf8'))}
   catch(e){if(e.code==='ENOENT'&&empty)return empty;throw e}
 }
 const write=(name,value)=>atomically(resolve(root,name+'.json'),JSON.stringify(value)+'\n')
 const cachePath='content/public-social216',statusPath='public/data/social-status216'
 const [core,archive,latestFeed,old,previous]=await Promise.all([
   read('src/data/core'),read('public/data/archive'),read('public/data/latest'),
   read(cachePath,{schema:1,posts:[]}),read(statusPath,{})])
 if(!parseSocial192(old)||old.posts.some(p=>p.clips||p.archived))throw Error('Check saved public social metadata')
 const through=day(now)
 const priorKeys=new Set(old.posts.map(p=>p.post))
 const cursors={},pending={},base=buildSocial192(archive.photos,through)
 for(const h of handles){
   const oldId=old.cursors?.[h]
   cursors[h]=validId(oldId)&&posted192(oldId)<=now?oldId:
      oldId===null?null:latest(base.posts.filter(p=>p.handle===h).map(p=>p.post))
   const range=resume(old.pending?.[h],cursors[h],now)
   if(range)pending[h]=range
 }
 const reports=await poll(token.trim(),fetcher,core.members,now,cursors,pending)
 const seen=new Set(archive.photos.map(postKey))
 const files=new Set(archive.photos.flatMap(p=>[p.image,p.high,p.original].map(fileKey)))
 const ids=new Set(archive.photos.map(p=>p.id)),stored=new Map(old.posts.map(p=>[p.post,p]))
 const sizes=new Map(core.members.map(m=>[m.id,100]))
 for(const p of archive.photos)for(const id of new Set(p.members))sizes.set(id,sizes.get(id)+bytes(p)+1)
 let socialBytes=bytes(base),appended=0
 const add=(entry,existing)=>{
   if(seen.has(entry.post)||entry.day>through||posted192(entry.post)>now)return
   const member=core.members.find(m=>m.id===entry.owner)
   if(member&&entry.day<member.reveal)return
   const images=entry.images.map(s=>s&&files.has(s.split('.')[0])?null:s)
   if(!images.some(Boolean))return
   const post={...entry,images}
   const frames=socialPhotos192(post,member?.en??'',member?.ko??'')
   if(frames.some(p=>ids.has(p.id)))return
   const cost=frames.reduce((sum,p)=>sum+bytes(p)+1,0)
   if(!existing&&(socialBytes+bytes(post)>314000||member&&sizes.get(member.id)+cost>1480000)){
      reports[post.handle].status='partial'
      reports[post.handle].reason='capacity'
      return
   }
   if(member)sizes.set(member.id,sizes.get(member.id)+cost)
   socialBytes+=bytes(post)+1
   for(const p of frames){files.add(fileKey(p.image));ids.add(p.id);archive.photos.push(p)}
   stored.set(post.post,post)
   seen.add(post.post)
   appended+=frames.length
 }
 for(const row of old.posts)add(row,true)
 for(const report of Object.values(reports))for(const {entry} of report.posts)add(entry,false)
 const stamp=new Date(now).toISOString()
 const index=buildSocial192(archive.photos,through)
 if(bytes(index)>320000)throw Error('Public social snapshot exceeds index budget')
 function summary(group,prior){
   const rows=index.posts.filter(r=>group.includes(r.handle)&&(r.archived||r.images.some(Boolean)))
   const sources=group.map(h=>reports[h])
   const statuses=new Set(sources.map(r=>r.status))
   const status=statuses.size===1?sources[0].status:'partial'
   const reasons=new Set(sources.map(r=>r.reason).filter(r=>r!=='ok'))
   const reason=reasons.size>1?'mixed':[...reasons][0]??'ok'
   const saved=new Set(rows.filter(r=>stored.has(r.post)).map(r=>r.post))
   const added=[...saved].filter(id=>!priorKeys.has(id)).length
   const last=key=>past(prior?.[key],now)
   const throughAt=status==='ok'?sources.map(r=>r.through).sort()[0]:last('throughAt')??last('successAt')
   // Publication time must come from the API record itself, never an inferred date.
   const oldMarker=prior?.marker
   let marker=null
   if(saved.has(oldMarker?.id)&&past(oldMarker.publishedAt,now)&&Math.abs(Date.parse(oldMarker.publishedAt)-posted192(oldMarker.id))<=2000)
     marker={id:oldMarker.id,publishedAt:past(oldMarker.publishedAt,now)}
   for(const report of sources)for(const {entry,publishedAt} of report.posts)
     if(saved.has(entry.post)&&(!marker||marker.id<entry.post))marker={id:entry.post,publishedAt}
   return {status,reason,checkedAt:status==='off'?last('checkedAt'):stamp,successAt:status==='ok'?stamp:last('successAt'),
     throughAt,ingestedAt:added?stamp:last('ingestedAt'),marker,
     posts:rows.length,photos:rows.reduce((n,p)=>n+(p.archived?.length??p.images.filter(Boolean).length),0),latest:latest(rows.map(p=>p.day)),
     added}
 }
 const accounts={}
 for(const h of handles){
   const report=reports[h]
   accounts[h]=summary([h],previous.accounts?.[h])
   if(report.status==='ok'){
     if(report.cursor)cursors[h]=report.cursor
     delete pending[h]
   }else if(report.range&&report.reason!=='capacity')pending[h]=report.range
 }
 const status={schema:1,x:summary(handles.slice(0,1),previous.x),room:summary(handles.slice(1),previous.room),accounts}
 if(appended){
   archive.photos.sort(sortNewest)
   const [videos,fallback]=await Promise.all([read('public/data/videos'),read('src/data/fallback')])
   latestFeed.totals.photos=archive.photos.length
   latestFeed.coverage=await checkCoverage(core,archive,videos,resolve(root,'public'))
   assertCoverage(latestFeed.coverage)
   fallback.latest=offline186(fallback.latest,latestFeed)
   await write('public/data/archive',archive)
   await write('public/data/latest',latestFeed)
   await write('src/data/fallback',fallback)
 }
 await write(cachePath,{schema:1,posts:[...stored.values()],cursors,pending})
 await write(statusPath,status)
 return status
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const s=await refresh216({token:process.env.ARCHIVE_X_BEARER_TOKEN||''})
 for(const key of ['x','room']){
   const item=s[key]
   console.log(key,item.status,item.reason,item.posts,'public photo posts',item.photos,'photos',item.added,'new posts')
 }
}
