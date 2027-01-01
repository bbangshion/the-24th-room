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
      !Array.isArray(row.polls) || !distinctById(row.polls) || !history203(row)) throw new Error(`Invalid Gravity record: ${row.id}`)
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

// An activity record keeps only public choices and observed changes. It never contains votes or accounts.
const member203=/^S(?:0[1-9]|1\d|2[0-4])$/
const iso203=s=>stamp(s)&&s.includes('T')
const span203=p=>iso203(p.start)&&iso203(p.end)&&Date.parse(p.end)>Date.parse(p.start)
const name203=c=>c.title.normalize('NFKC').trim().toLowerCase()
const key203=c=>c.chainId?'id:'+c.chainId.toLowerCase():'name:'+name203(c)
const title203=c=>cleanCopy(c.title)&&c.title.length<=250&&list(c.members??[],id=>member203.test(id))&&
  (c.chainId===undefined||typeof c.chainId==='string'&&/^[a-z0-9_-]{1,96}$/i.test(c.chainId))
const set203=p=>Array.isArray(p.choices)&&p.choices.length>0&&p.choices.length<=256&&
  p.choices.every(c=>c&&title203(c))&&distinct(p.choices.map(key203))
const complete203=p=>amount(p.totalComo)&&p.choices.length>0&&p.choices.every(c=>amount(c.como))&&
  p.choices.reduce((n,c)=>n+c.como,0)===p.totalComo

function history203(row){
  if(row.changes203===undefined)return true
  const span=x=>!x||(iso203(x.before)&&iso203(x.after)&&Date.parse(x.before)!==Date.parse(x.after))
  const choices=x=>list(x,c=>c&&title203(c)&&Array.isArray(c.members))&&x.length<=256
  return list(row.changes203,h=>h&&iso203(h.at)&&row.polls.some(p=>p.id===h.pollId)&&
    choices(h.added)&&choices(h.removed)&&span(h.start)&&span(h.end)&&(h.start||h.end||h.added.length||h.removed.length))&&row.changes203.length<=12
}

function change203(old,poll) {
  if (!old || !set203(old) || !set203(poll) || !span203(old) || !span203(poll)) return
  const choices=(a,b)=>{
    const keys=new Set(b.choices.map(key203))
    // A missing or newly supplied chain ID on an unchanged label is not a candidate replacement.
    return a.choices.filter(c=>!keys.has(key203(c))&&!b.choices.some(v=>(!c.chainId||!v.chainId)&&name203(c)===name203(v))).map(c=>({title:c.title,members:[...(c.members??[])].sort()}))
      .sort((x,y)=>x.title.localeCompare(y.title,'en'))
  }
  const entry={pollId:poll.id,added:choices(poll,old),removed:choices(old,poll)}
  for(const k of ['start','end'])if(Date.parse(old[k])!==Date.parse(poll[k]))
    entry[k]={before:old[k],after:poll[k]}
  if(entry.added.length||entry.removed.length||entry.start||entry.end)return entry
}

function check203(prior,row) {
  if(!row.polls?.length || !distinctById(row.polls) || prior?.polls.some(p=>!row.polls.some(q=>q.id===p.id)))return false
  for(const p of row.polls){
    const old=prior?.polls.find(o=>o.id===p.id)
    if(!span203(p)||!set203(p))return false
    if(!old)continue
    // Preserve full previously recorded amounts, especially when Apollo briefly returns just one winner.
    if(complete203(old)&&(!complete203(p)||p.totalComo<old.totalComo||p.choices.length<old.choices.length))return false
    if(old.choices.some(c=>c.chainId)&&p.choices.some(c=>!c.chainId)){
      // Final announcements can omit all IDs. Only accept them when all prior labels match.
      const ids=new Map(old.choices.map(c=>[c.title,c.chainId]))
      if(p.choices.some(c=>!c.chainId&&!ids.get(c.title)))return false
      p.choices=p.choices.map(c=>c.chainId?c:{...c,chainId:ids.get(c.title)})
    }
    const change=change203(old,p)
    if(change?.removed.length){
      // Partial results are not proof of a withdrawal. Never remove a candidate from a settled round.
      if(old.totalComo!=null||p.totalComo!=null||p.choices.length<2||p.choices.some(c=>!c.chainId))return false
    }
    if(old.tallyBlock&&change)return false
  }
  return true
}

const edits203=(prior,row)=>row.polls.map(p=>change203(prior?.polls.find(o=>o.id===p.id),p)).filter(Boolean)
const fingerprint203=row=>JSON.stringify(row.polls.map(p=>[p.id,p.start,p.end,p.choices.map(key203).sort()]))

// Revisit a bounded set of unresolved historical single-poll records during Monday's first UTC sync.
// Fill missing fields only when a complete, matching result is published, never from the lead alone.
function archive203(prior,row){
  if(!prior||prior.polls.length!==1||row.polls.length!==1)return
  const p=prior.polls[0],next=row.polls[0]
  if(next.id!==p.id||Date.parse(next.start)!==Date.parse(p.start)||Date.parse(next.end)!==Date.parse(p.end)||
    !complete203(next)||!next.totalComo||p.totalComo!=null&&p.totalComo!==next.totalComo||
    p.choices.length!==next.choices.length||!set203(p)||change203(p,next))return
  const values=new Map(next.choices.map(c=>[name203(c),c.como]))
  if(p.choices.some(c=>!values.has(name203(c))||c.como!=null&&c.como!==values.get(name203(c))))return
  const winner=row.result&&p.choices.find(c=>name203(c)===name203({title:row.result}))
  if(!winner&&p.totalComo!==null)return
  return {...prior,result:winner?.title,polls:[{...p,totalComo:next.totalComo,choices:p.choices.map(c=>({
    ...c,como:values.get(name203(c)),...(c===winner?{selected:true}:{})
  }))}]}
}

export async function liveGravities(existing, roster, today, read = async href=>(await fetchBody(href,{limit:3_000_000,timeout:5500,restrict:true})).toString('utf8'), at=Date.now()) {
  const known=new Map(existing.items.map(row=>[row.id,row]))
  const day=Date.parse(today+'T00:00:00+09:00')
  // Recheck open polls even if absent from the first index page or its request fails.
  const active=existing.items.filter(r=>r.polls.some(p=>Date.parse(p.start)<day+86400000&&Date.parse(p.end)>=day-3600000))
  const ids=rows=>rows.map(x=>Number(/^cosmo-(\d+)$/.exec(x.id)?.[1])).filter(Boolean)
  const clock=new Date(at)
  const weekly=clock.getUTCDay()===1&&clock.getUTCHours()<6&&kstDate(clock.toISOString())===today&&process.env.SYNC_KIND!=='instagram'
  const backlog=new Set(weekly?ids(existing.items.filter(r=>!r.result&&r.polls.length===1&&Date.parse(r.end)<day-9*86400000)).slice(0,4):[])
  let keys=[]
  try { keys=parseGravityIndex(await read(gravityUrl)) }
  catch (error) { if(!active.length&&!backlog.size)throw error }
  const retry=existing.items.filter(row=>!row.result&&row.polls.some(p=>p.tallyBlock))
  const knownOpen=new Set(ids(active))
  const pending=[...new Set([...knownOpen,...keys,...ids(retry),...backlog])].filter(id=>{
    const value=known.get(`cosmo-${id}`)
    return knownOpen.has(id)||backlog.has(id)||!value || !value.polls.length || value.polls.some(poll=>poll.totalComo===null||poll.tallyBlock&&!value.result) && Date.parse(value.end||value.start)>=Date.parse(today)-9*86400000
  }).slice(0,16)
  const fresh=(await mapLimit(pending,4,async id=>{
    try {
      const href=`${gravityUrl}/tripleS/${id}`, prior=known.get(`cosmo-${id}`)
      const row=parseGravityPage(await read(href),id,roster)
      if (!prior && (kstDate(row.start)||row.start)>today)return
      if (!row.polls.length||!row.polls.every(p=>span203(p)&&set203(p)))throw Error('Incomplete poll details')
      if(backlog.has(id))return archive203(prior,row)??prior
      const changes=edits203(prior,row)
      if(changes.length){
        // Recheck changed choices and windows via the poll detail link. A failed or conflicting read
        // leaves all prior choices in place. An identical response on a later sync emits no new entry.
        const poll=changes[0].pollId.split('-').at(-1)
        const second=parseGravityPage(await read(href+'?poll='+poll),id,roster)
        if(!second.polls.every(p=>span203(p)&&set203(p))||fingerprint203(row)!==fingerprint203(second))throw Error('Unconfirmed correction')
      }
      return row
    } catch (error) { console.warn(`Gravity ${id}: ${error.message}`) }
  })).filter(Boolean)
  if (pending.length && !fresh.length) throw new Error('New Gravity detail pages unavailable')
  return fresh
}

export function mergeGravities(seed, previous, fresh, core, observed = Date.now()) {
  const combined=new Map(previous.items.map(row=>[row.id,row]))
  for (const incoming of fresh) {
    const row=structuredClone(incoming), prior=combined.get(row.id)
    if(prior?.changes203?.some(change=>Date.parse(change.at)>observed))continue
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
    if(!check203(prior,row))continue
    const updates=edits203(prior,row).map(edit=>({...edit,at:new Date(observed).toISOString()}))
    const history=[...updates,...(prior?.changes203||[])].slice(0,12)
    if(history.length)row.changes203=history
    if(prior?.result&&!row.result)row.result=prior.result
    // Stable presentation even when the source simply reorders an open ballot.
    for(const poll of row.polls){
      const old=prior?.polls.find(o=>o.id===poll.id)
      if(old&&poll.totalComo===null&&!change203(old,poll)){
        const order=new Map(old.choices.map((c,i)=>[key203(c),i]))
        poll.choices.sort((a,b)=>order.get(key203(a))-order.get(key203(b)))
      }
    }
    const releaseMatches=(core?.releases ?? []).flatMap(release=>release.tracks.flatMap(track=>row.result && track.title.toLowerCase()===row.result.toLowerCase() ?
      [{type:'release',id:release.id,label:track.title,track:track.title}] : [])).slice(0,2)
    combined.set(row.id, {...row,targets:prior?.targets?.length ? prior.targets : releaseMatches})
  }
  for (const row of seed.items) {
    const prior=combined.get(row.id)
    if (prior?.changes203?.length) {
      // A curated seed supplies editorial context, not a rollback to an older ballot.
      combined.set(row.id,{...row,start:prior.start,end:prior.end,members:prior.members,polls:prior.polls,
        result:row.result||prior.result,changes203:prior.changes203})
    } else if (prior?.polls.length===1 && row.polls.length===1 && row.polls[0].totalComo===null &&
      prior.polls[0].id===row.polls[0].id && complete203(prior.polls[0]) && !change203(row.polls[0],prior.polls[0])) {
      combined.set(row.id,{...row,result:row.result||prior.result,polls:prior.polls})
    } else if (prior?.result && !row.result && prior.polls.some(poll=>poll.totalComo!==null)) {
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
