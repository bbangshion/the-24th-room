import { stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { date, listIds, local, mergeVideos, resource, sortNewest, url, videoId } from './records.mjs'

function revealId(member) {
  const value=member?.revealVideo
  if (videoId(value)) return value
  try {
    const link=new URL(value)
    if (link.protocol!=='https:' || !['www.youtube.com','youtu.be'].includes(link.hostname)) return
    return videoId(link.searchParams.get('v') || link.pathname.split('/').pop())
  } catch { return }
}

function fields(member, dimensions) {
  return Boolean(
    member.ko && member.en && member.ja && member.fullName && member.fullNameEn &&
    /^#[0-9a-f]{6}$/i.test(member.color) && date(member.birth) && date(member.reveal) &&
    revealId(member) && url(member.revealSource) && dimensions.some(row=>row.id===member.representative),
  )
}

export async function checkCoverage(core, archive, videos, publicDir) {
  const localResults = new Map()
  async function checkAsset(value) {
    if (!resource(value)) return false
    if (!local(value)) return Boolean(url(value))
    if (!localResults.has(value)) localResults.set(value,stat(resolve(publicDir,value)).then(file=>file.isFile() && file.size>0).catch(()=>false))
    return localResults.get(value)
  }
  const roster = new Map(core.members.map(member=>[member.id,{photos:0,videos:0}]))
  for (const photo of archive.photos) {
    if (!photo.members.length || photo.unavailable || !url(photo.source) || !await checkAsset(photo.image) && !await checkAsset(photo.high) && !await checkAsset(photo.original)) continue
    for (const id of new Set(photo.members)) {
      const counts=roster.get(id)
      if (counts) counts.photos++
    }
  }
  for (const video of videos.items) {
    if (video.unavailable || !videoId(video.id)) continue
    for (const id of new Set(video.members)) {
      const counts=roster.get(id)
      if (counts) counts.videos++
    }
  }
  const issues=[]
  const members=core.members.map((member,index)=>{
    const dimensions=core.dimensions.filter(row=>row.members.includes(member.id) && resource(row.source))
    const profile=member.id===`S${String(index+1).padStart(2,'0')}` && member.index===index+1 && fields(member,dimensions)
    const {photos,videos}=roster.get(member.id)
    if (!profile) issues.push({id:member.id,field:'profile'})
    if (!dimensions.length) issues.push({id:member.id,field:'dimension'})
    if (!photos) issues.push({id:member.id,field:'photo'})
    if (!videos) issues.push({id:member.id,field:'video'})
    return {id:member.id,profile,dimensions:dimensions.length,photos,videos}
  })
  return {schema:1,members,issues}
}

export async function repairCoverage(core, archive, videos, publicDir) {
  let report=await checkCoverage(core,archive,videos,publicDir)
  const repaired=[]
  const photos=new Map(archive.photos.map(row=>[row.id,row]))
  let videoRows=videos.items
  for (const issue of report.issues) {
    const member=core.members.find(item=>item.id===issue.id)
    if (issue.field === 'photo' && member?.portrait) {
      const portrait=member.portrait
      const candidates=[portrait.image,portrait.high].filter(local)
      const checks=await Promise.all(candidates.map(path=>stat(resolve(publicDir,path)).then(file=>file.isFile() && file.size>0).catch(()=>false)))
      const image=candidates.find((_,index)=>checks[index])
      if (!image || !url(portrait.source)) continue
      const id=`portrait-${issue.id.toLowerCase()}`
      photos.set(id,{id,title:`${member.ko} · ASSEMBLE24`,kind:'photo',date:'2024-05-08',members:[member.id],
        image,source:portrait.source,credit:portrait.credit,era:'ASSEMBLE24',dimension:'assemble24'})
      repaired.push(issue)
    }
    const id=issue.field==='video' ? revealId(member) : undefined
    if (id && url(member.revealSource)) {
      const prior=videoRows.find(row=>row.id===id)
      if (prior?.unavailable) continue
      const reveal=prior ? {...prior,members:listIds([...prior.members,member.id])} : {
        id,title:`${member.id} ${member.ko} · 공식 공개`,date:member.reveal,members:[member.id],
        kind:'official',official:true,channel:'tripleS official',
      }
      videoRows=mergeVideos([reveal,...videoRows])
      repaired.push(issue)
    }
  }
  if (repaired.length) {
    archive.photos=[...photos.values()].sort(sortNewest)
    videos.items=videoRows
    report=await checkCoverage(core,archive,videos,publicDir)
  }
  return {report,repaired}
}

export function assertCoverage(report) {
  if (report.members.length !== 24 || report.issues.length) {
    throw new Error(`Member coverage failed: ${report.members.length}/24, ${report.issues.map(row=>`${row.id}:${row.field}`).join(', ')}`)
  }
}
