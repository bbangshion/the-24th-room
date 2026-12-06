import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { rooms } from '../src/registry.js'
import { currentCollection } from '../src/tour-routes.js'

const root = new URL('../src/', import.meta.url)
const content = new URL('content/', root)
const editorial = new URL('exhibition/', root)
const ids = new Set(rooms.map(room => room.id))
const videoId = /^[A-Za-z0-9_-]{11}$/
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const purposes = new Set(['participation', 'soundtrack', 'current', 'curator', 'dimension'])
const scopes = new Set(['label', 'distributor', 'artist-channel', 'promoter', 'publisher'])
const unitTypes = new Set(['dimension','collaboration','group','performance','release-lineup','project'])
const creativeRoles = new Set(['lyrics','composition','arrangement','vocal-direction','synthesizer'])

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value+'T00:00:00Z')
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0,10) === value
}

const read = async (base, path) => JSON.parse(await readFile(new URL(path, base), 'utf8'))

function requireValue(condition, field, message) {
  if (!condition) throw new Error(field+' · '+message)
}

function fill(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function translations(value, at) {
  requireValue(Array.isArray(value) && value.length === 3 && value.every(fill), at, 'KO/EN/JA required')
}

function checkedDate(value, at) {
  requireValue(validDate(value), at, 'invalid date')
}

function https(value, at) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch { /* Message below includes the content record ID. */ }
  throw new Error(at+' · HTTPS source required')
}

function unique(values, at) {
  requireValue(new Set(values).size === values.length, at, 'duplicate value')
}

function roomRefs(values, at) {
  requireValue(Array.isArray(values) && values.length && values.every(id=>ids.has(id)),at,'unknown member ID')
  unique(values,at)
}

function evidence(record, at) {
  requireValue(scopes.has(record.sourceType),at,'unsupported source type')
  https(record.source,at)
  checkedDate(record.verifiedAt,at+' verifiedAt')
  requireValue(!record.secondary || https(record.secondary,at+' secondary'),at,'secondary source invalid')
}

export function trackKey(album, position) {
  return album+'-'+String(position).padStart(2,'0')
}

function albumTrack(lookup, song, room) {
  const ref = lookup.get(song.track)
  requireValue(ref,room+' '+song.track,'unknown track')
  requireValue(purposes.has(song.purpose),room+' '+song.track,'unknown selection category')
  translations(song.note,room+' selection')
  if (song.purpose === 'participation') {
    requireValue(ref.track.performers?.includes(room),room+' '+song.track,'individual credit required')
  }
  if (song.purpose === 'dimension') {
    requireValue(ref.dimensionType === 'dimension' && ref.members?.includes(room),room+' '+song.track,'official dimension credit required')
  }
  return ref
}

function checkedAlbum(album, units) {
  const at = 'album '+album.id
  requireValue(slug.test(album.id) && fill(album.title) && fill(album.artist) && fill(album.kind),at,'invalid album metadata')
  requireValue(units.has(album.dimension) || album.dimension === null,at,'unknown unit')
  checkedDate(album.date,at)
  if (album.digitalDate) checkedDate(album.digitalDate,at+' digital date')
  evidence(album,at)
  if (album.cover) https(album.cover,at+' cover')
  requireValue(Array.isArray(album.tracks) && album.tracks.length,at,'track list missing')
  unique(album.tracks.map(track=>track.id),at+' track IDs')
  unique(album.tracks.map(track=>(track.disc || 1)+'/'+track.title.normalize('NFC').trim().toLowerCase()),at+' per-disc track titles')
  album.tracks.forEach((track,index)=>{
    const name = at+' '+track.id
    requireValue(track.id === trackKey(album.id,index+1) && fill(track.title),name,'unstable track ID or title')
    for (const lang of ['ko','en','ja']) if (track[lang] !== undefined) requireValue(fill(track[lang]),name,lang+' title invalid')
    if (track.duration !== undefined) requireValue(Number.isInteger(track.duration) && track.duration > 0 && track.duration < 3600,name,'invalid duration')
    if (track.titleTrack !== undefined) requireValue(typeof track.titleTrack === 'boolean',name,'invalid title-track flag')
    if (track.source) https(track.source,name)
    if (track.video) requireValue(videoId.test(track.video),name,'invalid YouTube ID')
    if (track.performanceVideo) requireValue(videoId.test(track.performanceVideo),name,'invalid performance video ID')
    if (track.dimension) requireValue(units.has(track.dimension),name,'unknown track unit')
    if (track.durationSource) https(track.durationSource,name+' duration')
    if (track.performers) {
      roomRefs(track.performers,name)
      https(track.participationSource || track.source,name+' individual performer evidence')
      if (track.featured) roomRefs(track.featured,name+' featured artists')
      const unit = units.get(track.dimension || album.dimension)
      if (unit) requireValue(track.performers.every(id=>unit.members.includes(id) || track.featured?.includes(id)),name,'credit does not match release lineup')
    }
    if (track.participations) {
      roomRefs(track.participations.map(item=>item.memberId),name+' roles')
      for (const item of track.participations) {
        https(item.source,name+' role credit')
        requireValue(Array.isArray(item.roles) && item.roles.length && item.roles.every(role=>creativeRoles.has(role)),name,'unknown credited creative role')
        unique(item.roles,name+' creative roles')
      }
    }
    if (track.credits) {
      https(track.creditSource || track.source || album.source,name+' credits')
      for (const [role,names] of Object.entries(track.credits)) {
        requireValue(['lyrics','composition','arrangement'].includes(role) && Array.isArray(names) && names.length && names.every(fill),name,'invalid music credits')
      }
    }
  })
}

function meeting(a,b,credits) {
  const matches=new Map()
  for (const {members,...item} of credits) {
    if (!matches.has(item.name) && members.includes(a) && members.includes(b)) matches.set(item.name,item)
    if (matches.size===2) break
  }
  return [...matches.values()]
}

export async function checkContent() {
  const [meta, dimensions, programme, filenames, common] = await Promise.all([
    read(content,'meta.json'), read(content,'dimensions.json'), read(content,'programme.json'),
    readdir(new URL('albums/',content)), read(editorial,'sources.json'),
  ])
  checkedDate(meta.asOf,'catalogue date')
  const unitIndex = new Map()
  for (const unit of dimensions) {
    const at = 'dimension '+unit.id
    requireValue(slug.test(unit.id) && fill(unit.name) && unitTypes.has(unit.type),at,'unit metadata')
    requireValue(!unitIndex.has(unit.id),at,'duplicate unit ID')
    roomRefs(unit.members,at)
    for (const key of ['announced','started','ended']) if (unit[key]) checkedDate(unit[key],at+' '+key)
    if (unit.gravity) https(unit.gravity,at+' Gravity')
    evidence(unit,at)
    unitIndex.set(unit.id,unit)
  }
  const albumIndex = new Map()
  const trackIndex = new Map()
  for (const file of filenames.sort()) {
    requireValue(/^[a-z0-9-]+\.json$/.test(file),'albums',file+' is not an album record')
    const album = await read(content,'albums/'+file)
    requireValue(file === album.id+'.json' && !albumIndex.has(album.id),file,'album file ID mismatch')
    checkedAlbum(album,unitIndex)
    requireValue(album.date <= meta.asOf,file,'unreleased music belongs in announced events')
    albumIndex.set(album.id,album)
    for (const track of album.tracks) {
      const unit = unitIndex.get(track.dimension || album.dimension)
      requireValue(!trackIndex.has(track.id),file,'duplicate global track ID '+track.id)
      trackIndex.set(track.id,{track,album,members:unit?.members,dimensionType:unit?.type})
    }
  }
  requireValue(albumIndex.size > 0,'catalogue','no releases')
  const published = await read(editorial,'collections/editions.json')
  const roomViews = {}
  let quotes = 0
  let selections = 0
  const compared = new Set()
  const unitAlbum = [...albumIndex.values()].filter(album=>
    ['dimension','collaboration','release-lineup'].includes(unitIndex.get(album.dimension)?.type))
    .sort((a,b)=>b.date.localeCompare(a.date)).map(album=>({album,unit:unitIndex.get(album.dimension)}))
  const shared = unitAlbum.map(({album,unit})=>({name:unit.name,title:album.title,date:album.date,url:album.source,members:unit.members,type:'unit'}))
  for (const {album,track} of trackIndex.values()) {
    if (track.dimension && track.dimension !== album.dimension) {
      const unit=unitIndex.get(track.dimension)
      if (unit.type==='dimension') shared.push({name:unit.name,title:track.title,date:album.date,url:track.source||album.source,members:unit.members,type:'unit'})
    }
    if (!album.dimension && track.performers?.length>1 && track.performers.length<24) {
      shared.push({name:track.title,title:album.title,date:album.date,url:track.participationSource,members:track.performers,type:'named'})
    }
  }
  shared.sort((a,b)=>b.date.localeCompare(a.date))
  const sourceList = new Set()
  const sources = (...values) => values.filter(Boolean).forEach(value=>sourceList.add(value))
  for (const unit of dimensions) sources(unit.source,unit.secondary,unit.gravity,unit.lineupSource)
  for (const album of albumIndex.values()) {
    sources(album.source,album.secondary,album.cover)
    for (const track of album.tracks) {
      sources(track.source,track.creditSource,track.participationSource,track.durationSource)
      if (track.video) sources('https://www.youtube.com/watch?v='+track.video)
      if (track.performanceVideo) sources('https://www.youtube.com/watch?v='+track.performanceVideo)
    }
  }
  for (const editionId of published) {
    const edition = await read(editorial,'collections/'+editionId+'/edition.json')
    for (const item of edition.references) sources(item.url)
    requireValue(edition.id === editionId,'edition '+editionId,'edition ID mismatch')
    if (edition.plateNotes) {
      requireValue(Object.keys(edition.plateNotes).length === edition.rooms.length,editionId,'incomplete book labels')
      for (const id of edition.rooms) translations(edition.plateNotes[id],editionId+' book '+id)
    }
    roomViews[editionId] = {}
    for (const id of edition.rooms) {
      requireValue(ids.has(id),editionId,'unknown room '+id)
      const [profile,entry] = await Promise.all([
        read(editorial,'profiles/'+id+'.json'), read(editorial,'collections/'+editionId+'/rooms/'+id+'.json'),
      ])
      requireValue(profile.id === id && entry.id === id,id,'member or folio ID mismatch')
      checkedDate(profile.birth,id+' birth')
      checkedDate(profile.reveal.date,id+' reveal')
      sources(https(profile.profileSource,id+' profile'),https(profile.reveal.video,id+' introduction'))
      if (profile.reveal.announcedAt) {
        checkedDate(profile.reveal.announcedAt,id+' announcement')
        requireValue(profile.reveal.announcedAt<=profile.reveal.date,id,'announcement date follows introduction')
        sources(https(profile.reveal.announcementSource,id+' announcement'))
      }
      for (const key of ['title','essay','frame','context','material','visual','detail','discovery']) translations(entry[key],id+' '+key)
      sources(https(entry.activity.url,id+' activity'))
      if (entry.activity.trackRef) requireValue(trackIndex.has(entry.activity.trackRef),id,'missing activity track')
      if (entry.activity.unitRef) requireValue(unitIndex.has(entry.activity.unitRef),id,'missing activity unit')
      for (const ref of entry.references ?? []) sources(https(ref.url,id+' reference'))
      if (entry.chapter) translations(entry.chapter,id+' current chapter')
      if (entry.quote) {
        const voice = common.interviews[entry.quote.interview]
        requireValue(voice && entry.quote.id.startsWith(id),id,'unattributed quotation')
        sources(https(voice.url,id+' quotation'))
        ++quotes
      }
      const songs = entry.songs
      requireValue(songs.length >= 3 && songs.length <= 5,id,'one featured selection plus two to four others required')
      unique(songs.map(song=>song.track),id+' song picks')
      const items = songs.map(song=>{
        const {track,album} = albumTrack(trackIndex,song,id)
        const unit = unitIndex.get(track.dimension || album.dimension)
        return {...song,title:track.title,names:[track.ko||track.title,track.en||track.title,track.ja||track.en||track.title],
          duration:track.duration,artist:album.artist,album:album.title,date:album.date,
          unit:unit?.type==='dimension'?unit.name:null,service:track.source||album.source,
          albumLink:album.source,video:track.video,creative:track.participations?.find(item=>item.memberId===id)}
      })
      selections += items.length
      const appearances = dimensions.filter(unit=>['dimension','collaboration'].includes(unit.type) && unit.members.includes(id))
      requireValue(appearances.length,id,'no official dimension record')
      const lastRelease = unitAlbum.find(({unit})=>unit.type==='dimension' && unit.members.includes(id))
      const latest = lastRelease && {name:lastRelease.unit.name,title:lastRelease.album.tracks.find(track=>track.titleTrack)?.title || lastRelease.album.title,
        date:lastRelease.album.date,url:lastRelease.album.source}
      roomViews[editionId][id] = {dimensionNames:appearances.map(unit=>unit.name),
        dimensionSources:appearances.map(unit=>({name:unit.name,source:unit.source})),songs:items,latest}
      compared.add(id)
    }
  }
  requireValue(compared.size === ids.size,'room catalogue','incomplete member coverage')
  const unitMembership = Object.fromEntries(rooms.map(({id})=>[id,dimensions.filter(unit=>unit.members.includes(id)).map(unit=>unit.id)]))
  for (const unit of dimensions) {
    requireValue(rooms.every(({id}) => unitMembership[id].includes(unit.id) === unit.members.includes(id)),unit.id,'membership direction mismatch')
  }
  const pairs = {}, roomIds = [...ids].sort()
  for (const [index,a] of roomIds.entries()) {
    for (const b of roomIds.slice(index+1)) {
      pairs[a+'-'+b] = meeting(a,b,shared)
    }
  }
  requireValue(Object.keys(pairs).length === 276,'dual exhibition','invalid pair count')

  const releases = programme.chapters.map(chapter=>{
    const {albumRef,source,date,title,video,id,...copy} = chapter
    if (video) requireValue(videoId.test(video),id,'invalid gallery video ID')
    translations(copy.chapter,id+' title')
    translations(copy.note,id+' note')
    requireValue(ids.has(copy.room),id,'room link invalid')
    requireValue(/^#[a-f0-9]{6}$/i.test(copy.color),id,'chapter color invalid')
    if (albumRef) {
      const album = albumIndex.get(albumRef)
      requireValue(album,id,'unknown album in gallery')
      return {id,...copy,title:album.title,date:album.date,music:album.source,video:video||album.tracks.find(item=>item.titleTrack&&item.video)?.video}
    }
    checkedDate(date,id)
    sources(https(source,id))
    return {id,...copy,title,date,music:source,video}
  })
  unique(releases.map(release=>release.id),'gallery chapters')
  requireValue(releases.every((value,index)=>index===0 || value.date>=releases[index-1].date),'gallery chapters','out of chronological order')
  const screenings = programme.films.map(film=>{
    requireValue(videoId.test(film.id) && ids.has(film.room),film.title,'invalid film or room')
    checkedDate(film.date,film.title)
    requireValue(film.date<=meta.asOf,film.title,'unreleased film')
    evidence(film,film.title)
    requireValue(film.source === 'https://www.youtube.com/watch?v='+film.id || film.secondary === 'https://www.youtube.com/watch?v='+film.id,film.title,'original video required')
    if (film.albumRef) requireValue(albumIndex.has(film.albumRef),film.title,'unknown film album')
    translations(film.kind,film.title)
    translations(film.note,film.title)
    sources(film.source,film.secondary)
    return {...film,source:film.albumRef ? albumIndex.get(film.albumRef).source : film.source}
  })
  unique(screenings.map(film=>film.id),'cinema')
  const events = programme.events.map(event=>{
    requireValue(slug.test(event.id) && fill(event.title) && ids.has(event.room),event.id,'invalid event')
    for (const key of ['localDate','date','until']) checkedDate(event[key],event.id+' '+key)
    requireValue(event.date<=event.until && ['concert','fan-event','awards','release-announced'].includes(event.kind),event.id,'invalid date range or activity classification')
    if (event.startsAt && event.dateKst) {
      const start = new Date(event.startsAt)
      requireValue(/(?:Z|[+-]\d{2}:\d{2})$/.test(event.startsAt) && Number.isFinite(start.valueOf()) &&
        new Date(start.valueOf()+9*60*60*1000).toISOString().slice(0,10)===event.dateKst,event.id,'invalid offset or KST date')
    }
    requireValue(event.status === 'confirmed',event.id,'unconfirmed schedule')
    new Intl.DateTimeFormat('ko',{timeZone:event.timeZone})
    evidence(event,event.id)
    sources(event.source,event.secondary)
    return {...event,url:event.source}
  })
  unique(events.map(event=>event.id),'events')

  const anniversaryRows = [...albumIndex.values()].map(album=>{
    const room = releases.find(item=>item.music===album.source)?.room || unitIndex.get(album.dimension)?.members[0] || 's01'
    return {title:album.tracks.find(track=>track.titleTrack)?.title || album.title,date:album.date,music:album.source,room}
  })
  const anniversaries = [...new Map(anniversaryRows.map(item=>[item.date+'/'+item.title,item])).values()]
  const report = {
    stage:'complete-collection',asOf:meta.asOf,members:compared.size,dimensions:dimensions.length,
    namedDimensions:dimensions.filter(unit=>unit.type==='dimension').length,albums:albumIndex.size,tracks:trackIndex.size,
    individuallyAttributedActs:[...trackIndex.values()].reduce((total,item)=>total+(item.track.participations?.length || 0),0),
    officialLinkedTrackVideos:new Set([...trackIndex.values()].flatMap(({track})=>[track.video,track.performanceVideo]).filter(Boolean)).size,
    creditedTrackLineups:[...trackIndex.values()].filter(item=>item.track.performers?.length).length,
    timedTracks:[...trackIndex.values()].filter(item=>item.track.duration).length,
    trackCredits:[...trackIndex.values()].filter(item=>item.track.credits).length,
    screenings:screenings.length,quotes,selections,
    uniqueSelections:new Set(Object.values(roomViews).flatMap(edition=>Object.values(edition).flatMap(room=>room.songs.map(song=>song.track)))).size,
    galleryChapters:releases.length,events:events.length,pairs:Object.keys(pairs).length,
    pairsWithDocumentedSharedReleases:Object.values(pairs).filter(items=>items.length).length,
    canonicalSources:sourceList.size,
  }
  return {report,roomViews,pairs,releases,events,screenings,anniversaries,sourceUrls:[...sourceList].sort()}
}

export async function writeContent(output, result) {
  const {roomViews,pairs,releases,events,screenings,anniversaries} = result
  for (const [edition,roomsById] of Object.entries(roomViews)) {
    const directory = join(output,'src','exhibition','collections',edition,'rooms')
    await Promise.all(Object.entries(roomsById).map(async ([id,room])=>{
      const path=join(directory,id+'.json')
      const entry=JSON.parse(await readFile(path,'utf8'))
      delete entry.songs
      await writeFile(path,JSON.stringify({...entry,view:room})+'\n')
    }))
  }
  const pairRoot = join(output,'src','content','pairs')
  await mkdir(pairRoot,{recursive:true})
  await Promise.all(rooms.map(({id})=>writeFile(join(pairRoot,id+'.json'),JSON.stringify(Object.fromEntries(
    Object.entries(pairs).filter(([key,values])=>key.startsWith(id+'-') && values.length)
  ))+'\n')))
  for (const [filename, projection] of [['programme-data.js',{releases,screenings}],['agenda-data.js',{showDates:events,anniversaries}]]) {
    await writeFile(join(output,'src','museum',filename),Object.entries(projection).map(([key,value])=>
      'export const '+key+' = '+JSON.stringify(value)).join('\n')+'\n')
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { console.log(JSON.stringify((await checkContent()).report,null,2)) }
  catch (error) { console.error(error.message); process.exitCode = 1 }
}
