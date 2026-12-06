import { byId, officialProfile } from '../registry.js'
import { currentCollection } from '../tour-routes.js'
import { picture, attribution } from '../museum/shared.js'
import { portraitLink } from '../portrait-view.js'
import { showDates, anniversaries } from '../museum/agenda-data.js'
import { birthdays } from '../museum/birthdays.js'
import { dayOwner } from './index.js'
import { kstDay, dateSeed, ownerRE } from './model.js'
import { getPrograms, getPicks, shard, seedWork, ownerIds, ownerLabel, compact } from './catalog.js'
import { lokal } from './copy.js'
import { link, shell, workStrip, work, escape, external, dateMarkup, select, el } from './shared.js'

const fashionPortraits={'stage-couture':['s03','s07','s18','s24'],'pink-reverie':['s21']}
const groups={curation:'theme',library:'book',fashion:'fashion'}
const suffix=(item,ctx)=>Array.isArray(item)?lokal(item,ctx):item

function songMarkup(song,ctx) {
  const title=suffix(song.track || song.names,ctx)
  const note=lokal(song.reason || song.note,ctx)
  return `<section class="ob-song"><h2>${ctx.o.music}</h2><h3>${escape(title)}</h3>
    <p>${escape(song.album)}</p><p class="copy-lines">${escape(note)}</p>
    <p>${external(song.service,ctx.copy.trackLink || ctx.o.open)} ${song.video?external('https://www.youtube.com/watch?v='+song.video,ctx.copy.video || 'YouTube'):''}</p>
    </section>`
}
export async function roomSongs(owner,ctx) {
  if (!byId[owner]) return []
  const url=ctx.getFile('src/exhibition/collections/'+currentCollection+'/rooms/'+owner+'.json')
  const response=await fetch(url,{signal:ctx.signal})
  if (!response.ok) throw Error('Room sound is unavailable')
  return (await response.json()).view?.songs || []
}

async function programme(host,ctx,mode,id) {
  const {o,signal}=ctx
  const programs=(await getPrograms(ctx)).filter(edition=>edition.wing===groups[mode])
  if (signal.aborted) return
  const exact=programs.find(edition=>edition.id===id)
  if (id && !exact) {
    shell(host,ctx,mode,link(ctx,mode,o[mode]),{lead:o.missing})
    return
  }
  const directory=`<ol class="ob-programme-list">${programs.map(item=>
    `<li>${link(ctx,mode+'/'+item.id,lokal(item.title,ctx))}<span>${item.works.length} ${o.total}</span></li>`).join('')}</ol>`
  if (!exact) {
    const feature=programs[0]
    shell(host,ctx,mode,`<div class="ob-editions"><section><h2>${escape(lokal(feature.title,ctx))}</h2>
      <p class="copy-lines">${escape(lokal(feature.intro,ctx))}</p>${link(ctx,mode+'/'+feature.id,o.open,'ob-link ob-primary')}</section>
      ${work(ctx,feature.works[0])}</div>${directory}
      ${mode==='library'?ctx.anchor('book/'+currentCollection,escape(ctx.words.book)+' · ANDLESS','ob-link')+
        portraitLink(ctx,ctx.visit.last,true,'ob-link'):''}`,
      {lead:mode==='library'?o.bookIntro:''})
    return
  }
  const selected=fashionPortraits[exact.id]
  const clothes=selected?.length ? `<section class="ob-fashion-film">${selected.map(id=>`<figure>
    ${ctx.anchor('portraits/assemble24/'+id,picture(id,ctx,'(max-width: 650px) 54vw, 360px',false,true))}
    <figcaption>${escape(ownerLabel(id,ctx))} · ASSEMBLE24 ${attribution([id],ctx.copy,true)}</figcaption></figure>`).join('')}</section>` : ''
  const catalogue=workStrip(ctx,exact.works,mode==='library'?'ob-book':mode==='fashion'?'ob-contact':'ob-grid ob-curation',
    item=>lokal(exact.notes?.[item[1]],ctx),['seasons','time-fragments','the-beginning'].includes(exact.id))
  ctx.objekt.exhibition(mode+'/'+exact.id)
  shell(host,ctx,mode,`${clothes}${catalogue}
    ${exact.music?songMarkup(exact.music,ctx):''}<nav class="ob-edition-nav">${link(ctx,mode,o[mode])}${link(ctx,'vault',o.vault)}</nav>
    ${mode==='library' || ['time-fragments','the-beginning'].includes(exact.id)?portraitLink(ctx,ctx.visit.last,true,'ob-link'):''}
    ${directory}`,{title:lokal(exact.title,ctx),lead:lokal(exact.intro,ctx),mark:o.curator})
}

async function rotation(host,ctx,mode) {
  const {o,signal}=ctx
  ctx.picks=await getPicks(ctx).catch(()=>null)
  if(signal.aborted)return
  const time=kstDay()
  const today=seedWork(ctx,dayOwner(time))
  if(mode==='daily') {
    const target=today?.slice(0,2).join('/')
    const dates=time+' KST'
    shell(host,ctx,mode,`<div class="ob-daily">${today?work(ctx,today,{date:true}):''}
      <div><h2>${today?escape(today[2]):o.empty}</h2>
      ${target?link(ctx,'frame/'+target,o.open,'ob-link ob-primary'):''}
      <p>${link(ctx,'rotation',o.rotation)}</p></div></div>`,
      {mark:o.automatic+' · '+dates})
    ctx.objekt.exhibition('daily')
    return
  }
  const seed=dateSeed(time)
  const weekly=seedWork(ctx,ownerIds[((Math.floor((seed+3)/7)%24)+24)%24])
  const monthly=seedWork(ctx,ownerIds[(Number(time.slice(0,4))*12+Number(time.slice(5,7)))%24])
  const ids=Object.keys(birthdays).filter(id=>birthdays[id]?.slice(5)===time.slice(5))
  const a=anniversaries.filter(x=>x.date<=time&&x.date.slice(5)===time.slice(5))
  const active=showDates.filter(x=>x.date<=time&&x.until>=time)
  const month=Number(time.slice(5,7))
  const seasonal=['blue','green','yellow','orange'][Math.floor((month%12)/3)]
  const brief=`<div class="ob-rotating">
    ${[[o.daily,today],[o.weekly,weekly],[o.monthly,monthly]].map(([label,item])=>`<section>
      <h2>${label}</h2><p class="ob-mark">${o.automatic}</p>${item?work(ctx,item):''}</section>`).join('')}</div>
    <div class="ob-calendar">${ids.length?`<section><h2>${o.birthday}</h2>${ids.map(id=>link(ctx,'evolution/'+id,ownerLabel(id,ctx))).join(' · ')}
    <p>${external(officialProfile,o.source)}</p></section>`:''}
    ${a.length||active.length?`<section><h2>${o.anniversary}</h2><ul>${[...a,...active].map(record=>
      `<li>${external(record.music||record.url,record.title)}</li>`).join('')}</ul></section>`:''}
    <section><h2>${o.seasonal}</h2>${link(ctx,'infinite/colour/'+seasonal,o.spectrum)}</section>
    <section><h2>${o.recent}</h2>${link(ctx,'infinite/time/'+ctx.manifest.dates.latestCatalogDate.slice(0,4),o.open)}<p>
      ${o.date} · ${dateMarkup(ctx.manifest.dates.latestCatalogDate,ctx.language)}</p></section>
    <section><h2>${o.curator}</h2>${link(ctx,'curation/24-colors',o.curation)}</section></div>`
  shell(host,ctx,mode,brief,{mark:time+' KST'})
  ctx.objekt.exhibition(mode)
}

async function connection(host,ctx,mode,id) {
  const owner=ownerRE.test(id)&&id!=='group'?id:'s21'
  const songs=await roomSongs(owner,ctx)
  if(ctx.signal.aborted)return
  shell(host,ctx,mode,`<form class="ob-inline">${select('owner',ctx.o.member,ownerIds.slice(0,24).map(id=>[id,ownerLabel(id,ctx)]),owner)}</form>
    <div class="ob-songs">${songs.map(song=>songMarkup(song,ctx)).join('')}</div>${ctx.anchor(owner,escape(ctx.o.room),'ob-link')}`,
    {mark:ownerLabel(owner,ctx),lead:ctx.o.musicNote})
  el(host,'select').addEventListener('change',e=>ctx.go('objekt/connection/'+e.target.value),{signal:ctx.signal})
}
export async function mount(host,ctx,mode,parts) {
  if (mode==='connection') return connection(host,ctx,mode,parts[0])
  return groups[mode]?programme(host,ctx,mode,parts[0]):rotation(host,ctx,mode)
}
