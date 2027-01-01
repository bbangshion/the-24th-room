import { date, kstDate, url, videoId } from './records.mjs'
import { fetchBody, mapLimit } from './network.mjs'
import { numberGravities, parseGravityIndex, parseGravityPage } from './gravity-source.mjs'

export const badgeChannel='UCqq-ovGE01ErlXakPihhKDA'
export const badgeRss=`https://www.youtube.com/feeds/videos.xml?channel_id=${badgeChannel}`
export const gravityUrl='https://apollo.cafe/gravity'
const idPattern=/^[a-zA-Z0-9:_-]{1,144}$/
const stamp=value=>typeof value==='string' && (date(value)===value || /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value) && date(value) && Number.isFinite(Date.parse(value)))
const integer=Number.isSafeInteger
const amount=value=>integer(value) && value>=0
const cleanCopy=value=>typeof value==='string' && value.trim()===value && value.length>0 && !/[◆◇★]/u.test(value) && !/[.。…]$/u.test(value)
const list=(value,check)=>Array.isArray(value) && value.every(check)
const distinct=values=>new Set(values).size===values.length
const distinctById=values=>distinct(values.map(value=>value.id))

export function verifyCompetitions(gravity,badge,core,videos) {
  const members=new Set(core.members.map(member=>member.id))
  const dimensions=new Set(core.dimensions.map(row=>row.id))
  const releases=new Map(core.releases.map(row=>[row.id,row]))
  const episodes=new Set(badge.seasons.flatMap(row=>row.episodes.map(ep=>ep.id)))
  const seasons=new Set(badge.seasons.map(row=>row.id))
  const clips=new Set(videos.items.map(row=>row.id))
  const roster=ids=>list(ids,id=>members.has(id)) && distinct(ids)
  const copy=words=>list(words,cleanCopy)
  const ordered=latestFirst=>latestFirst.every((value,index)=>index===0 || value.start<=latestFirst[index-1].start)
  const target=item=>{
    if (!cleanCopy(item.label)) return false
    if(item.type==='dimension') return dimensions.has(item.id)
    if(item.type==='release') return releases.has(item.id) && (!item.track || releases.get(item.id).tracks.some(track=>track.title===item.track))
    if(item.type==='video') return clips.has(item.id)
    return item.type==='badge-war' && seasons.has(item.id)
  }
  if (gravity.schema!==1 || !gravity.items.length || !distinctById(gravity.items) || !ordered(gravity.items) ||
    !gravity.items.some(row=>row.id==='cosmo-2') || !gravity.items.some(row=>row.start.startsWith('2026'))) throw new Error('Invalid Gravity archive')
  for (const row of gravity.items) {
    if (!idPattern.test(row.id) || !amount(row.number) || row.number<1 || !['grand','event','special'].includes(row.category) ||
      !cleanCopy(row.title) || row.topic && !cleanCopy(row.topic) || row.result && !cleanCopy(row.result) || !stamp(row.start) ||
      row.end && (!stamp(row.end) || Date.parse(row.end)+86_400_000<Date.parse(row.start)) || !url(row.source) ||
      row.references && !list(row.references,url) || !roster(row.members) || !list(row.targets,target) ||
      !Array.isArray(row.polls) || !distinctById(row.polls)) throw new Error(`Invalid Gravity record: ${row.id}`)
    for (const poll of row.polls) {
      if (!idPattern.test(poll.id) || !cleanCopy(poll.title) || !url(poll.source) || poll.start && !stamp(poll.start) || poll.end && !stamp(poll.end) ||
        poll.totalComo!==null && !amount(poll.totalComo) || !list(poll.choices,choice=>cleanCopy(choice.title) && roster(choice.members) &&
          (choice.como===null || amount(choice.como) && (poll.totalComo===null || choice.como<=poll.totalComo)) &&
          (choice.selected===undefined || typeof choice.selected==='boolean') && choice.members.every(member=>row.members.includes(member)))) {
        throw new Error(`Invalid Gravity poll: ${poll.id}`)
      }
    }
  }
  if (badge.schema!==1 || !distinctById(badge.seasons) || episodes.size!==badge.seasons.reduce((sum,row)=>sum+row.episodes.length,0) ||
    ![1,2,3,4].every(n=>badge.seasons.some(row=>row.number===n && row.episodes.length>=4))) throw new Error('Invalid Badge War archive')
  for(const season of badge.seasons) {
    if (!idPattern.test(season.id) || season.number!==undefined && (!amount(season.number) || !season.number) ||
      !cleanCopy(season.title) || !cleanCopy(season.theme) || !copy(season.rules) || !url(season.source) ||
      !roster(season.members) || !roster(season.winners) || season.winners.some(id=>!season.members.includes(id)) ||
      season.gravity && !gravity.items.some(row=>row.id===season.gravity) ||
      !list(season.players,player=>season.members.includes(player.id) && amount(player.badges) && (player.benefits===undefined || amount(player.benefits))) ||
      !distinctById(season.players) || !season.episodes.length || !distinct(season.episodes.map(ep=>ep.number))) throw new Error(`Invalid Badge War season: ${season.id}`)
    for(const ep of season.episodes) {
      if (!videoId(ep.id) || !clips.has(ep.id) || date(ep.date)!==ep.date || !amount(ep.number) ||
        !cleanCopy(ep.title) || ep.rule!==undefined && !cleanCopy(ep.rule) ||
        ep.rounds && !list(ep.rounds,round=>cleanCopy(round.label) && list(round.changes,change=>season.members.includes(change.id) && integer(change.count)) && distinctById(round.changes)) ||
        ep.steps && !list(ep.steps,step=>cleanCopy(step.label) && list(step.groups,group=>cleanCopy(group.label) && roster(group.members) && group.members.every(id=>season.members.includes(id))))) {
        throw new Error(`Invalid Badge War episode: ${season.id} / ${ep.id}`)
      }
    }
  }
}

export async function liveGravities(existing, roster, today, read = async href=>(await fetchBody(href,{limit:3_000_000,timeout:5500})).toString('utf8')) {
  const keys=parseGravityIndex(await read(gravityUrl))
  const known=new Map(existing.items.map(row=>[row.id,row]))
  const retry=existing.items.filter(row=>!row.result&&row.polls.some(p=>p.tallyBlock))
    .map(x=>Number(/^cosmo-(\d+)$/.exec(x.id)?.[1])).filter(Boolean)
  const pending=[...new Set([...keys,...retry])].filter(id=>{
    const value=known.get(`cosmo-${id}`)
    return !value || !value.polls.length || value.polls.some(poll=>poll.totalComo===null||poll.tallyBlock&&!value.result) && Date.parse(value.end||value.start)>=Date.parse(today)-9*86400000
  }).slice(0,16)
  const fresh=(await mapLimit(pending,4,async id=>{
    try {
      const row=parseGravityPage(await read(`${gravityUrl}/tripleS/${id}`),id,roster)
      if ((kstDate(row.start) || row.start)<=today) return row
    } catch (error) { console.warn(`Gravity ${id}: ${error.message}`) }
  })).filter(Boolean)
  if (pending.length && !fresh.length) throw new Error('New Gravity detail pages unavailable')
  return fresh
}

export function mergeGravities(seed, previous, fresh, core) {
  const combined=new Map(previous.items.map(row=>[row.id,row]))
  for (const row of fresh) {
    const prior=combined.get(row.id)
    // Keep any final count already recorded if an upstream detail temporarily loses it.
    if (prior?.polls.some(poll=>poll.totalComo!==null) && !row.polls.some(poll=>poll.totalComo!==null)) {
      if(row.result&&!prior.result&&prior.polls.some(p=>p.tallyBlock)&&prior.end===row.end&&
        prior.polls.every(p=>row.polls.some(q=>q.id===p.id&&q.start===p.start&&q.end===p.end)))
        combined.set(row.id,{...prior,result:row.result})
      continue
    }
    if(prior?.polls.some(p=>p.tallyBlock)){
      // An early result may contain a title and only the top choice. Keep verified vote bars.
      for(const [i,p] of row.polls.entries()){
        const old=prior.polls.find(o=>o.id===p.id&&o.start===p.start&&o.end===p.end&&o.tallyBlock)
        if(!old)continue
        const full=p.choices.length>=old.choices.length&&p.choices.every(c=>c.como!==null)&&
          p.choices.reduce((n,c)=>n+c.como,0)===p.totalComo
        if(!full)row.polls[i]=old
      }
    }
    const releaseMatches=(core?.releases ?? []).flatMap(release=>release.tracks.flatMap(track=>row.result && track.title.toLowerCase()===row.result.toLowerCase() ?
      [{type:'release',id:release.id,label:track.title,track:track.title}] : [])).slice(0,2)
    combined.set(row.id, {...row,targets:prior?.targets?.length ? prior.targets : releaseMatches})
  }
  for (const row of seed.items) {
    const prior=combined.get(row.id)
    if (prior?.result && !row.result && prior.polls.some(poll=>poll.totalComo!==null)) {
      combined.set(row.id,{...row,result:prior.result,members:[...new Set([...row.members,...prior.members])].sort(),polls:prior.polls})
    } else combined.set(row.id,row)
  }
  return {schema:1,items:numberGravities(combined.values())}
}

export function updateBadgeWar(seed,previous,oneTheK,today) {
  const combined=new Map(previous.seasons.map(season=>[season.id,season]))
  for (const season of seed.seasons) {
    const episodes=new Map((combined.get(season.id)?.episodes ?? []).map(ep=>[ep.id,ep]))
    for (const ep of season.episodes) episodes.set(ep.id,ep)
    combined.set(season.id,{...season,episodes:[...episodes.values()].sort((a,b)=>a.number-b.number)})
  }
  const listed = new Set([...combined.values()].flatMap(season=>season.episodes.map(ep=>ep.id)))
  for (const row of oneTheK) {
    if (!row.date || row.date>today || listed.has(row.id)) continue
    const title=row.title
    const main=/triple\s*s|트리플에스/i.test(title) && !/외전|하이라이트|프리뷰|티저|teaser|trailer|shorts|commentary|비하인드/i.test(title)
    const season=title.match(/(?:배지\s*전쟁|Badge\s*War)\s*(\d+)/i)
    const number=title.match(/\bEP\s*\.?\s*(\d+)\b/i)
    if (!main || !season || !number) continue
    const sid=`s${Number(season[1])}`
    const current=combined.get(sid) ?? {id:sid,number:Number(season[1]),title:`Badge War ${Number(season[1])}`,theme:'1theK Originals 공식 시리즈',
      members:[],winners:[],players:[],rules:[],episodes:[],source:`https://www.youtube.com/watch?v=${row.id}`}
    if (current.episodes.some(ep=>ep.number===Number(number[1]))) continue
    current.episodes.push({number:Number(number[1]),id:row.id,date:row.date,title})
    current.episodes.sort((a,b)=>a.number-b.number)
    combined.set(sid,current)
    listed.add(row.id)
  }
  const sort=(a,b)=>(a.number ?? Number.MAX_SAFE_INTEGER)-(b.number ?? Number.MAX_SAFE_INTEGER)
  return {schema:1,seasons:[...combined.values()].sort(sort)}
}

export function badgeVideos(data) {
  return data.seasons.flatMap(season=>season.episodes.map(ep=>({
    id:ep.id,title:`${season.title} · ${ep.title}`,date:ep.date,kind:[ '0GQnwODHS3k','p9PGpE6-ViU' ].includes(ep.id)?'signal':'official',
    channel:season.number || ep.id==='5qOrdPsMh_M' ? '1theK Originals' : 'tripleS official',official:true,members:season.members,era:'Badge War',
  })))
}
