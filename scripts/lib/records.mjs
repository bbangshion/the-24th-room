import {titleMembers} from './castRules.mjs'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { load } from 'cheerio'
import { XMLParser } from 'fast-xml-parser'
import { baseline, channel, colorSource, dreamSource, featuredArchives, officialProfile, sonyPart3 } from '../../content/curation.mjs'
import { rooms } from '../../museum/src/registry.js'

export const json = async path => JSON.parse(await readFile(path, 'utf8'))
export const hash = text => createHash('sha256').update(text).digest('hex').slice(0, 22)
export const memberId = value => /^s(?:0?[1-9]|1\d|2[0-4])$/i.test(value || '') ? `S${String(Number(value.slice(1))).padStart(2,'0')}` : ''
export const arr = value => Array.isArray(value) ? value : []
export const clean = (value, limit = 260) => typeof value === 'string' ? value.normalize('NFKC')
  .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}★☆◆◇✧✦⋆✶✷✹⁺₊]/gu, '')
  .replace(/[\u0000-\u001f\u007f\uFE0E\uFE0F\u200B-\u200D]/g, ' ').replace(/\s+/g, ' ').trim()
  .replace(/^[\s|·:]+|[\s.。…|·]+$/gu, '').slice(0, limit).trim().replace(/[.。…]+$/u,'') : ''
export const words = value => clean(typeof value === 'object' && value ? (value.ko || value.en || value.ja) : value)
export const key = value => clean(value).toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
export const date = value => {
  if (typeof value !== 'string') return undefined
  const day = value.slice(0,10).replaceAll('.','-')
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return undefined
  const stamp = Date.parse(day + 'T00:00:00Z')
  return Number.isFinite(stamp) && new Date(stamp).toISOString().startsWith(day) ? day : undefined
}
export const kstDate = stamp => {
  const number = Date.parse(stamp)
  return Number.isFinite(number) ? new Date(number + 9*3600000).toISOString().slice(0,10) : undefined
}
export const url = value => {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && !parsed.port ? parsed.href : undefined
  } catch { return undefined }
}
export const local = value => typeof value === 'string' && /^(?:media|portraits)\/[a-zA-Z0-9_./-]+\.(?:webp|avif|jpg|jpeg|png)$/.test(value) && !value.includes('..') ? value : undefined
export const resource = value => local(value) || url(value)
export const videoId = value => /^[A-Za-z0-9_-]{11}$/.test(value || '') ? value : undefined
export const sortNewest = (a,b) => (b.date || '').localeCompare(a.date || '') || a.id.localeCompare(b.id)
export const listIds = values => [...new Set(arr(values).map(memberId).filter(Boolean))].sort()
const validTypes = new Set(['release','tour','broadcast','award','event','milestone','objekt','photo','birthday','notice'])
const types = {concert:'tour',awards:'award',offline:'event', anniversary:'milestone', content:'broadcast', social:'notice'}
const videoKinds = new Set(['signal','stage','fancam','official','fan'])

export async function buildCore(root) {
  const file = sub => new URL(sub, root)
  const [identities, profiles, posts, rawDimensions, folders] = await Promise.all([
    json(file('content/member-identities.json')), json(file('museum/src/portraits.json')),
    json(file('museum/src/exhibition/official-portraits.json')), json(file('museum/src/content/dimensions.json')),
    readdir(file('museum/src/content/albums/')),
  ])
  const memberRows = await Promise.all(rooms.map(async (room,index) => {
    const profile = await json(file(`museum/src/exhibition/profiles/${room.id}.json`))
    const exhibit = await json(file(`museum/src/exhibition/collections/andless/rooms/${room.id}.json`))
    const [fullName, fullNameEn, color, colorName, representative, slug] = identities[index]
    const portrait=profiles[room.id]
    const item = { id:room.code, ko:room.name.ko, en:room.name.en, ja:room.name.ja, fullName, fullNameEn,
      reveal:profile.reveal.date, revealSource:profile.reveal.announcementSource || profile.reveal.support?.url || profile.reveal.video,
      revealVideo:profile.reveal.video, birth:profile.birth, index:index+1, color, colorName, representative, slug,
      portrait:{ image:portrait.variants[0].webp, high:portrait.variants.at(-1).webp,
        source:portrait.source, credit:`${portrait.author} · ${portrait.license}`, license:portrait.licenseUrl },
      officialPost:posts.posts[room.id]?.url, officialDate:posts.posts[room.id]?.publishedKst,
      room:{title:room.title, accent:room.accent, action:room.action.ko, rest:room.rest,
        note:room.note.ko, essay:arr(exhibit.essay?.[0]?.split('\n')).map(x=>clean(x,320)), material:clean(exhibit.material?.[0]), colour:exhibit.palette?.[0]},
    }
    const feature = featuredArchives[item.id]
    if (feature) item.feature = {label:feature.label, url:`https://bbangshion.github.io/${feature.slug}-archive/`}
    return item
  }))
  const group = memberRows.map(x=>x.id)
  const plusDimensions = [
    {id:'assemble24',title:'ASSEMBLE24',kind:'project',date:'2024-05-08',source:'https://www.melon.com/album/detail.htm?albumId=11482512',members:group},
    {id:'assemble25',title:'ASSEMBLE25',kind:'project',date:'2025-05-12',source:'https://www.melon.com/album/detail.htm?albumId=11802897',members:group},
    {id:'assemble26',title:'ASSEMBLE26',kind:'project',date:'2026-06-01',source:sonyPart3,members:group},
  ]
  const highlights = {aaa:'Generation',assemble:'Rising',kre:'Cherry Talk','acid-eyes':'Cherry Gene',lovelution:'Girls’ Capitalism',evolution:'Invincible',nxt:'Just Do It',aria:'Door',assemble24:'Girls Never Die',glow:'Inner Dance','visionary-vision':'Hit the Floor',hatchi:'Untitled',assemble25:'Are You Alive',alphie:'Lit Pop',msnz:'Beyond Beauty',moon:'Cameo Love',sun:'Bubble Gum Girl',neptune:'Fly Up',zenith:'Q&A',assemble26:'Baby Flower · Andless',aura:'Dream Drip'}
  const dimensions = [ ...rawDimensions.filter(row=>row.id!=='triples').map(row=>({id:row.id,
    title:row.id==='alphie'?'Alphie':row.id==='hatchi'?'Hatchi! (tripleS ∞!)':row.id==='aaa'?'AAA · Acid Angel from Asia':row.name,
    kind:row.type, date:row.id==='aura'?'2026-08-23':row.id==='acid-eyes'?'2023-07-06':row.started,
    ...(row.id==='aura'?{dateKind:'라인업 확정', source:'https://sports.khan.co.kr/article/202608242059003'}:{source:row.source}),
    members:listIds(row.members)})), ...plusDimensions,
  ].map(row=>({...row,highlight:highlights[row.id]})).sort((a,b)=>a.date.localeCompare(b.date))
  const map = new Map(dimensions.map(row=>[row.id,row]))
  const albums = (await Promise.all(folders.filter(path=>path.endsWith('.json')).map(x=>json(file(`museum/src/content/albums/${x}`)))))
  for (const extra of [
    {id:'lit-pop',title:'Lit Pop',artist:'tripleS',date:'2026-12-25',dimension:'assemble26',kind:'single',
      source:'https://www.sonymusic.co.jp/artist/tripleS/info/589737',tracks:[{title:'Lit Pop',titleTrack:true,video:'MltgzCQ00CI'}]},
    {id:'dream-drip', title:'Dream Drip', artist:'tripleS Aura', date:'2026-12-11', dimension:'aura', kind:'single', source:dreamSource, tracks:[{title:'Dream Drip',titleTrack:true}]},
    {id:'love-pop-pt3', title:'<LOVE&POP> pt.3', artist:'tripleS', date:'2027-01-27', dimension:'assemble26', kind:'album', source:sonyPart3, upcoming:true, tracks:[]},
  ]) if (!albums.some(a=>a.id===extra.id)) albums.push(extra)
  const releases = albums.map(album=>{
    const dimension = album.dimension==='triples'?album.id==='assemble24'?'assemble24':album.id==='assemble25'?'assemble25':album.date.startsWith('2026')?'assemble26':undefined:album.dimension || (album.id==='world-wild-women'?'assemble26':undefined)
    const lineup = map.get(dimension)?.members || (album.dimension==='triples'?group:[])
    const tracks = arr(album.tracks).map(track=>({title:clean(track.title), source:url(track.source), video:videoId(track.video),
      lead:!!track.titleTrack, members:listIds(track.performers), credits:arr(track.participations).map(p=>({member:memberId(p.memberId), roles:arr(p.roles),source:url(p.source)})).filter(x=>x.member)}))
    return {id:album.id,title:clean(album.title),artist:clean(album.artist),date:album.date,kind:album.kind,
      dimension,source:album.source,cover:url(album.cover),upcoming:album.upcoming || undefined,
      members:listIds([...lineup,...tracks.flatMap(t=>[...t.members,...t.credits.map(c=>c.member)])]),tracks}
  }).sort(sortNewest)
  return {verified:baseline,officialProfile,colorSource,members:memberRows,dimensions,releases}
}

export function makeResolver(core) {
  const names = new Map()
  for (const m of core.members) {
    for (const name of [m.id,m.ko,m.en,m.fullName,m.fullNameEn,m.slug,m.ja]) if (key(name)) names.set(key(name),m.id)
  }
  names.set('sion','S20')
  names.set('yubin','S08')
  return value=>memberId(value) || names.get(key(value)) || ''
}

export function makeEras(core) {
  const explicit=[['I Want You To Know','i want you to know','assemble26'],['See You','\\bsee you\\b','zenith'],
    ['DNA','\\bdna\\b','sun'],['Dream Dress','dream dress','moon'],['Welcome to Heaven','welcome to heaven','neptune'],
    ['Dream Drip','dream drip|\\baura\\b','aura'],['Andless','andless','assemble26'],['Baby Flower','baby flower','assemble26'],
    ['Beyond Beauty','beyond beauty|\\bmsnz\\b','msnz'],['ASSEMBLE25','assemble25|are you alive|love2love','assemble25'],
    ['ASSEMBLE24','assemble24|girls never die|midnight flower','assemble24'],['Access','acid angel|generation','aaa'],
    ['Aesthetic','kr\\)ystal eyes|cherry talk','kre'],['Cherry Gene','cherry gene|acid eyes','acid-eyes'],
    ['MUHAN','lovelution|girls.{0,3}capitalism|\\bmuhan\\b','lovelution'],['MUJUK','evolution|invincible|\\bmujuk\\b','evolution'],
    ['Just Do It','\\bnxt\\b|just do it','nxt'],['Structure of Sadness','structure of sadness|\\baria\\b','aria'],
    ['Inner Dance','inner dance|\\bglow\\b','glow'],['Performante','performante|hit the floor|visionary vision','visionary-vision'],
    ['Untitled','\\bhatchi\\b|tripleS ∞','hatchi'],['Alpha Percent','alpha percent|\\balphie\\b|lit[- ]pop','alphie']]
  return text=>{
    const matched=explicit.find(([,pattern])=>new RegExp(pattern,'i').test(text || ''))
    if (matched) return {era:matched[0],dimension:matched[2]}
    const title=typeof text==='string'?key(text):''
    const match=title && core.dimensions.find(d=>key(d.title)===title)
    return match?{era:match.highlight || match.title, dimension:match.id}:{}
  }
}

export function normalizeObjects(payload, resolve, eras) {
  const rows = arr(payload?.collections || payload?.items || payload)
  return rows.flatMap(r=>{
    if (!r || (r.artist && key(r.artist)!=='triples')) return []
    const slug = clean(r.slug).toLowerCase()
    const season = clean(r.season,22)
    const serial = clean(r.collectionNo,18)
    const klass = clean(r.class,22)
    if (!/^[a-z\d][a-z\d-]{2,112}$/.test(slug) || !season || !serial || !klass) return []
    const members = listIds([r.member,...arr(r.members)].map(resolve))
    const colour = /^#[0-9a-f]{6}$/i.test(r.backgroundColor) ? r.backgroundColor : undefined
    return [{ id:slug, title:clean(r.collectionId) || `${season} ${serial}`, kind:'objekt', date:kstDate(r.createdAt),
      members, season, klass, serial, colour, image:url(r.thumbnailImage || r.frontImage || r.originalFrontImage),
      original:url(r.originalFrontImage || r.frontImage), back:url(r.backImage || r.originalBackImage),
      source:`https://objekt.top/?artist=triples&search=${encodeURIComponent(slug)}`, ...eras(r.unit || r.dimension || '') }]
  })
}

function reference(repo, path, trees) {
  const direct=url(path)
  if (direct) return direct
  if (typeof path!=='string') return undefined
  const file=path.replace(/^\.\//,'').replace(/^\//,'')
  if (!/^[\w./%()+\-]+\.(?:jpe?g|png|avif|webp)$/i.test(file) || file.includes('..')) return undefined
  const branch=trees?.branch || 'main'
  if (!trees?.images || !trees.images.has(`public/${file}`)) return `https://bbangshion.github.io/${repo}/${file}`
  return `https://raw.githubusercontent.com/bbangshion/${repo}/${branch}/public/${file}`
}

export function archivePhotos(list, repo, member, eras, tree) {
  return arr(list).flatMap(r=>{
    if (!r || r.status==='rejected' || /check-before-republication|user-provided/i.test(r.rightsStatus || '')) return []
    const source=url(r.sourceUrl) || url(r.originalSourceUrl) || url(r.url)
    if (!source) return []
    const image=reference(repo,r.thumb || r.thumbnail || r.image,tree)
    const original=reference(repo,r.image,tree) || url(r.originalUrl)
    if (!image && !original) return []
    const title=words(r.title) || `${member.en} · 사진 아카이브`
    const id = `photo-${hash(r.sha256 || original || image || (repo+String(r.id)))}`
    return [{id,title,kind:'photo',date:date(r.date || r.postedAt || r.publishedAt),members:[member.id],year:/^20[0-9]{2}$/.test(String(r.year || r.sourceYear || ''))?String(r.year || r.sourceYear):undefined,
      reference:r.identityVerified===false || undefined,image:image || original, original, source, credit:words(r.credit) || '출처 링크',
      ...eras(`${words(r.album)} ${title} ${arr(r.tags).join(' ')}`), origin:repo}]
  })
}

export function parseProfilePhotos(html, core) {
  const $=load(html)
  return $('.profile-body').toArray().flatMap(element=>{
    const button=$(element)
    const id=memberId(button.find('.profile-no').text().trim())
    const member=core.members.find(x=>x.id===id)
    const path=button.find('.profile-image').attr('data-src')
    if (!member || !path) return []
    const image=url(new URL(path,officialProfile).href)
    if (!image || !image.startsWith('https://www.triples-official.jp/assets/images/profile/')) return []
    return [{id:`official-profile-${id.toLowerCase()}`,title:`${member.ko} · 공식 프로필`,kind:'photo',date:undefined,
      members:[id],image,original:image,source:officialProfile,credit:'tripleS Japan',era:'공식 프로필', origin:'official-profile', optimize:true}]
  })
}

export function parseSonyPhotos(html, notice, core, source) {
  const $=load(html)
  const dateText=date(clean($('.p-infoHeader__date').first().text())) || notice?.date
  const headline=clean($('.p-infoHeader__title').first().text())
  if (!dateText || !headline || (!notice?.type && !/アーティスト写真|コンセプトフォト|写真公開|ポスター公開|フィナーレ/.test(headline))) return []
  const dimension=notice?.dimension || core.dimensions.find(d=>['moon','sun','neptune','zenith'].includes(d.id) && new RegExp(`\\b${d.id}\\b`,'i').test(headline))?.id
  const members=core.dimensions.find(d=>d.id===dimension)?.members || []
  return $('.p-infoContent img').toArray().flatMap((img,index)=>{
    const path=$(img).attr('src') || $(img).attr('data-src')
    if (!path) return []
    const image=url(new URL(path,source).href)
    if (!image || !image.startsWith('https://www.sonymusic.co.jp/img/common/artist_image/')) return []
    const label=notice?.type==='tour-photo'?'공연 사진':notice?.type==='poster'?'공식 포스터':index===0?'아티스트 사진':'발매 이미지'
    const title=notice?.era ? `${notice.era} · ${label}${notice.type==='tour-photo' ? ` ${index+1}`:''}` : `${dimension ? dimension : 'tripleS Japan'} · ${label}`
    return [{id:`sony-photo-${hash(image)}`,title,kind:'photo',date:dateText,members,dimension,
      era:notice?.era, image,original:image,source,credit:'Sony Music Japan',origin:'sony',optimize:true}]
  })
}

export function classifyVideo(title, category, subcategory, official) {
  const sub=key(subcategory)
  if (/\bsignal\b/i.test(title) || category==='signal' || sub==='signal') return 'signal'
  if (/직캠|fancam|fan cam|facecam|입덕직캠|풀캠|직캠4k/i.test(title) || /fancam|facecam/.test(sub)) return 'fancam'
  if (category==='performance' || /\bstage\b|\bmusic bank\b|\bshow champion\b|인기가요|쇼챔|음악중심|댄스[ ]*연습|\bdance practice\b|\bperformance\b|\bmcountdown\b/i.test(title)) return 'stage'
  return official ? 'official' : 'fan'
}

export function parseRss(text, expectedChannel, resolve, eras, members, descriptions) {
  const xml=new XMLParser({ignoreAttributes:false,processEntities:true,parseTagValue:false}).parse(text)
  if (![expectedChannel,expectedChannel.slice(2)].includes(xml?.feed?.['yt:channelId'])) throw new Error('RSS channel ID mismatch')
  const entries=Array.isArray(xml.feed.entry)?xml.feed.entry:xml.feed.entry?[xml.feed.entry]:[]
  return entries.flatMap(r=>{
    const id=videoId(r['yt:videoId'])
    const title=clean(r.title) || 'tripleS official · Shorts'
    const published=kstDate(r.published)
    if (!id || r['yt:channelId']!==expectedChannel || !published) return []
    const description=r['media:group']?.['media:description']
    if(typeof description==='string'&&description.trim())descriptions?.set(id,{id,channelId:expectedChannel,description})
    const named=titleMembers(title,members,published,true)
    const kind=classifyVideo(title,undefined,undefined,true)
    return [{id,title,date:published,published:new Date(r.published).toISOString(),members:named,...(named.length?{memberBasis:'title'}:{}),kind,official:true,channel:'tripleS official',rss:true,...eras(title),
      signalKind:kind==='signal' && /\bLIVE\b/i.test(title)?'LIVE':undefined}]
  })
}

export function normalizeSignal(payload, eras) {
  return arr(payload?.episodes || payload).flatMap(r=>{
    const id=videoId(r?.videoId)
    const title=clean(r?.title)
    if (!id || !title) return []
    return [{id,title,kind:'signal',official:true,date:date(r.date),members:listIds(r.members),signalKind:clean(r.kind,30), channel:'tripleS official', ...eras(title)}]
  })
}

export function archiveVideos(payload, member, eras) {
  return arr(payload?.items || payload).flatMap(r=>{
    const id=videoId(r?.youtubeId || r?.videoId)
    const title=clean(r?.title)
    if (!id || !title || r.reviewStatus==='rejected') return []
    const official=r.channelId===channel || r.publisher==='official' || /^tripleS official$/i.test(r.source || '')
    const sub=r.subCategory || r.kind
    const kind=classifyVideo(title,r.category,sub,official)
    const soloNamed=titleMembers(title,[member],date(r.publishedAt),true).includes(member.id)
    const claim= r.individualAppearanceVerified===true || r.approvalMethod==='editorial-manual' || soloNamed || (!r.approvalMethod && r.verified===true && r.scope!=='unknown')
    return [{id,title,kind,official,date:date(r.publishedAt),members:claim?listIds(r.memberIds || [member.id]):[],
      channel:clean(r.source || r.channel,85), tagged:claim?undefined:[member.id],...eras(`${title} ${r.song || ''}`)}]
  })
}

export function normalizeEvent(r, era, member, localDate=false, editorial=false) {
  const d=date(r?.date)
  const title=words(r?.title)
  const source=url(r?.sourceUrl || r?.source)
  if (!d || !title || !source) return null
  const claimed=r.type || r.category || r.kind
  const type=types[claimed] || (validTypes.has(claimed)?claimed:'event')
  const status=r.status==='cancelled'?'cancelled':r.status==='postponed'?'postponed':r.scheduled===true||r.status==='announced'?'announced':'confirmed'
  const mi=listIds(r.members || (member?[member]:[]))
  let chemistryEvidence
  if (editorial && r.chemistryEvidence!==undefined) {
    const allowed=r.chemistryEvidence==='first-meeting'?mi.length===2:r.chemistryEvidence==='house-entry'&&mi.length>=2
    if (status!=='confirmed' || type!=='milestone' || !allowed) return null
    chemistryEvidence=r.chemistryEvidence
  }
  const time=!localDate && typeof r.time==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(r.time)?r.time:undefined
  return {id:clean(r.id,114) || `event-${hash(`${d}|${title}|${source}`)}`,title,date:d,source,type,status,
    detail:words(r.detail || r.description || r.venue),members:mi,...era(title),dimension:r.dimension || era(title).dimension,
    featured:r.featured===true||undefined,countdown:r.countdown===true||undefined,time, localDate:localDate||undefined,
    ...(chemistryEvidence?{chemistryEvidence}:{})}
}

export function mergeVideos(sources, excluded = new Set()) {
  const map=new Map()
  for (const row of sources) {
    if (excluded.has(row.id)) continue
    const prior=map.get(row.id)
    if (!prior) {map.set(row.id,row); continue}
    const kind = [prior.kind,row.kind].sort((a,b)=>['signal','fancam','stage','official','fan'].indexOf(a)-['signal','fancam','stage','official','fan'].indexOf(b))[0]
    map.set(row.id,{...row,...prior,kind,date:prior.date || row.date,channel:prior.channel || row.channel,
      era:prior.era || row.era,dimension:prior.dimension || row.dimension,signalKind:prior.signalKind || row.signalKind,
      official:prior.official || row.official,rss:prior.rss || row.rss,members:listIds([...prior.members,...row.members]),
      tagged:listIds([...arr(prior.tagged),...arr(row.tagged)])})
  }
  return [...map.values()].sort(sortNewest)
}
