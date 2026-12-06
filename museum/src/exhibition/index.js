import { byId, rooms } from '../registry.js'
import { currentCollection, tourRoutes } from '../tour-routes.js'
import { pictureMarkup, portraitFor, portraitLink } from '../portrait-view.js'
import { collections, editionFor } from './collections/index.js'
import { dateMarkup, escape, external, loadPrintStyles, pick } from './shared.js'
import { labels } from './labels.js'
import { galleryBands } from './room-zero-art.js'

function sheet(route, title, body, context, style = '') {
  const {anchor, words, copy} = context
  const share = (route==='edition' || route.startsWith('book-')) ? `<button type="button" class="text-link" data-action="museum-link">${copy.shareLink}</button>` : ''
  return `<div class="publication ${route}" ${style}>
    <div class="publication-return">${anchor('map',copy.map,'text-link')}${anchor('exhibitions',words.exhibitionList,'text-link')}${share}</div>
    ${title}
    ${body}
  </div>`
}

function collectionPage(edition, context) {
  const {anchor, text, words, nightControl} = context
  const [first] = edition.rooms
  return sheet('edition',`<header class="edition-title">
    <p class="eyebrow">${edition.id===currentCollection?words.selected:words.former} <span lang="en"> · ${escape(edition.number)}</span></p>
    <h1 tabindex="-1" lang="en">${escape(edition.title)}</h1>
    <p class="edition-subtitle">${text(edition.subtitle)}</p></header>`,
  `<div class="edition-body">
    <div class="edition-lead"><p class="copy-lines">${text(edition.intro)}</p><p class="copy-lines">${text(edition.photoPolicy)}</p>
      ${edition.publishedAt ? dateMarkup(edition.publishedAt,context.language) : ''}
      <div class="publication-nav">${anchor(first,words.openRoom,'button button-entry','','',edition.id)}
      ${anchor('book/'+edition.id,words.book,'text-link')}${portraitLink(context,first,edition.id!==currentCollection)}${edition.tours.length ? anchor('tours/'+edition.id,words.tours,'text-link') : ''}
      <button type="button" class="text-link" data-action="museum-save" data-item="season" data-ref="${edition.id}">${context.copy.collectWork}</button></div>
    </div>
    <aside class="edition-context" aria-label="${words.films}">
      <h2>${words.films}</h2>
      <ul>${edition.references.map(ref=>`<li>${external(ref.url,text(ref.title))}</li>`).join('')}</ul>
    </aside>
  </div>
  <div class="night-dial">${nightControl()}<p>${words.nightNote}</p></div>`,context,`style="--edition-accent:${edition.accent}"`)
}

function editionList(editions,context) {
  const {anchor,text,words} = context
  return sheet('edition-directory',`<h1 tabindex="-1">${words.exhibitionList}</h1>`,
    `<ul class="edition-directory-list">${editions.map(edition=>`<li>
      <p lang="en" class="eyebrow">${escape(edition.number)}</p>
      ${anchor('exhibition/'+edition.id,`<strong lang="en">${escape(edition.title)}</strong>`,'text-link')}
      <p>${text(edition.subtitle)}</p></li>`).join('')}</ul>`,context)
}

function cover(edition,context) {
  const {anchor,text,words} = context
  const book = 'book/'+edition.id
  return sheet('book-cover',`<header class="book-jacket">
    <p class="eyebrow">${words.book} <span lang="en">/ ${escape(edition.number)}</span></p>
    <h1 tabindex="-1" lang="en">${escape(edition.title)}</h1>
    <p lang="en" class="jacket-title">Beyond<br><em>the Portrait</em></p>
    <p lang="en" class="jacket-credit">THE 24TH ROOM &nbsp; / &nbsp; @bbangshion</p></header>`,
    `<div class="book-opening">
      <section class="book-preface"><h2>${words.foreword}</h2><p class="copy-lines">${text(edition.foreword)}</p>
      ${anchor(book+'/1',words.openBook,'button button-paper')}</section>
      <nav aria-label="${words.contents}" class="book-contents"><h2>${words.contents}</h2>
        <ol>${edition.chapters.map((chapter,i)=>`<li>${anchor(book+'/'+(i+1),text(chapter.title),'text-link')}</li>`).join('')}</ol>
        ${anchor(book+'/colophon',words.colophon,'text-link')}
      </nav>
    </div>`,context,`style="--edition-accent:${edition.accent}"`)
}

function plate(room,edition,context,opening) {
  const {anchor,text,language,words,copy,getFile} = context
  const photo = edition.plates?.[room.id] || portraitFor(room.id)
  const plateNote = edition.plateNotes?.[room.id] || edition.notes?.[room.id]
  const note = plateNote ? pick(plateNote,language) : room.note[language]
  const alt=copy.photoAlt.replace('{name}',room.name[language]).replace('{event}',photo.event)
  const figure=pictureMarkup(photo,{getFile,alt,sizes:'(max-width: 700px) 66vw, 248px',priority:opening})
  return `<figure class="book-plate" data-plate="${room.id}" style="--plate-color:${room.accent}">
    <div class="plate-image">${figure}</div>
    <figcaption><p class="plate-index" lang="en">${room.code} <span aria-hidden="true">/</span> ${escape(edition.number)}</p>
      <h2 lang="en">${escape(room.title)}</h2>
      <p class="plate-name">${escape(room.name[language])}</p>
      <p class="copy-lines">${escape(note)}</p>
      <p class="plate-credit">${external(photo.source,photo.author)} <span aria-hidden="true">·</span> ${external(photo.licenseUrl,photo.license)}</p>
      ${anchor(room.id,words.openRoom,'text-link','','',edition.id)}
      ${portraitLink(context,room.id)}
    </figcaption>
  </figure>`
}

function chapterPage(edition,i,context) {
  const chapter = edition.chapters[i]
  if (!chapter) return null
  const {anchor, words, text} = context
  const book = 'book/'+edition.id
  const next = i+1 < edition.chapters.length ? book+'/'+(i+2) : book+'/colophon'
  return sheet('book-chapter',`<header class="chapter-title">
    <p class="eyebrow">${words.book} <span aria-hidden="true">·</span> ${i+1} / ${edition.chapters.length}</p>
    <h1 tabindex="-1">${text(chapter.title)}</h1><p class="copy-lines">${text(chapter.intro)}</p></header>`,
    `<div class="book-plates" data-arrangement="${chapter.arrangement}">${chapter.rooms.map((id,index)=>plate(byId[id],edition,context,index===0)).join('')}</div>
    <nav aria-label="${words.book}" class="book-pagination">
    ${anchor(i>0 ? book+'/'+i : book,i>0 ? words.previousPage : words.outsideBook,'text-link')}
    ${anchor(book,words.contents,'text-link')}
    ${anchor(next,i+1 === edition.chapters.length ? words.colophon : words.nextPage,'text-link')}</nav>`,context)
}

function colophon(edition,context) {
  const {anchor, words, text, visit} = context
  return sheet('book-colophon',`<header class="chapter-title"><p class="eyebrow">${words.book}</p>
    <h1 tabindex="-1">${words.colophon}</h1></header>`,`<div class="book-end">
    <p lang="en">24 Girls · 24 Worlds · One Universe</p><p class="copy-lines">${text(edition.colophon)}</p>
    <p class="copy-lines">${text(edition.photoPolicy)}</p><p lang="en">${escape(edition.credit)}</p>
    <div class="publication-nav">${anchor('book/'+edition.id,words.outsideBook,'text-link')}
    ${anchor('exhibition/'+edition.id,edition.id===currentCollection?words.selected:words.former,'text-link')}
    ${visit.complete ? anchor('room00',context.copy.roomZero,'text-link') : ''}</div>
  </div>`,context)
}

function tours(edition,context) {
  const {anchor, words, text} = context
  return sheet('tour-directory',`<header class="chapter-title"><p class="eyebrow" lang="en">${escape(edition.title)}</p>
    <h1 tabindex="-1">${words.tours}</h1><p>${words.directions}</p></header>`,
    `<ol class="tour-list">${edition.tours.map(tour=>{
      const stops = tourRoutes[tour.id]
      return `<li><section>
        <div class="tour-description"><h2 lang="en">${escape(tour.title)}</h2><p class="copy-lines">${text(tour.note)}</p>
          ${anchor(stops[0],words.tourStart,'button button-entry','',tour.id,edition.id)}</div>
        <ol class="tour-stops" aria-label="${words.route}">${stops.map(stop=>{
          const room = byId[stop]
          return `<li style="--stop-color:${room.accent}">${anchor(stop,`<span>${room.code}</span><span lang="en">${escape(room.title)}</span>`,'text-link','',tour.id,edition.id)}</li>`
        }).join('')}</ol></section></li>`
    }).join('')}</ol>`,context)
}

function finalRoom(current,context) {
  const {anchor, words, copy, visit, text} = context
  const title = `<header class="chapter-title"><p class="eyebrow" lang="en">ROOM 00</p><h1 tabindex="-1" lang="en">We Are One</h1></header>`
  if (!visit.complete) return sheet('final-room final-room-locked',title,`<p>${words.roomZeroGate}</p>
    <progress max="24" value="${visit.count}" aria-label="${escape(copy.visitCount.replace('{count}',visit.count))}">${visit.count} / 24</progress>
    ${!visit.persistent ? `<p>${copy.storageError}</p>` : ''}
    <div class="publication-nav">${anchor('map',copy.map,'button button-entry')}
    ${visit.last ? anchor(visit.last,words.beginFromLast,'text-link') : ''}</div>`,context)
  const artwork = galleryBands(rooms).map(({room,points,opacity})=>
    `<polygon points="${points.map(point=>point.join(',')).join(' ')}" fill="${room.accent}" opacity="${opacity}"/>`
  ).join('')
  return sheet('final-room',title,`<figure class="room-zero-plate">
    <svg viewBox="0 0 1000 640" role="img" aria-label="${escape(words.zeroArtwork)}"><path fill="#201f1d" d="M0 0h1000v640H0z"/>${artwork}</svg>
  </figure><div class="final-note">
    <p lang="en">24 Girls · 24 Worlds · One Universe</p>
    <p class="copy-lines">${words.zeroNote}</p>
    <div class="publication-nav"><button type="button" class="button button-entry" data-action="completion-ticket">${copy.completionTicket}</button>
    ${anchor('ending',copy.openEnding,'text-link')}${anchor('finale',copy.finale,'text-link')}${anchor('book/'+current.id,words.book,'text-link')}</div>
    <div class="zero-sources">${current.references.filter(ref=>ref.id!=='andless-release').map(ref=>external(ref.url,text(ref.title))).join('')}</div>
    <p class="eyebrow" lang="en">${escape(current.credit)}</p>
  </div>`,context)
}

export async function renderExhibition(route,context) {
  const {language} = context
  const contextWithCopy = {...context,words:labels(language),text:value=>escape(pick(value,language))}
  const [kind, id, section] = route.split('/')
  const [index] = await Promise.all([collections(),loadPrintStyles()])
  if (kind === 'exhibitions') {
    const editions = await Promise.all(index.map(id=>editionFor(id,index)))
    return editionList(editions.filter(Boolean),contextWithCopy)
  }
  const edition = await editionFor(id || currentCollection,index)
  if (!edition) return null
  if (kind === 'room00') return finalRoom(edition,contextWithCopy)
  if (kind === 'exhibition') return collectionPage(edition,contextWithCopy)
  if (kind === 'tours') return tours(edition,contextWithCopy)
  if (!section) return cover(edition,contextWithCopy)
  if (section === 'colophon') return colophon(edition,contextWithCopy)
  return chapterPage(edition,Number(section)-1,contextWithCopy)
}
