import {collectKeywords220,reconcile220,fallback220} from '../src/features/video220/index.mjs'
import {fromFeed} from '../src/data/feedValidation.ts'
import {repairDates216} from "../src/features/audit216/dates.mjs"
import {pressPhotos194,programmes194} from './lib/archive194.mjs'
import {markEditions} from './objekt166.mjs'
import {cacheWeekly} from './lib/weekly1641.mjs'
import {monthly164} from './lib/monthly164.mjs'
import {connectPrints,corroborate,audit162,cachePrints} from './lib/complete162.mjs'
import {growMedia} from './lib/mediaGrowth.mjs'
import {newYear192} from './lib/social192.mjs'
import {roomPhotos} from './lib/cosmoRoom190.mjs'
import {officialPhotos} from './lib/xPortraits189.mjs'
import {mediaDiscovery} from './lib/mediaDiscovery.mjs'
import {readUploads} from '../src/features/sources216/probe-video.mjs'
import {titleMembers,validRoster} from './lib/castRules.mjs'
import {verifiedCameras193,newFocus193,cameraGuard193} from './lib/camera193.mjs'
import {highlights186,offline186} from './lib/home186.mjs'
import {findStage191,stages191} from './lib/stages191.mjs'
import {schedule121} from './lib/schedule121.mjs'
import {additions} from './lib/video-expansion.mjs'
import {expandPhotos,isExtension} from './lib/photoExpansion.mjs'
import {includeSecretBase,uploads} from './lib/secretBase.mjs'
import { readFile, stat, rm, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { basename, resolve } from 'node:path'
import { portraitsForSync, mergeAppearances } from './archive-os/portraits.ts'
import { withBroadcasts } from './archive-os/broadcasts.ts'
import { load } from 'cheerio'
import {
  classifyVideo, archivePhotos, archiveVideos, arr, buildCore, clean, date, hash, json, key, kstDate, listIds,
  local, makeEras, makeResolver, mergeVideos, normalizeEvent, normalizeObjects, normalizeSignal,
  parseProfilePhotos, parseRss, parseSonyPhotos, resource, sortNewest, url, videoId,
} from './lib/records.mjs'
import { atomically, auditMedia, fetchBody, mapLimit, optimize } from './lib/network.mjs'
import { assertCoverage, checkCoverage, repairCoverage } from './lib/coverage.mjs'
import { badgeChannel, badgeRss, badgeVideos, liveGravities, mergeGravities, updateBadgeWar, verifyCompetitions } from './lib/competitions.mjs'
import {
  baseline, channel, editorialEvents, featuredVideos, gravity as curatedGravity, initialPhotoNotices,
  objektApi, officialProfile, ytRss,
} from '../content/curation.mjs'

import {loadIndex,consolidateVideos,discoverFanFocus} from './lib/focus.mjs'
import {reconcilePhotos} from './lib/albums.mjs'
const root = new URL('../',import.meta.url)
const disk = fileURLToPath(root)
const dataDir=new URL('public/data/',root)
const args=process.argv.slice(2)
const verifyOnly=args.includes('--verify')
const pinned=args.includes('--pinned')
const fixture=args.find(x=>x.startsWith('--fixtures='))?.slice('--fixtures='.length)
const skipAudit=args.includes('--skip-audit')
const limit=Number(args.find(x=>x.startsWith('--audit-limit='))?.slice('--audit-limit='.length) ?? 180)
const day=pinned?baseline:kstDate(new Date().toISOString())
const dataFile=name=>new URL(name+'.json',dataDir)
const jsonText=value=>JSON.stringify(value)+'\n'
const existing=async(name,fallback)=>json(dataFile(name)).catch(error=>{
  if (error.code==='ENOENT') return fallback
  throw error
})
const sources=[]
const cfg=await json(new URL('content/upstream.json',root))
const core=await buildCore(root)
const resolveMember=makeResolver(core)
const eras=makeEras(core)
const oldArchive=await existing('archive',{photos:[],objekts:[]})
const oldVideo=await existing('videos',{items:[]})
const oldLatest=await existing('latest',{})
const gravitySeed=await json(new URL('content/competitions/gravity.json',root))
const badgeSeed=await json(new URL('content/competitions/badge-war.json',root))
const oldGravity=await existing('gravity',gravitySeed)
const oldBadgeWar=await existing('badge-war',badgeSeed)
const stateFile=new URL('content/sync-audit.json',root)
const oldAudit=await json(stateFile).catch(error=>{if(error.code==='ENOENT') return {history:{},rotation:0}; throw error})
const artists=core.members.filter(m=>m.feature)
const dimensionIds=new Set(core.dimensions.map(d=>d.id))
const memberIds=new Set(core.members.map(m=>m.id))
const inbox=await json(new URL('content/inbox.json',root))
const albumLinks=await json(new URL('content/member-photos/links.json',root))
const initialPhotos=oldArchive.photos.filter(p=>p.origin==='sony')

async function snapshot(label,fn) {
  try {
    const value=await fn()
    const count=Array.isArray(value)?value.length:undefined
    sources.push({label,status:'ok',count})
    return value
  } catch (error) {
    sources.push({label,status:'retained'})
    console.warn(`${label}: ${error.message}`)
    return null
  }
}

async function channelUploads(label,file,href,owner,descriptions){
  if(fixture||pinned)return snapshot(label,async()=>parseRss(await webText(file,href),owner,resolveMember,eras,core.members,descriptions))
  const result=await readUploads({owner,previous:owner===channel?oldVideo.items:[],key:process.env.ARCHIVE_YOUTUBE_API_KEY,
    decode:({xml,rows})=>{
      if(xml){
        // Only commit descriptions once this feed passes all identity and publication checks.
        const received=new Map()
        const parsed=new Map(parseRss(xml,owner,resolveMember,eras,core.members,received).map(v=>[v.id,v]))
        const valid=rows.map(({id,published})=>{
          const item=parsed.get(id)
          if(item?.published!==published)throw Error('Inconsistent RSS metadata')
          return item
        })
        for(const {id} of rows)if(received.has(id))descriptions?.set(id,received.get(id))
        return valid
      }
      return rows.map(row=>{
        const {id,published}=row,title=clean(row.title),date=kstDate(published)
        const members=titleMembers(title,core.members,date,true)
        const kind=classifyVideo(title,undefined,undefined,true)
        return {id,title,date,published,members,...(members.length?{memberBasis:'title'}:{}),kind,official:true,
          channel:owner===channel?'tripleS official':'1theK Originals',...eras(title),
          signalKind:kind==='signal' && /\bLIVE\b/i.test(title)?'LIVE':undefined}
      })
    }})
  for(const {via,status,count} of result.attempts){
    const source=via==='rss'?label:label.replace(/(?:YouTube )?RSS$/,via==='api'?'YouTube Data API':'YouTube uploads RSS')
    sources.push({label:source,checkedAt:new Date().toISOString(),status:status==='ok'?'ok':'retained',count,...(status==='stale'?{reason:'stale'}:{})})
  }
  console.log(label,JSON.stringify({status:result.status,via:result.via,attempts:result.attempts}))
  if(!result.value)console.warn('::warning::'+label+' '+result.status+', keeping previous videos')
  return result.value||[]
}

async function fromRepo(repository,path) {
  if (fixture) return readFile(resolve(fixture,'upstream',repository,path),'utf8')
  const {branch,revision}=cfg.repositories[repository]
  return (await fetchBody(`https://raw.githubusercontent.com/bbangshion/${repository}/${pinned?revision:branch}/${path}`)).toString('utf8')
}
const upstreamJson=async (repo,path)=>JSON.parse(await fromRepo(repo,path))
const webText=async (path, href)=>fixture?readFile(resolve(fixture,path),'utf8'):(await fetchBody(href,{limit:22_000_000})).toString('utf8')

async function tree(repo) {
  try {
    const {branch,revision}=cfg.repositories[repo]
    const ref=pinned?revision:branch
    const raw=fixture ? await readFile(resolve(fixture,`${repo}-tree.json`),'utf8'):
      (await fetchBody(`https://api.github.com/repos/bbangshion/${repo}/git/trees/${ref}?recursive=1`,{limit:2_000_000,
        headers:process.env.GITHUB_TOKEN?{Authorization:`Bearer ${process.env.GITHUB_TOKEN}`}:{}})).toString('utf8')
    const content=JSON.parse(raw)
    if(content.truncated)throw Error('Incomplete upstream file list')
    return {branch:ref, images:new Set(content.tree.filter(r=>r.type==='blob' && r.path.startsWith('public/')).map(r=>r.path))}
  } catch {
    // If the remote tree is unavailable, retain only previously checked asset
    // paths belonging to this repository and revision.
    const {branch,revision}=cfg.repositories[repo]
    const ref=pinned?revision:branch
    const prefix='https://raw.githubusercontent.com/bbangshion/'+repo+'/'+ref+'/'
    const images=new Set()
    for(const row of oldArchive.photos)for(const url of [row.image,row.original]){
      if(url?.startsWith(prefix+'public/'))images.add(url.slice(prefix.length))
    }
    return {branch:ref,images}
  }
}

async function personal(member) {
  const repo=`${member.slug}-archive`
  const [photos,videos,activity,files]=await Promise.all([
    snapshot(`${member.en} 사진`,()=>upstreamJson(repo,'public/data/photos.json')),
    snapshot(`${member.en} 영상`,()=>upstreamJson(repo,'public/data/films.json')),
    snapshot(`${member.en} 타임라인`,()=>upstreamJson(repo,`public/data/${member.slug}-activities.json`)),
    tree(repo),
  ])
  return { photos:archivePhotos(photos,repo,member,eras,files), videos:archiveVideos(videos,member,eras),
    events:arr(activity?.activities).filter(r=>r.kind!=='concert' && !/^(?:s\d+ .+ 공개|.+ 멤버 공개)$/i.test(clean(r.title?.ko)) && r.kind!=='release')
      .map(r=>normalizeEvent(r,eras,member.id)).filter(Boolean).map(r=>({...r,origin:repo})) }
}

async function sonyPhotos() {
  const notices=new Map(initialPhotoNotices.map(item=>[item.id,item]))
  const discovery=await snapshot('Sony Music Japan 공지',async()=>{
    const raw=await webText('sony-news.json','https://www.sonymusic.co.jp/json/v2/artist/tripleS/information/start/0/count/30/callback/artist_news')
    const body=raw.trim().match(/^artist_news\(([\s\S]+)\);?$/)?.[1] || raw
    const items=JSON.parse(body)?.items
    if (!Array.isArray(items) || !items.length) throw new Error('Unexpected notice feed')
    return items
  })
  for (const entry of discovery || []) {
    const id=Number(entry.id)
    if (Number.isInteger(id) && /アーティスト写真|コンセプトフォト|写真公開|ポスター公開|フィナーレ/.test(entry.title || '')) {
      notices.set(id,notices.get(id) || {id,date:date(entry.date),type:/ポスター/.test(entry.title)?'poster':/フィナーレ/.test(entry.title)?'tour-photo':undefined})
    }
  }
  const photos=(await mapLimit([...notices.values()].sort((a,b)=>b.id-a.id).slice(0,14),5,async notice=>{
    const href=`https://www.sonymusic.co.jp/artist/tripleS/info/${notice.id}`
    return await snapshot(`Sony Music ${notice.id}`,async()=>{
      const rows=parseSonyPhotos(await webText(`sony-${notice.id}.html`,href),notice,core,href)
      if(!rows.length)throw Error('No verified notice photos')
      return rows
    })||[]
  })).flat()
  const schedule=(discovery || []).flatMap(entry=>{
    const id=Number(entry.id)
    const headline=clean(load(String(entry.title || '')).text())
    if (!Number.isInteger(id) || /日程変更|延期|先行|来場|特典|販売|チケット/.test(headline)) return []
    const label=headline.match(/(?:「([^」]+)」|〈([^〉]+)〉)/)?.slice(1).find(Boolean)
    const when=headline.match(/(20\d{2})年(\d{1,2})月(\d{1,2})日(?:（[^）]+）)?(?:に)?(発売|配信|開催)/)
    const officialDate=when && date(`${when[1]}-${when[2].padStart(2,'0')}-${when[3].padStart(2,'0')}`)
    if (!label || !officialDate || /LOVE\s*&\s*POP/i.test(label)) return []
    return [{id:`sony-event-${id}`,date:officialDate,title:clean(label),source:`https://www.sonymusic.co.jp/artist/tripleS/info/${id}`,
      type:when[4]==='開催'?'tour':'release',status:'announced',detail:'Sony Music Japan 공식 공지',countdown:when[4]!=='開催'}]
  }).map(row=>normalizeEvent(row,eras)).filter(Boolean)
  return {photos,schedule}
}

const photoIdentity = p=>p.origin==='official-profile'?p.id:(p.original || p.image || p.id).split('?')[0]
function mergePhotos(photos) {
  const map=new Map()
  for (const row of photos) {
    const identity=photoIdentity(row)
    const existing=map.get(identity)
    if (!existing) map.set(identity,row)
    else map.set(identity,{...row,...existing,members:listIds([...existing.members,...row.members])})
  }
  return [...new Map([...map.values()].sort(sortNewest).reverse().map(row=>[row.id,row])).values()].sort(sortNewest)
}

function basePhotos() {
  return core.members.flatMap(m=>[
    {id:`portrait-${m.id.toLowerCase()}`,kind:'photo',title:`${m.ko} · ASSEMBLE24`,date:'2024-05-08',members:[m.id],
      source:m.portrait.source,image:m.portrait.image,high:m.portrait.high,credit:m.portrait.credit,era:'ASSEMBLE24',dimension:'assemble24'},
    ...(m.officialPost?[{id:`andless-reference-${m.id.toLowerCase()}`,kind:'photo',title:`${m.ko} · ANDLESS 콘셉트 포토`,
      date:m.officialDate,members:[m.id],source:m.officialPost,credit:'tripleS official',era:'Andless',dimension:'assemble26'}]:[]),
  ])
}

function normalizeInbox() {
  const photos=arr(inbox.photos).map(row=>({ ...row, id:row.id || `photo-${hash(row.source+'|'+row.image)}`,kind:'photo',date:date(row.date),
    title:clean(row.title),source:url(row.source),image:resource(row.image),original:resource(row.original || row.image),
    members:listIds(row.members), optimize:row.optimize===true,origin:'inbox' }))
  const videos=arr(inbox.videos).map(row=>({...row,id:videoId(row.id),title:clean(row.title),date:date(row.date),members:listIds(row.members),official:row.official===true}))
  const events=arr(inbox.events).map(row=>normalizeEvent(row,eras,undefined,false,true)).filter(Boolean)
  if (events.length!==arr(inbox.events).length) throw new Error('Invalid event in content/inbox.json')
  return {photos,videos,events}
}

import {detachDescription,refreshDescriptions,updateFallback} from './lib/descriptionCredits.mjs'
import {creditsForSync} from './lib/publicCredits.mjs'
import {review,measure} from './lib/review145.mjs'
import {applyExplorer} from './lib/explorer.mjs'
import {uniqueShows,withReviewedTags} from './lib/review932.mjs'
function mergeEvents(parts) {
  parts=uniqueShows(parts)
  const ids=new Set()
  const keys=new Set()
  return parts.filter(row=>{
    const signature=`${row.date}:${key(row.title)}:${row.type}`
    if (ids.has(row.id) || keys.has(signature)) return false
    keys.add(signature);ids.add(row.id)
    return true
  }).sort(sortNewest)
}

function checkData(archive,videos,latest) {
  const check=(rows,name,validator)=>{
    if (!Array.isArray(rows) || rows.length===0) throw new Error(`Missing ${name}`)
    const ids=new Set()
    for (const row of rows) {
      if (!row || !/^[a-zA-Z0-9:_-]{3,144}$/.test(row.id) || !row.title || (row.date && !date(row.date) && name!=='Gravity') ||
        (row.members && (!Array.isArray(row.members) || row.members.some(id=>!memberIds.has(id)))) ||
        (row.dimension && !dimensionIds.has(row.dimension)) || ids.has(row.id) || !validator(row)) throw new Error(`Invalid or duplicated ${name}: ${row?.id || '(missing id)'}`)
      ids.add(row.id)
    }
  }
  if (core.members.length!==24 || core.members.some((m,i)=>m.id!==`S${String(i+1).padStart(2,'0')}` || !m.fullNameEn || !/^#[0-9a-f]{6}$/i.test(m.color) || !date(m.birth) || !date(m.reveal))) throw new Error('Incomplete S01–S24 member index')
  if ([archive,videos,latest].some(value=>value.schema!==1)) throw new Error('Snapshot schema mismatch')
  check(archive.photos,'photos',r=>r.kind==='photo' && url(r.source) && (!r.image || resource(r.image)) && (!r.high || resource(r.high)) && (!r.original || resource(r.original)))
  check(archive.objekts,'Objekts',r=>r.kind==='objekt' && r.season && r.klass && r.serial && url(r.source) && (!r.image || resource(r.image)))
  check(videos.items,'videos',r=>validRoster(r.members) && (r.tagged===undefined||validRoster(r.tagged)) && videoId(r.id) && ['signal','stage','fancam','official','fan'].includes(r.kind) && typeof r.official==='boolean')
  // Enforce the actual member-media-index input before writing a snapshot.
  try { fromFeed('videos',videos) } catch (err) {
    const invalid=[]
    for (const row of videos.items) {
      try { fromFeed('videos',{schema:1,items:[row]}) }
      catch { if (/^[a-zA-Z0-9_-]{11}$/.test(row.id)) invalid.push(row.id) }
    }
    console.error('::error title=WAV 22.0.1::Invalid videos snapshot. Check video IDs '+invalid.slice(0,8).join(', '))
    throw err
  }
  check(latest.events,'events',r=>date(r.date) && url(r.source))
  check(latest.gravity,'Gravity',r=>/^\d{4}(?:-\d\d)?$/.test(r.date) && url(r.source) && Array.isArray(r.candidates) && r.result)
  const totals=latest.totals
  if (totals.photos!==archive.photos.length || totals.objekts!==archive.objekts.length || totals.videos!==videos.items.length || totals.signal!==videos.items.filter(r=>r.kind==='signal').length) throw new Error('Snapshot counts disagree')
  if (archive.objekts.length<10000 || videos.items.filter(r=>r.kind==='signal').length<1000) throw new Error('Collection or SIGNAL coverage below baseline')
  if (latest.photos.some(r=>!archive.photos.some(photo=>photo.id===r.id)) || latest.videos.some(r=>!videos.items.some(video=>video.id===r.id))) throw new Error('Home feed references missing records')
}

if (verifyOnly) {
  checkData(oldArchive,oldVideo,oldLatest)
  verifyCompetitions(oldGravity,oldBadgeWar,core,oldVideo)
  const fanRows=oldVideo.items.filter(v=>v.fanFocus)
  const uploads=oldVideo.items.flatMap(v=>[v.id,...(v.alternateIds??[])])
  if(new Set(uploads).size!==uploads.length||uploads.some(v=>!videoId(v)))throw Error('Duplicate or invalid upload ID')
  if(new Set(fanRows.filter(v=>!v.unavailable).flatMap(v=>v.members)).size!==24||
    fanRows.some(v=>v.members.length!==1||v.kind!=='fancam'||v.official||v.broadcast||!v.channel))throw Error('Review individual fan camera assignments')
  if(reconcilePhotos(oldArchive.photos,core.members,albumLinks).length!==oldArchive.photos.length)throw Error('Repeated gallery sources')
  const report=await checkCoverage(core,oldArchive,oldVideo,resolve(disk,'public'))
  assertCoverage(report)
  if (JSON.stringify(oldLatest.coverage)!==JSON.stringify(report)) throw new Error('Member coverage report is out of date')
  if (oldLatest.syncedAt && (!/^\d{4}-\d\d-\d\dT/.test(oldLatest.syncedAt) || !Number.isFinite(Date.parse(oldLatest.syncedAt)))) throw new Error('Invalid sync timestamp')
  console.log(`Verified ${report.members.length}/24 profiles, dimensions, photos and videos, ${oldGravity.items.length} Gravity records and ${oldBadgeWar.seasons.reduce((n,season)=>n+season.episodes.length,0)} Badge War videos`)
  const assets=[...oldArchive.photos.flatMap(r=>[r.image,r.high,r.original]),...oldArchive.objekts.flatMap(r=>[r.image,r.high])].filter(local)
  await mapLimit([...new Set(assets)],20,async path=>{
    if (!(await stat(resolve(disk,'public',path))).size) throw new Error(`Empty media asset: ${path}`)
  })
  console.log(`Verified ${oldArchive.photos.length} photo records, ${oldArchive.objekts.length} Objekts, ${oldVideo.items.length} videos, ${oldLatest.events.length} dated records`)
} else {
  let referenceRows=[]
  const descriptions=new Map()
  const [objektRaw,signalRaw,calendar,rss,profile,sony,privateArchives,freshGravity,badgeRssEntries]=await Promise.all([
    snapshot('Objekt · objekt.top',async()=>{
      const raw=JSON.parse(await webText('objekt-live.json',objektApi))
      const parsed=normalizeObjects(raw,resolveMember,eras).filter(r=>!r.date || r.date<=day)
      if (parsed.length<Math.max(10000,Math.floor(oldArchive.objekts.length*.97)) || new Set(parsed.map(r=>r.id)).size!==parsed.length) throw new Error('Invalid coverage or duplicate Objekt slugs')
      const accepted=new Set(parsed.map(x=>x.id))
      if(Array.isArray(raw.collections))referenceRows=raw.collections.filter(x=>x.artist==='triples'&&
        accepted.has(x.slug)&&/^[a-z0-9-]{3,115}$/.test(x.slug)&&['online','offline'].includes(x.onOffline)&&typeof x.hasAudio==='boolean')
        .map(x=>[x.slug,x.onOffline,x.hasAudio]).sort((a,b)=>a[0].localeCompare(b[0],'en'))
      return parsed
    }),
    snapshot('SIGNAL · WAV ARCHIVE',()=>upstreamJson('wav-archive',cfg.files.signal)),
    snapshot('공식 일정 · WAV ARCHIVE',()=>upstreamJson('wav-archive',cfg.files.calendar)),
    channelUploads('tripleS official · YouTube RSS','yt-feed.xml',ytRss,channel,descriptions),
    snapshot('tripleS Japan · 공식 프로필',async()=>{
      const rows=parseProfilePhotos(await webText('official-profile.html',officialProfile),core)
      if(!fixture && (rows.length!==core.members.length||new Set(rows.map(r=>r.id)).size!==rows.length||
        new Set(rows.map(r=>r.image)).size!==rows.length))throw Error('Incomplete or duplicated member portraits')
      return rows
    }),
    sonyPhotos(),
    Promise.all(artists.map(personal)),
    snapshot('COSMO Gravity · Apollo',()=>liveGravities(mergeGravities(gravitySeed,oldGravity,[]),core.members,day,
      fixture?href=>webText(href.endsWith('/gravity')?'apollo-index.html':`apollo-${href.split('/').pop()}.html`,href):undefined)),
    channelUploads('배지전쟁 · 1theK Originals RSS','badge-rss.xml',badgeRss,badgeChannel),
  ])
  const gravities=mergeGravities(gravitySeed,oldGravity,freshGravity || [],core)
  const badgeWar=updateBadgeWar(badgeSeed,oldBadgeWar,badgeRssEntries || [],day)
  const corrections=normalizeInbox()
  const objektFallback=objektRaw?[]:await snapshot('Objekt · WAV ARCHIVE 백업',async()=>normalizeObjects(await upstreamJson('wav-archive',cfg.files.objekt),resolveMember,eras).filter(r=>!r.date || r.date<=day))
  const objektMap=new Map(oldArchive.objekts.map(r=>[r.id,r]))
  for (const row of objektRaw || objektFallback || []) objektMap.set(row.id,row)
  const objects=[...objektMap.values()].sort(sortNewest)
  const portraits=await portraitsForSync(oldArchive.photos.filter(p=>!isExtension(p)))
  const photos=mergePhotos([...corrections.photos,...(profile || []),...sony.photos,...initialPhotos,...privateArchives.flatMap(r=>r.photos),...basePhotos(),
    ...oldArchive.photos.filter(p=>!p.collection && !((profile || []).length && p.origin==='official-profile'))]).filter(r=>!r.date || r.date<=day)
  const officialIndex=[]
  const youtubeKey=fixture||pinned?null:process.env.ARCHIVE_YOUTUBE_API_KEY
  const expand=!fixture&&!pinned&&process.env.ARCHIVE_VIDEO_EXPANSION==='on'
  const [additionalPictures,additionalClips]=expand
    ?await mediaDiscovery(oldArchive,oldVideo,core.members,day,youtubeKey):[[],[]]
  const secretIndex=await uploads(youtubeKey,fetch,officialIndex)
  const extra=await additions(oldVideo.items,core.members,day,process.env.ARCHIVE_VIDEO_EXPANSION==="on"?youtubeKey:null,officialIndex)
  const uploadTitles=new Map(oldVideo.items.filter(v=>v.rss && v.title).map(v=>[v.id,v.title]))
  const added193=verifiedCameras193([...oldVideo.items,...corrections.videos],core.members,day)
  const accept193=cameraGuard193([...oldVideo.items,...corrections.videos,...added193])
  const filtered193=[...extra,...additionalClips].filter(v=>v.kind!=='fancam'||accept193(v))
  const baseVideos=mergeVideos([...corrections.videos,...badgeVideos(badgeWar), ...normalizeSignal(signalRaw,eras), ...(rss || []),
    ...core.releases.flatMap(release=>release.tracks.filter(t=>t.video).map(track=>({id:track.video,title:uploadTitles.get(track.video)||track.title,kind:'official',official:true,
      date:release.date,members:track.members.length?track.members:release.members,era:release.title,dimension:release.dimension,channel:'tripleS official'}))),
    ...featuredVideos.map(v=>({...v,members:[],official:true,channel:'tripleS official'})),...privateArchives.flatMap(r=>r.videos),...oldVideo.items.map(detachDescription),...added193,...filtered193]
    .filter(r=>!r.date || r.date<=day))

  const broadcastVideos=await withBroadcasts(baseVideos,day,core.members,
    core.releases.flatMap(r=>r.tracks.map(track=>track.title)),pinned || fixture?'':process.env.ARCHIVE_YOUTUBE_API_KEY)
  const registry=await loadIndex(core.members,day)
  const saved=oldVideo.items.filter(v=>v.fanFocus&&v.members.length===1).map(v=>({
    id:v.id,member:v.members[0],title:v.title,channel:v.channel,shot:v.dateBasis==='title'?v.date:undefined,
    upload:v.published??(v.dateBasis==='published'?v.date:undefined)
  }))
  const key=!fixture&&!pinned&&process.env.ARCHIVE_FOCUS_DISCOVERY!=='off'&&process.env.ARCHIVE_YOUTUBE_API_KEY
  const discovered=key?await discoverFanFocus(core.members,Date.now(),key,fetch,!saved.length,baseVideos):[]
  const {combine}=await import('./programs.mjs')
  const {default:programs}=await import('../src/data/programs.json',{with:{type:'json'}})
  const sourceVideos=combine(consolidateVideos(broadcastVideos,[...saved,...registry,...newFocus193([...broadcastVideos,...registry],discovered)],core.members,day),programs.clips.filter(clip=>!corrections.videos.some(edit=>edit.id===clip.id)),day)
  console.log('Verified member cameras added',added193.length)
  console.log('Fan camera · '+sourceVideos.filter(v=>v.fanFocus).length+' titles · '+discovered.length+' API matches')
  const known=new Set([...oldArchive.photos,...oldArchive.objekts].flatMap(r=>[r.original,r.image,r.source,r.back]))
  oldVideo.items.forEach(r=>known.add(`https://i.ytimg.com/vi/${r.id}/hqdefault.jpg`))
  oldLatest.events?.forEach(r=>known.add(r.source))
  oldGravity.items.forEach(r=>known.add(r.source))
  const badgeIds=new Set(badgeVideos(badgeWar).map(row=>row.id))
  const audit=skipAudit?{...oldAudit,checked:0,unverified:0,broken:new Set(Object.values(oldAudit.history).filter(r=>r.misses>=2).map(r=>r.href))}:
    await auditMedia({entries:[...photos.flatMap(r=>[{href:r.original || r.image,image:true,preferred:r.optimize},{href:r.source}]),
      ...objects.map(r=>({href:r.image,image:true})),...sourceVideos.flatMap(r=>[{href:`https://i.ytimg.com/vi/${r.id}/hqdefault.jpg`,image:true,preferred:r.date && r.date>=day.slice(0,8)+'01'},
        ...(r.rss||badgeIds.has(r.id)?[{href:`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${r.id}&format=json`,preferred:true}]:[])]),
      ...editorialEvents.map(r=>({href:r.source})),...corrections.events.map(r=>({href:r.source})),
      ...gravities.items.map(row=>({href:row.source})),...badgeWar.seasons.map(row=>({href:row.source}))],previous:oldAudit.history,
      known,rotation:oldAudit.rotation,limit:Number.isInteger(limit)&&limit>0?limit:180})
  const oldPhotos=new Map(oldArchive.photos.map(r=>[r.id,r]))
  const photoRecords=(await mapLimit(photos,8,async row=>{
    if (audit.broken.has(row.original || row.image)) {
      if (local(oldPhotos.get(row.id)?.image)) return oldPhotos.get(row.id)
      return {...row,image:undefined,high:undefined,unavailable:true}
    }
    if (!row.optimize) return row
    return optimize(row,disk,oldPhotos.get(row.id))
  })).map(({optimize:_optimize,...record})=>record)
  const objectRecords=objects.map(row=>audit.broken.has(row.image)?{...row,image:audit.broken.has(row.original)?undefined:row.original,unavailable:true}:row)
  const videoRecords=includeSecretBase(sourceVideos.map(withReviewedTags),core.members,day,secretIndex).map(row=>audit.broken.has(`https://i.ytimg.com/vi/${row.id}/hqdefault.jpg`)?{...row,unavailable:true}:({...row,unavailable:undefined}))

  const releaseEvents=core.releases.filter(r=>!r.upcoming && r.id!=='baby-flower' && r.id!=='dream-drip' && r.kind!=='instrumental')
    .map(r=>({id:`release-${r.id}`,title:r.title,date:r.date,source:r.source,type:'release',status:'confirmed',members:r.members,dimension:r.dimension,
      detail:r.tracks.find(t=>t.lead)?.title || r.artist,featured:['andless','i-want-you-to-know','see-you','love-pop-pt1','beyond-beauty'].includes(r.id) || undefined}))
  const revealEvents=core.members.map(m=>({id:`${m.id.toLowerCase()}-reveal`,title:`${m.id} ${m.ko} 공개`,date:m.reveal,source:m.revealSource,type:'milestone',status:'confirmed',members:[m.id]}))
  const editorial=editorialEvents.map(r=>{const event=normalizeEvent(r,eras,null,r.type==='tour' && /andless-tour/.test(r.id));
    return {...event,members:core.dimensions.find(d=>d.id===r.dimension)?.members || []}
  })
  const calendarEvents=arr(calendar?.events).map(r=>normalizeEvent(r,eras)).filter(r=>r && !/andless|love\s*&\s*pop|welcome to heaven|see you/i.test(r.title) && !/day 1 출연/i.test(r.title) || r?.id==='wa-2026-12-06-25')
  const events=schedule121(mergeEvents([...corrections.events,...editorial,...releaseEvents,...revealEvents,...privateArchives.flatMap(r=>r.events),...calendarEvents,...sony.schedule,
    ...arr(oldLatest.events).filter(r=>!corrections.events.some(item=>item.id===r.id))]))
  const dream=core.releases.find(x=>x.id==='dream-drip')
  if(dream?.upcoming || !dream || events.filter(x=>x.id==='aura-dream-release').length!==1)throw Error('Review Dream Drip status or calendar')
  const gravity = [...new Map([...curatedGravity,...arr(inbox.gravity)].map(row=>[row.id,row])).values()].sort(sortNewest)
  const combined=mergePhotos([...photoRecords,...portraits.photos])
  const archive={schema:1,photos:reconcilePhotos(mergeAppearances(combined,portraits.appearances),core.members,albumLinks),objekts:objectRecords}
  const videos={schema:1,items:videoRecords}
  if(!fixture&&!pinned){
    const dates216=await repairDates216(videos.items,oldVideo.items,youtubeKey)
    if(dates216.kept||dates216.added)videos.items.sort(sortNewest)
  }
  const blog=await json(new URL('content/official-blog.json',root))
  archive.photos=expandPhotos(archive.photos,core,blog,day)
  console.log('Chemi Explorer',applyExplorer(archive,videos,day,blog.posts,await creditsForSync(!fixture&&!pinned&&process.env.ARCHIVE_CHEMI_REFRESH!=='off')))
  console.log('Reviewed photos & credits',review(archive,videos,core,day))
  console.log('Media v16',growMedia(archive,videos,core,day,{oldPhotos:oldArchive.photos,fresh:additionalPictures}))
  archive.photos=officialPhotos(archive.photos,core.members,day)
  archive.photos=newYear192(roomPhotos(archive.photos,core.members,day),day)
  console.log('COSMO Room public references',archive.photos.filter(p=>p.origin==='cosmo-room').length)
  stages191(events,videos.items,pinned||fixture?undefined:await findStage191(events,day))
  const keywords220=new Map()
  const castReport=await refreshDescriptions(videos.items,core.members,day,{old:oldVideo.items,rss:descriptions,key:youtubeKey,fetcher:collectKeywords220(keywords220)})
  const linked=connectPrints(archive.photos)
  if(!fixture)await cachePrints()
  if(!fixture)try{await cacheWeekly(resolve(disk,'public'))}
  catch{console.warn('Weekly originals unavailable, retaining the exhibition prints')}
  if(!fixture)try{
    await monthly164({archive,day,root:resolve(disk,'public'),seconds:210})
  }catch{console.warn('Monthly photo edition deferred. Keeping the previous issue.')}
  const credits=corroborate(videos.items,core.members,day)
  archive.photos=pressPhotos194(archive.photos,core.members,day)
  videos.items=programmes194(videos.items,day)
  const videoAudit=reconcile220(videos.items,core,keywords220,process.env,oldVideo.items)
  console.log('WAV 22 cast',videoAudit.total,'reviewed',videoAudit.updates.length,'updates',videoAudit.pending.length,'unattributed')
  await audit162({archive,videos,previous:oldArchive.objekts,current:objektRaw,linked,credits,broken:audit.broken})
  console.log('Description credits',castReport)
  if(process.env.GITHUB_STEP_SUMMARY){
    const {appendFile}=await import('node:fs/promises')
    await appendFile(process.env.GITHUB_STEP_SUMMARY,
      '\n### 영상 설명란 점검\n\n출연 미등록 후보 '+castReport.missing+'편 중 '+castReport.credited+'편에 멤버를 연결했습니다.\n\n'+
      '개별 태그 없음 '+castReport.none+' · 전원 목록 '+castReport.roster+' · 검토 필요 '+castReport.review+' · 설명 미조회 '+castReport.pending+'\n\n'+
      '이번 RSS '+castReport.rss+' · YouTube API '+castReport.api+' · 요청 실패 '+castReport.failed+'\n'+
      (!youtubeKey&&castReport.pending?'\n기존 영상의 추가 조회에는 ARCHIVE_YOUTUBE_API_KEY 설정이 필요합니다.\n':''))
  }
  console.log('Media audit',measure(archive.photos,videos.items))
  const {report:coverage,repaired}=await repairCoverage(core,archive,videos,resolve(disk,'public'))
  assertCoverage(coverage)
  if (repaired.length) console.log('Repaired member media links:',repaired)
  const received=sources.some(source=>source.status==='ok')
  const syncedAt=received && !fixture && !pinned ? new Date().toISOString() : oldLatest.syncedAt
  const latest={schema:1,editorialDate:baseline,asOf:received?day:oldLatest.asOf || baseline,syncedAt,coverage,events,gravity,
    ...highlights186(archive,videos,day,new Date().toISOString()),
    officialPortraits:Object.fromEntries(archive.photos.filter(r=>r.origin==='official-profile' && r.image).map(r=>[r.members[0],r])),
    totals:{photos:archive.photos.length,objekts:archive.objekts.length,videos:videos.items.length,signal:videos.items.filter(r=>r.kind==='signal').length},
    sources:sources.sort((a,b)=>a.label.localeCompare(b.label,'ko')),
  }
  checkData(archive,videos,latest)
  verifyCompetitions(gravities,badgeWar,core,videos)
  if(!fixture&&!pinned&&objektRaw&&new Set(referenceRows.map(x=>x[0])).size===referenceRows.length)
    await markEditions(oldArchive.objekts,objectRecords,referenceRows,day)
  const products={archive,videos,gravity:gravities,'badge-war':badgeWar,latest}
  for (const [name,item] of Object.entries(products)) await atomically(fileURLToPath(dataFile(name)),jsonText(item))
  await atomically(fileURLToPath(stateFile),jsonText({history:audit.history,rotation:audit.rotation}))
  await atomically(resolve(disk,'src','data','core.json'),jsonText(core))
  if (pinned || !await stat(resolve(disk,'src','data','fallback.json')).catch(()=>false)) {
    const seeds={...latest,events:events.filter(e=>e.featured || e.countdown || e.date.startsWith('2026-12') || e.date.startsWith('2027') || e.id.endsWith('-reveal')),
      photos:latest.photos.slice(0,6),videos:latest.videos.slice(0,12),sources:[]}
    const fallbackArchive={schema:1, photos:mergePhotos([...latest.photos,...basePhotos()]),objekts:
      [...new Map(core.members.flatMap(m=>objectRecords.filter(o=>o.members.includes(m.id)).slice(0,4)).map(o=>[o.id,o])).values()]}
    const fallbackVideos={schema:1,items:mergeVideos([...seeds.videos,...videos.items.filter(r=>r.kind==='signal').slice(0,32),
      ...videos.items.filter(r=>r.official && r.dimension).slice(0,20)])}
    await atomically(resolve(disk,'src','data','fallback.json'),jsonText({latest:seeds,archive:fallbackArchive,videos:fallbackVideos}))
  }
  const seedPath=resolve(disk,'src','data','fallback.json')
  const fallback=await json(seedPath)
  const offlineIds=new Set([...badgeIds,...gravities.items.flatMap(row=>row.targets.filter(target=>target.type==='video').map(target=>target.id))])
  const mergedFallback={
    ...fallback,
    latest:offline186(fallback.latest,latest),
    videos:{schema:1,items:mergeVideos([...videos.items.filter(row=>offlineIds.has(row.id)),...fallback.videos.items.map(withReviewedTags)])},
  }
  updateFallback(mergedFallback,videos.items)
  fallback220(mergedFallback,videos.items)
  if (jsonText(fallback)!==jsonText(mergedFallback)) await atomically(seedPath,jsonText(mergedFallback))
  const referenced=new Set([...archive.photos.flatMap(r=>[r.image,r.high,r.original]),
    ...arr((await json(new URL('src/data/fallback.json',root))).latest.photos).flatMap(r=>[r.image,r.high,r.original]),
    ...Object.values((await json(new URL('src/data/fallback.json',root))).latest.officialPortraits).flatMap(r=>[r.image,r.high])].filter(local).map(p=>basename(p)))
  const cache=resolve(disk,'public','media','cache')
  for (const file of await readdir(cache).catch(()=>[])) if (/^[a-z0-9-]+-(384|960)\.webp$/.test(file) && !referenced.has(file)) await rm(resolve(cache,file))
  console.log(JSON.stringify({coverage:latest.totals,events:events.length,gravity:gravities.items.length,badgeWar:badgeIds.size,coverageIssues:coverage.issues.length,syncedAt,audited:audit.checked,unverified:audit.unverified,broken:audit.broken.size,sources:latest.sources},null,2))
}
