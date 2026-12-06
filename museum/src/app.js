import { byId, rooms, chapters, languages, officialProfile, officialDiscography } from './registry.js'
import { format, getCopy, preferredLanguage } from './i18n.js'
import { createJourney, readRoute, roomHash } from './journey.js'
import { attachStage, attachSwipe, loadRoom } from './stage.js'
import { createAudioDirector } from './audio.js'
import { pictureMarkup, portraitFor, portraitLink, portraitPicture } from './portrait-view.js'
import { artDirection } from './art-direction.js'
import { floorPlanMarkup } from './floor-plan.js'
import { appearanceKey, deviceLight, entranceMark, entrancePhoto, museumRoute, orderKey, readAppearance, readOrder } from './museum-entry.js'
import { currentCollection, detailCue, originalCollection, tourAt } from './tour-routes.js'

const $ = selector => document.querySelector(selector)
const main = $('#main')
const header = $('#masthead')
const rail = $('#navigation')
const dialog = $('#overlay')
const notice = $('#notice')
const skip = $('.skip-link')
const audio = createAudioDirector()
const canonical = new URL('../',import.meta.url)
const root = new URL('../../',import.meta.url)
const release = canonical.pathname.split('/').at(-2)
const getFile = path => new URL(path,canonical).href

let storage
try { storage = window.localStorage } catch { /* Use session memory. */ }
const journey = createJourney(storage)
const requestedLanguage = new URL(location.href).searchParams.get('lang')
let language = preferredLanguage(requestedLanguage, journey.data.language, navigator.language)
let t = getCopy(language)
let route, scope, lastFocus, ticketRequest = 0, soundRequest = 0, noticeTimer
let guided, collection = currentCollection, night = false
let appearance = readAppearance(storage)
let ordered = readOrder(storage)
let entranceSeen = false
let lightTimer
const museumDrafts = new Map()
try { night = storage?.getItem('the-24th-room:lighting:1') === 'night' } catch { /* Default light. */ }
const knownModules = new Set()
const loadedRooms = new Map()
let closingArtView = false
const andlessDayTwo = 'https://www.triplescosmos.com/channels/L2NoYW5uZWxzLzIyODk2/B00001/posts/andless-seoul-day2-772237'

const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))

function roomCollection(id, fallback=currentCollection) {
  return /^[a-z0-9-]{1,32}$/.test(id || '') ? id : fallback
}

function destination(id, tour, selection=collection) {
  const url = new URL(location.href)
  url.hash = roomHash(id)
  if (tourAt(id,tour)) url.searchParams.set('tour',tour)
  else url.searchParams.delete('tour')
  if (Object.hasOwn(byId,id) && selection !== currentCollection) url.searchParams.set('edition',selection)
  else url.searchParams.delete('edition')
  return url.pathname + url.search + url.hash
}

function anchor(id, label, className = '', extra = '', tour = '', selection=collection) {
  return `<a class="${className}" href="${esc(destination(id,tour,selection))}" data-route="${id}" ${tour ? `data-tour="${tour}"` : ''} ${extra}>${label}</a>`
}

function applyLighting() {
  document.body.toggleAttribute('data-night',night)
  const theme = document.body.dataset.theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme === 'paper' ? '#ece5d7' : night ? '#100f12' : '#151512')
  document.querySelectorAll('[data-action="night"]').forEach(button=>button.setAttribute('aria-pressed',String(night)))
  document.body.dataset.ambient = night ? 'midnight' : appearance.mode==='auto' ? deviceLight() : 'neutral'
  document.body.toggleAttribute('data-less',appearance.less)
  document.body.toggleAttribute('data-still',appearance.still)
  clearTimeout(lightTimer)
  if (!night && appearance.mode==='auto' && ['entrance','atrium','live-museum'].includes(route) && !document.hidden) {
    const now = new Date()
    const next = new Date(now)
    next.setMinutes(60,0,0)
    lightTimer = setTimeout(applyLighting,next-now)
  }
}

function setAppearance(patch) {
  if ('night' in patch) {
    night = patch.night === true
    try { storage?.setItem('the-24th-room:lighting:1',night?'night':'day') } catch { /* Current tab. */ }
  }
  const {mode=appearance.mode,less=appearance.less,still=appearance.still} = patch
  appearance = {mode,less,still}
  try { storage?.setItem(appearanceKey,JSON.stringify(appearance)) } catch { /* Current tab. */ }
  applyLighting()
}

function nightControl() {
  return `<button type="button" class="text-link night-switch" data-action="night" aria-pressed="${night}">${t.nightVisit}</button>`
}

function status(message) {
  clearTimeout(noticeTimer)
  notice.textContent = message
  noticeTimer = setTimeout(() => { notice.textContent = '' }, 5000)
}

function headerMarkup(inside) {
  const codes = ['KO','EN','JA']
  const names = ['한국어','English','日本語']
  const locales = languages.map((lang,index) =>
    `<button type="button" data-language="${lang}" lang="${lang}" aria-label="${codes[index]} · ${names[index]}" aria-pressed="${lang===language}">${codes[index]}</button>`
  ).join('')
  return `
    ${anchor('entrance','<span class="wordmark-mark" aria-hidden="true"></span><span>THE 24TH ROOM</span>','wordmark','lang="en"')}
    <div class="header-actions">
      ${inside ? `<div class="sound">
        <button type="button" class="sound-switch" data-action="sound" aria-pressed="${audio.enabled}" aria-label="${audio.enabled?t.soundOff:t.soundOn}">
          <span class="sound-mark" aria-hidden="true"><i></i><i></i><i></i></span><span>${t.sound}</span>
        </button>
        <details class="sound-level" ${audio.enabled?'':'hidden'}>
          <summary aria-label="${t.volume}"><span class="level-mark" aria-hidden="true"></span></summary>
          <label>${t.volume}<input type="range" id="volume" min="0" max="100" value="${Math.round(audio.volume*100)}"></label>
        </details>
      </div>` : ''}
      <div role="group" class="locales" aria-label="${t.language}">${locales}</div>
    </div>`
}

function lobbyPicture() {
  const {width,height,sizes,variants} = entrancePhoto
  const srcset = variants.map(([size,path]) => `${getFile(path)} ${size}w`).join(', ')
  return `<figure class="lobby-plate">
    <img class="lobby-image" src="${getFile(variants.at(-1)[1])}" srcset="${srcset}" sizes="${sizes}"
      width="${width}" height="${height}" alt="${esc(t.lobbyPhotoAlt)}" fetchpriority="high" decoding="async">
  </figure>`
}

function footer() {
  return `<footer class="colophon">
    <p lang="en">CREATED BY <a href="https://www.instagram.com/bbangshion/" rel="noopener noreferrer" target="_blank">@bbangshion</a></p>
    <p>${t.fan}</p>
    <button class="text-link" type="button" data-action="credits">${t.presskit}</button>
  </footer>`
}

const objektEntrance = {ko:'오브젝트 미술관',en:'The Objekt Museum',ja:'Objekt美術館'}
const objektWall = {ko:'작품 벽면',en:'Objekt wall',ja:'Objektの壁面'}
const objektCurrent = {ko:'현재 기획전',en:'Current exhibition',ja:'開催中の企画展'}

function entrance() {
  const last = byId[journey.data.last]
  const opening = !entranceSeen
  entranceSeen = true
  return `<div class="threshold" ${opening?'data-opening':''}>
      <div class="lobby-type">
        <div class="lobby-identity">
          <p class="eyebrow lobby-kicker">${t.exhibition}</p>
          ${entranceMark?`<img class="lobby-emblem" src="${getFile('media/triples-mark.webp')}" width="264" height="440" alt="" aria-hidden="true" decoding="async" fetchpriority="low">`:''}
        </div>
        <h1 class="lobby-title" tabindex="-1" lang="en"><span>The 24th</span><em>Room</em></h1>
        <p class="lobby-slogan" lang="en">24 Girls · 24 Worlds · One Universe</p>
        <div class="lobby-links">
          ${anchor(last?.id || 's01',`${last?t.resume:t.enter}<span class="door-line" aria-hidden="true"></span>`,'button button-entry')}
          ${anchor('map',t.map,'text-link')}
        </div>
        <div class="lobby-signoff">
          <p class="entrance-independence">${t.fan}</p>
          <a class="lobby-index micro" href="#/map" data-route="map"><span>S01</span><span aria-hidden="true"></span><span>S24</span><span class="sr-only">${t.map}</span></a>
        </div>
      </div>
      ${lobbyPicture()}
    </div><div class="entrance-passage">
      ${anchor('atrium',t.atrium,'text-link')}
      ${portraitLink(exhibitionContext(),last?.id)}
      <div class="entrance-objekt"><span>${objektCurrent[language]}</span>${anchor('objekt',objektEntrance[language],'text-link')}</div>
    </div>${footer()}`
}

function plan(message = '') {
  const {visited,last:current} = journey.data
  const selected = byId[current] || rooms[0]
  const context = exhibitionContext()
  const list = chapters.map((chapter,index) => {
    const doors = rooms.slice(index*6,index*6+6).map(room => {
      const here = room.id === current
      const seen = Boolean(visited[room.id])
      const state = here ? t.current : seen ? t.visited : t.unvisited
      return `<li>${anchor(room.id,
        `<span>${room.code}</span><strong>${room.name[language]}</strong><span lang="en">${room.title}</span><span class="sr-only">${state}</span>`,
        'plan-list-link',here?'aria-current="location"':'')}</li>`
    }).join('')
    return `<section aria-labelledby="wing-${index}"><h2 id="wing-${index}">${chapter[language]}</h2><ul>${doors}</ul></section>`
  }).join('')
  return `<div class="plan-area">
    <div class="plan-intro">
      <div><p class="eyebrow">${t.exhibition}</p><h1 tabindex="-1">${t.map}</h1><p>${message || t.mapIntro}</p></div>
      <div class="plan-progress">
        <label for="progress">${format(t.visitCount,{count:journey.count})}</label>
        <progress id="progress" max="24" value="${journey.count}">${journey.count}/24</progress>
      </div>
    </div>
    <div class="plan-actions">
      <button class="button button-paper" data-action="random" type="button">${t.random}</button>
      <button class="text-link" data-action="ticket" type="button">${t.ticket}</button>
      ${journey.complete ? anchor('ending',t.openEnding,'text-link') : ''}
      ${anchor(`exhibition/${currentCollection}`,t.exhibitionGuide,'text-link')}
      ${anchor('atrium',t.atrium,'text-link')}
      <div class="entrance-objekt"><span>${objektCurrent[language]}</span>${anchor('objekt',objektEntrance[language],'text-link')}</div>
    </div>
    <div class="plan-plate">
      <div class="plan-tools">
        <div class="plan-legend"><span><i class="legend-visited" aria-hidden="true"></i>${t.visited}</span><span><i class="legend-current" aria-hidden="true"></i>${t.current}</span></div>
        <button type="button" class="text-link zoom-plan" data-action="zoom-plan" aria-pressed="false" aria-controls="plan-viewport">${t.planMagnify}</button>
      </div>
      <div class="plan-viewport" id="plan-viewport" tabindex="0" role="region" aria-label="${t.map}">
        ${floorPlanMarkup({rooms,chapters,language,visited,current,copy:t})}
      </div>
      <div class="plan-portrait">
        ${anchor(selected.id,portraitPicture(selected.id,context,'(max-width: 700px) 64px, 104px'),'plan-portrait-print')}
        <div><p>${selected.code} · ${esc(selected.name[language])}</p>
          ${portraitLink(context,selected.id)}</div>
      </div>
      <details class="plan-list">
        <summary>${t.planList}</summary>
        <div class="plan-list-columns">${list}</div>
      </details>
    </div>
  </div>${footer()}`
}

function portraitMarkup(room,photo) {
  if (!photo) return ''
  const {wide,narrow,frame,tilt} = artDirection[room.id]
  const sizes = `(max-width: 700px) ${narrow[2]}vw, (max-width: 1300px) ${wide[2]}vw, 350px`
  const coordinates = (kind,values) => values.map((value,i) => `--${kind}-${['x','y','w','h'][i]}:${value}%`).join(';')
  const style = [coordinates('wide',wide),coordinates('narrow',narrow),`--print-ratio:${photo.width / photo.height}`,`--print-tilt:${tilt}deg`].join(';')
  return `<figure class="stage-picture" data-frame="${frame}" style="${style}">
    <div class="print">
      ${pictureMarkup(photo,{getFile,sizes,priority:true,alt:format(t.photoAlt,{name:room.name[language],event:photo.event})})}
    </div>
  </figure>`
}

function photographCredit(photo) {
  if (!photo) return ''
  return `<details class="photo-credit">
    <summary>${t.source}</summary>
    <p><a href="${esc(photo.source)}" target="_blank" rel="noopener noreferrer">${esc(photo.author)}</a> · <a href="${esc(photo.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(photo.license)}</a><br>
    <span lang="en">${esc(photo.event)}</span><br>${t.converted}</p>
  </details>`
}

function roomPage(room, animate, edition, photo) {
  const direction = artDirection[room.id]
  const max = direction.gesture === 'steps' ? 11 : 100
  const value = Math.round(room.rest * max)
  const accent = edition?.roomAccents?.[room.id] || room.accent
  return `<article class="room-area" data-room="${room.id}" data-composition="${room.composition}" data-transition="${animate ? direction.transition : 'cut'}" style="--accent:${esc(accent)};--stage-ratio:${direction.ratio}" aria-labelledby="room-title">
    <div class="room-heading">
      <div><p class="eyebrow room-label"><span>${room.code}</span><span>${room.name[language]}</span></p>
      <h1 id="room-title" tabindex="-1" lang="en">${room.title}</h1></div>
      <p class="room-track"><span class="sr-only">${t.position} </span><span>${room.code}</span><span>/</span><span>24</span></p>
    </div>
    <div class="room-composition">
      <div class="room-work">
        <div class="stage" data-artwork="${room.artwork}" data-gesture="${direction.gesture}" role="group" aria-label="${room.translation[language]}">
          <canvas aria-hidden="true"></canvas>
          ${portraitMarkup(room,photo)}
          <div class="stage-handle" role="slider" tabindex="0" aria-label="${room.action[language]}" aria-orientation="${direction.gesture==='vertical'?'vertical':'horizontal'}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}" hidden><i aria-hidden="true"></i></div>
          <div class="stage-recovery" hidden><p>${t.sceneFail}</p><button type="button" class="text-link" data-action="retry">${t.recover}</button></div>
        </div>
        <div class="work-tools">
          <div class="work-control">
            <label for="artwork-control">${room.action[language]}</label>
            <input id="artwork-control" type="range" min="0" max="${max}" step="1" value="${value}" style="--fill:${room.rest*100}%">
          </div>
          <button type="button" class="text-link art-view" data-action="art-view"><i aria-hidden="true"></i><span>${t.artView}</span></button>
        </div>
        <div class="detail-notice" role="status"><button type="button" class="text-link" data-action="folio-detail" hidden>${t.detailReveal}</button></div>
      </div>
      <aside class="room-note" aria-label="${t.note}">
        <div class="note-main">
          <div class="note-heading"><h2 class="eyebrow">${t.note}</h2><span>${room.code}</span></div>
          ${language==='en'?'':`<p class="note-work">${room.translation[language]}</p>`}
          <p class="note-copy">${esc(edition?.notes?.[room.id]?.[languages.indexOf(language)] || room.note[language])}</p>
          ${photographCredit(photo)}
          ${portraitLink(exhibitionContext(),room.id)}
        </div>
        <div class="note-footer">
          <button class="text-link" type="button" data-action="ticket">${t.ticket}</button>
          ${journey.complete ? anchor('ending',t.openEnding,'text-link ending-link') : ''}
        </div>
      </aside>
    </div>
    <details class="work-folio" id="work-folio">
      <summary>${t.readWork}</summary>
      <div class="folio-content"></div>
    </details>
    <div class="room-links">${anchor(`exhibition/${edition?.id || originalCollection}`,t.exhibitionGuide,'text-link')}${nightControl()}
      <button type="button" data-action="museum-save" data-item="room" data-ref="${room.id}" class="text-link">${t.collectWork}</button>
      <button type="button" data-action="museum-link" class="text-link">${t.shareLink}</button>
      ${anchor('studio/'+room.id,t.posterStudio,'text-link')}
      ${anchor('objekt/wall/'+room.id,objektWall[language],'text-link')}</div>
  </article>${footer()}`
}

function ending() {
  const shutters = rooms.map((room, index) => `<i style="--edge:${room.accent};--order:${index}"></i>`).join('')
  return `<div class="screening">
    <div class="screening-work" aria-hidden="true">${shutters}</div>
    <div class="screening-caption">
      <p class="eyebrow">${t.allVisited}</p>
      <h1 tabindex="-1">${t.endingTitle}</h1>
      <p>${t.endingNote}</p>
      <div class="screening-actions">
        ${anchor('room00',t.roomZero,'button button-entry')}
        <button type="button" data-action="ticket" class="button button-entry">${t.ticket}</button>
        ${anchor('map',t.map,'text-link')}${anchor('entrance',t.again,'text-link')}
      </div>
    </div>
  </div>${footer()}`
}

function roomRail(room) {
  if (guided) {
    const {id, stops, index} = guided
    const tourPage = `tours/${collection}`
    const before = index ? anchor(stops[index-1],t.previous,'rail-side rail-prev','',id) : anchor(tourPage,t.tourEnd,'rail-side rail-prev')
    const after = index+1 < stops.length ? anchor(stops[index+1],t.next,'rail-side rail-next','',id) : anchor(tourPage,t.tourEnd,'rail-side rail-next')
    return `<nav class="room-rail guided-rail" aria-label="${t.browse}">
      <div class="tour-marker"><span>${format(t.tourStop,{current:index+1,total:stops.length})}</span>${anchor(room.id,t.leaveTour,'text-link')}</div>
      <div class="rail-inner">${before}${anchor('map',t.map,'rail-mid')}${after}</div>
    </nav>`
  }
  const prev = rooms[room.index-1]
  const next = rooms[room.index+1]
  const before = prev ? anchor(prev.id,t.previous,'rail-side rail-prev') : anchor('entrance',t.again,'rail-side rail-prev')
  const after = next ? anchor(next.id,t.next,'rail-side rail-next') : anchor(journey.complete?'ending':'map',journey.complete?t.ending:t.map,'rail-side rail-next')
  return `<nav class="room-rail" aria-label="${t.browse}">
    <div class="rail-inner">${before}${anchor('map',`<span class="map-mark" aria-hidden="true"></span>${t.map}`,'rail-mid')}${after}</div>
  </nav>`
}

function updateTitle(room, page, title = '') {
  const prefix = room ? `${room.code} · ${room.title}` : page === 'map' ? t.map : page === 'ending' ? t.endingTitle : title
  document.title = prefix ? `${prefix} / THE 24TH ROOM` : 'THE 24TH ROOM'
}

function selectRoomNeighbor(delta) {
  const room = byId[route]
  if (!room || document.body.dataset.view === 'art') return
  if (guided) {
    const stop = guided.stops[guided.index+delta]
    return go(stop || `tours/${collection}`, stop ? guided.id : null)
  }
  const next = rooms[room.index + delta]
  go(next?.id || (delta < 0 ? 'entrance' : journey.complete ? 'ending' : 'map'))
}

function scheduleAdjacent(room, signal) {
  if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '') || !navigator.onLine) return
  const prepare = () => {
    if (signal.aborted || document.hidden) return
    for (const neighbor of [rooms[room.index + 1],rooms[room.index - 1]]) {
      if (neighbor && !knownModules.has(neighbor.id)) loadRoom(neighbor.id)
        .then(() => knownModules.add(neighbor.id)).catch(() => {})
    }
  }
  if ('requestIdleCallback' in window) {
    const idle = requestIdleCallback(prepare,{timeout:2200})
    signal.addEventListener('abort',()=>cancelIdleCallback(idle),{once:true})
  } else {
    const delay = setTimeout(prepare,520)
    signal.addEventListener('abort',()=>clearTimeout(delay),{once:true})
  }
}

function retainRoom(id, picture) {
  const file = picture || loadedRooms.get(id)
  loadedRooms.set(id,file)
  navigator.serviceWorker?.controller?.postMessage({type:'keep-room',id,picture:file,release})
}

function flushRetainedRooms() {
  const controller = navigator.serviceWorker?.controller
  if (!controller) return
  for (const [id,picture] of loadedRooms) controller.postMessage({type:'keep-room',id,picture,release})
}

function prepareRoom(room, signal, photo) {
  const stage = $('.stage')
  const range = $('#artwork-control')
  const img = stage.querySelector('img')
  const fallback = photo?.variants[0]?.webp
  const fallbackUrl = fallback && getFile(fallback)
  let triedFallback = false
  function recoverPortrait() {
    if (!triedFallback && fallbackUrl && img.currentSrc !== fallbackUrl) {
      triedFallback = true
      img.closest('picture').querySelectorAll('source').forEach(source=>source.remove())
      img.removeAttribute('srcset')
      img.src = fallbackUrl
    } else img.closest('figure')?.remove()
  }
  img?.addEventListener('error',recoverPortrait,{signal})
  img?.addEventListener('load',()=>retainRoom(room.id,img.currentSrc),{signal})
  if (img?.complete && img.naturalWidth > 0) retainRoom(room.id,img.currentSrc)
  if (img?.complete && !img.naturalWidth && img.currentSrc) recoverPortrait()
  const showFailure = () => {
    if (signal.aborted) return
    stage.querySelector('.stage-recovery').hidden = false
    stage.querySelector('.stage-handle').hidden = true
    range.disabled = true
  }
  attachSwipe(stage,selectRoomNeighbor,signal)
  loadRoom(room.id).then(scene => {
    if (signal.aborted) return
    knownModules.add(room.id)
    retainRoom(room.id,img?.naturalWidth ? img.currentSrc : null)
    const detail = stage.closest('.room-work').querySelector('[data-action="folio-detail"]')
    let previous = Number(range.value) / Number(range.max)
    attachStage({area:stage,range,room,scene,signal,onError:showFailure,onValue(value) {
      if (!detail.hidden) return
      const appearance = detailCue(room.index,value,previous)
      previous = value
      if (appearance) {
        detail.hidden = false
        stage.dataset.detail = appearance
      }
    }})
    scheduleAdjacent(room,signal)
  }).catch(showFailure)
}

function exhibitionContext() {
  return {anchor, copy:t, language, visit:{count:journey.count,complete:journey.complete,last:journey.data.last,persistent:journey.persistent}, getFile, nightControl}
}

function museumContext() {
  return {...exhibitionContext(),go,status,storage,signal:scope.signal,cache:museumDrafts,
    visited:journey.data.visited,order:ordered,appearance:{...appearance,night},setAppearance}
}

async function prepareMuseum(page,context,focus) {
  const host = $('#exhibition-page')
  try {
    const {mountMuseum} = await import('./museum/index.js')
    if (context.signal.aborted) return
    await mountMuseum(host,page,context)
    if (context.signal.aborted) return
    const heading = host.querySelector('h1')
    updateTitle(null,page,heading?.textContent)
    if (focus && [main,document.body].includes(document.activeElement)) heading?.focus({preventScroll:true})
  } catch {
    if (!context.signal.aborted) host.innerHTML = failedMarkup()
  }
}

async function saveMuseumWork(type,ref) {
  const context = museumContext()
  try {
    const {quickSave} = await import('./museum/index.js')
    quickSave({type,ref},context)
  } catch { if (!context.signal.aborted) status(t.exhibitionError) }
}

function registerMuseumVisit(room) {
  journey.visit(room)
  if (ordered.includes(room)) return
  ordered = [...new Set([...readOrder(storage),...ordered,room])].slice(0,24)
  try { storage?.setItem(orderKey,JSON.stringify(ordered)) } catch { /* Current tab. */ }
}

function pendingMarkup() {
  return `<p role="status">${t.exhibitionLoading}</p>`
}

function failedMarkup() {
  return `<p role="status">${t.exhibitionError}</p><button type="button" class="text-link" data-action="retry">${t.recover}</button>`
}

function focusDetail() {
  const detail = $('#folio-detail')
  if (!detail) return
  detail.open = true
  detail.querySelector('summary').focus()
}

function prepareFolio(room,signal,openSections,edition) {
  const folio = $('#work-folio')
  const body = folio.querySelector('.folio-content')
  folio.addEventListener('toggle',async () => {
    if (!folio.open || body.dataset.requested) return
    body.dataset.requested = 'true'
    body.innerHTML = pendingMarkup()
    const context = exhibitionContext()
    try {
      const {renderFolio} = await import('./exhibition/folio.js')
      if (signal.aborted) return
      const markup = await renderFolio(room,context,edition)
      if (signal.aborted) return
      body.innerHTML = markup
      for (const section of body.querySelectorAll('[data-section]')) section.open = openSections?.includes(section.dataset.section) || false
      if (folio.dataset.target && folio.open) focusDetail()
      delete folio.dataset.target
    } catch {
      if (!signal.aborted) body.innerHTML = failedMarkup()
    }
  },{signal})
  if (openSections) folio.open = true
}

function openDetail() {
  const folio = $('#work-folio')
  folio.open = true
  if ($('#folio-detail')) focusDetail()
  else {
    folio.dataset.target = 'detail'
    folio.querySelector('summary').focus()
  }
}

async function prepareExhibition(page,signal,focus) {
  const host = $('#exhibition-page')
  const context = exhibitionContext()
  try {
    const {renderExhibition} = await import('./exhibition/index.js')
    if (signal.aborted) return
    const content = await renderExhibition(page,context)
    if (signal.aborted) return
    host.innerHTML = content || `<h1 tabindex="-1">${t.missing}</h1>${anchor(`exhibition/${currentCollection}`,t.exhibitionGuide,'text-link')}`
    if (content && page.startsWith('exhibition/')) {
      const id = page.split('/')[1]
      import('./museum/store.js').then(({cabinet})=>{
        cabinet(storage).recordEdition(id)
      }).catch(()=>{})
    }
    updateTitle(null,page,host.querySelector('h1')?.textContent)
    if (focus && (document.activeElement === document.body || document.activeElement === main)) host.querySelector('h1')?.focus({preventScroll:true})
  } catch {
    if (!signal.aborted) host.innerHTML = failedMarkup()
  }
}

async function openRoomEdition(id,room) {
  const {collections,editionFor} = await import('./exhibition/collections/index.js')
  const edition = await editionFor(id,await collections())
  return edition?.rooms.includes(room.id) ? edition : null
}

function paintPage(page, {focus=false,keepScroll=false,force=false} = {}) {
  if (page===route && !force) return
  const folio = page===route && $('#work-folio')
  const openSections = folio?.open ? [...folio.querySelectorAll('[data-section][open]')].map(section=>section.dataset.section) : null
  const animate = Boolean(route && route !== page)
  if (dialog.open) dialog.close()
  ticketRequest++
  scope?.abort()
  scope = new AbortController()
  route = page
  const query = new URL(location.href).searchParams
  guided = tourAt(route,query.get('tour'))
  const room = byId[route]
  collection = room ? roomCollection(query.get('edition')) : currentCollection
  const playEnding = page==='ending' && journey.complete
  const showPlan = ['map','missing','ending'].includes(page) && !playEnding
  const hasExhibition = !room && !playEnding && !showPlan && page !== 'entrance'
  if (room) registerMuseumVisit(room.id)
  if (playEnding) journey.showEnding()
  audio.setRoom(room?.index ?? null)
  document.documentElement.lang = language
  document.body.dataset.theme = showPlan ? 'paper' : 'graphite'
  document.body.dataset.page = room ? 'room' : page
  skip.textContent = t.skip
  header.innerHTML = headerMarkup(Boolean(room))
  updateTitle(room,showPlan ? 'map' : route)
  if (playEnding) main.innerHTML = ending()
  else if (showPlan) main.innerHTML = plan(page==='missing' ? t.missing : page==='ending' ? t.endingLocked : '')
  else if (hasExhibition) main.innerHTML = `<article id="exhibition-page" aria-label="${t.exhibitionGuide}">${pendingMarkup()}</article>${footer()}`
  else if (!room) main.innerHTML = entrance()
  rail.innerHTML = room ? roomRail(room) : ''
  applyLighting()
  const art = Boolean(room && history.state?.artRoom === route)
  const signal = scope.signal
  if (room) {
    const install = edition => {
      if (signal.aborted) return
      const photo = edition?.plates?.[room.id] || portraitFor(room.id)
      main.innerHTML = roomPage(room,animate,edition,photo)
      prepareRoom(room,signal,photo)
      prepareFolio(room,signal,openSections,edition?.id || originalCollection)
      const artwork = history.state?.artRoom === route
      setArtView(artwork,focus && artwork)
      if (focus && document.activeElement===main) {
        main.querySelector('h1')?.focus({preventScroll:true})
      }
    }
    if (collection===originalCollection) install()
    else {
      main.innerHTML = `<div class="room-area">${pendingMarkup()}</div>`
      openRoomEdition(collection,room).then(install,()=>install())
    }
  }
  if (hasExhibition) {
    if (museumRoute(page)) prepareMuseum(page,museumContext(),focus)
    else prepareExhibition(page,signal,focus)
  }
  setArtView(art,focus && art)
  if (!keepScroll) window.scrollTo(0,0)
  if (focus && !art) (main.querySelector('h1') || main).focus({preventScroll:true})
}

function go(page,tour,selection=collection) {
  const samePage = page === route
  if (samePage && collection===selection && (guided?.id || null) === (tourAt(page,tour)?.id || null)) return
  history.pushState({},'',destination(page,tour,selection))
  paintPage(page,{focus:true,force:samePage,keepScroll:samePage})
}

function setArtView(active, focusControl = false) {
  if (active) document.body.dataset.view = 'art'
  else delete document.body.dataset.view
  const control = main.querySelector('[data-action="art-view"]')
  if (!control) return
  control.querySelector('span').textContent = active ? t.exitArtView : t.artView
  if (focusControl) control.focus({preventScroll:true})
}

function toggleArtView() {
  if (closingArtView) return
  if (history.state?.artRoom === route) {
    closingArtView = true
    history.back()
    return
  }
  history.pushState({...history.state,artRoom:route},'',location.href)
  setArtView(true,true)
}

function zoomPlan(button) {
  const viewport = $('#plan-viewport')
  const active = button.getAttribute('aria-pressed') === 'true'
  button.setAttribute('aria-pressed',String(!active))
  viewport.classList.toggle('is-zoomed',!active)
  viewport.scrollLeft = active ? 0 : (viewport.scrollWidth - viewport.clientWidth) / 2
}

function openOverlay(title, html, opener) {
  lastFocus = opener
  dialog.innerHTML = `<div class="overlay-heading"><h2 id="overlay-title">${title}</h2><form method="dialog"><button class="text-link" type="submit">${t.close}</button></form></div>${html}`
  dialog.showModal()
}

dialog.addEventListener('click',event => {
  if (event.target !== dialog) return
  const bounds = dialog.getBoundingClientRect()
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close()
})

dialog.addEventListener('close',() => {
  if (!dialog.open && lastFocus?.isConnected) lastFocus.focus({preventScroll:true})
})

function openCredits(opener) {
  openOverlay(t.presskit,`<div class="credits-body"><p>${t.fan}</p>
    <p lang="en">THE 24TH ROOM · CREATED BY @bbangshion</p>
    <ul><li><a href="${officialProfile}" target="_blank" rel="noopener noreferrer">${t.official}</a></li>
    <li><a href="${officialDiscography}" target="_blank" rel="noopener noreferrer">tripleS Discography</a></li>
    <li><a href="${andlessDayTwo}" target="_blank" rel="noopener noreferrer">${t.andlessSource}</a></li></ul></div>`,opener)
}

async function shareCurrent(opener) {
  const signal = scope.signal
  const url = new URL(location.href)
  for (const name of [...url.searchParams.keys()]) {
    if (!['edition','tour'].includes(name)) url.searchParams.delete(name)
  }
  url.searchParams.set('lang',language)
  if (navigator.share) {
    try { await navigator.share({title:document.title,url:url.href}); return }
    catch (error) { if (error.name==='AbortError') return }
  }
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url.href)
      if (!signal.aborted) status(t.linkCopied)
      return
    }
  } catch { /* A selectable address remains available. */ }
  if (signal.aborted || dialog.open) return
  openOverlay(t.shareLink,`<input class="share-address" aria-label="${t.copyLink}" type="url" value="${esc(url.href)}" readonly>`,opener)
  const field = dialog.querySelector('input')
  field.focus()
  field.select()
}

async function openTicket(opener, complete = false) {
  const returnFocus = dialog.contains(opener) ? lastFocus : opener
  if (dialog.open) dialog.close()
  const job = ++ticketRequest
  const signal = scope.signal
  openOverlay(complete ? t.completionTicket : t.ticket,`<div class="ticket-placeholder" role="status">${t.ticketPending}</div>`,returnFocus)
  const gallery = byId[route]
  try {
    const ticket = await import('./ticket.js')
    if (!signal.aborted && dialog.open && job===ticketRequest) ticket.mountTicket({dialog,language,t,rooms,visited:journey.data.visited,selected:gallery?.id || journey.data.last || 's01',complete})
  } catch {
    if (signal.aborted || !dialog.open || job!==ticketRequest) return
    $('.ticket-placeholder').innerHTML = `<p>${t.ticketFail}</p><button type="button" data-action="${complete?'completion-ticket':'ticket'}" class="text-link">${t.ticketRetry}</button>`
  }
}

function randomRoom() {
  const fresh = rooms.filter(room => !journey.data.visited[room.id] && room.id!==route)
  const choices = fresh.length ? fresh : rooms.filter(room => room.id!==route)
  go(choices[Math.floor(Math.random()*choices.length)].id)
}

async function toggleSound(button) {
  const job = ++soundRequest
  button.disabled = true
  try {
    await audio.toggle()
    if (job!==soundRequest) return
    const current = header.querySelector('[data-action="sound"]')
    current?.setAttribute('aria-pressed',String(audio.enabled))
    current?.setAttribute('aria-label',audio.enabled ? t.soundOff : t.soundOn)
    const level = header.querySelector('.sound-level')
    if (level) {
      level.hidden = !audio.enabled
      if (!audio.enabled) level.open = false
    }
  } catch { status(t.soundError) }
  finally { button.disabled = false }
}

function chooseLanguage(next) {
  if (language===next) return
  language = next
  t = getCopy(language)
  journey.setLanguage(language)
  const url = new URL(location.href)
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang',language)
    history.replaceState(history.state,'',url)
  }
  paintPage(route,{force:true,keepScroll:true})
  header.querySelector(`[data-language="${language}"]`)?.focus({preventScroll:true})
}

document.addEventListener('click',event => {
  if (!(event.target instanceof Element)) return
  const item = event.target.closest('[data-route],[data-action],[data-language],.skip-link')
  if (!item || event.defaultPrevented) return
  if (item.classList.contains('skip-link')) {
    event.preventDefault()
    main.focus()
    return
  }
  if (item.dataset.route) {
    if (event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const selection = roomCollection(new URL(item.getAttribute('href') || '',location.href).searchParams.get('edition'))
    go(item.dataset.route,item.dataset.tour,selection)
    return
  }
  if (item.dataset.language) return chooseLanguage(item.dataset.language)
  switch (item.dataset.action) {
    case 'ticket': return openTicket(item)
    case 'completion-ticket': if (journey.complete) return openTicket(item,true); return
    case 'folio-detail': return openDetail()
    case 'night': return setAppearance({night:!night})
    case 'museum-save': return saveMuseumWork(item.dataset.item,item.dataset.ref)
    case 'museum-link': return shareCurrent(item)
    case 'random': return randomRoom()
    case 'sound': return toggleSound(item)
    case 'credits': return openCredits(item)
    case 'art-view': return toggleArtView()
    case 'zoom-plan': return zoomPlan(item)
    case 'retry': return location.reload()
  }
})

document.addEventListener('input',event => {
  if (event.target.id==='volume') audio.setVolume(Number(event.target.value)/100)
})

document.addEventListener('keydown',event => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || dialog.open) return
  if (event.key === 'Escape' && document.body.dataset.view === 'art') {
    event.preventDefault()
    toggleArtView()
    return
  }
  if (event.target instanceof Element && event.target.closest('button,a,input,select,textarea,[contenteditable],summary,[role="slider"]')) return
  if (byId[route] && ['ArrowRight','ArrowLeft'].includes(event.key)) {
    event.preventDefault()
    selectRoomNeighbor(event.key==='ArrowRight' ? 1 : -1)
  }
})

window.addEventListener('offline',()=>status(t.offline))
window.addEventListener('online',()=>status(t.online))
document.addEventListener('visibilitychange',applyLighting)
const synchronize = () => {
  closingArtView = false
  const page = readRoute(location.hash,journey.data.last)
  if (page === route) {
    const query = new URL(location.href).searchParams
    const nextTour = tourAt(page,query.get('tour'))
    if (guided?.id !== nextTour?.id || (byId[page] && roomCollection(query.get('edition')) !== collection)) {
      return paintPage(page,{force:true,keepScroll:true,focus:true})
    }
    const art = Boolean(byId[route] && history.state?.artRoom === route)
    if (art !== (document.body.dataset.view === 'art')) setArtView(art,true)
    return
  }
  paintPage(page,{focus:true})
}
window.addEventListener('popstate',synchronize)
window.addEventListener('hashchange',synchronize)

history.scrollRestoration = 'manual'
const initial = readRoute(location.hash,journey.data.last)
if (!location.hash) history.replaceState({},'',roomHash(initial))
paintPage(initial)
if (!navigator.onLine) status(t.offline)
if (!journey.persistent) status(t.storageError)
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.addEventListener('controllerchange',flushRetainedRooms)
  const register = () => navigator.serviceWorker.register(new URL('sw.js',root)).catch(()=>{})
  if (document.readyState==='complete') register()
  else window.addEventListener('load',register,{once:true})
}
