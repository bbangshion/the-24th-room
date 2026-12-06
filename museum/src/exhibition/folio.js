import { officialProfile } from '../registry.js'
import { portraitFor, portraitLink } from '../portrait-view.js'
import { dateMarkup, escape, external, loadPrintStyles, pick, readData } from './shared.js'
import { labels } from './labels.js'

function record(room,profile,view,context) {
  const {language,words,text,edition} = context
  const row = (label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`
  const names = ['ko','en','ja'].map(lang=>`<span lang="${lang}">${escape(room.name[lang])}</span>`).join(' · ')
  const brief = (ref)=>external(ref.url,text(ref.title))
  return `<div class="folio-metadata">
    <h3>${words.specifications}</h3>
    <dl>${row(words.names,names)}
      ${row(words.birth,dateMarkup(profile.birth,language))}
      ${profile.reveal.announcedAt ? row(words.announced,`${dateMarkup(profile.reveal.announcedAt,language)} · ${external(profile.reveal.announcementSource,words.source)}`) : ''}
      ${row(words.reveal,dateMarkup(profile.reveal.date,language))}
      ${row(words.dimensions,view.dimensionNames.map(escape).join(' · '))}
      ${row(words.current,`<span lang="en">${room.code} / ${escape(room.title)} · ${escape(edition.title)}</span>`)}</dl>
    <div class="folio-links">${external(officialProfile,words.facts)}${external(profile.reveal.video,words.officialIntro)}
      ${profile.reveal.support ? brief(profile.reveal.support) : ''}</div>
    <details><summary>${words.dimensionSources}</summary><div class="folio-links">
      ${view.dimensionSources.map(unit=>external(unit.source,unit.name)).join('')}</div></details></div>`
}

function behind(room,entry,context) {
  const {language,words,copy,text,edition,common} = context
  const picture = edition.plates?.[room.id] || portraitFor(room.id)
  const source = picture.variants && (edition.plates?.[room.id] ? picture : {...picture,...common.photograph})
  return `<p class="copy-lines">${text(entry.frame)}</p>
    ${source ? `<dl class="picture-dates">
    <dt>${words.photoContext}</dt><dd lang="en">${escape(source.program || source.event)}</dd>
    ${source.capture ? `<dt>${words.took}</dt><dd>${dateMarkup(source.capture,language)}</dd>` : ''}
    ${source.commonsDate ? `<dt>${words.posted} · Wikimedia Commons</dt><dd>${dateMarkup(source.commonsDate,language)}</dd>` : ''}
    </dl>` : ''}
    <p class="folio-links">${external(picture.source,words.source+' · '+picture.author)}
      ${external(picture.licenseUrl,picture.license)}${source?.video ? external(source.video,text(common.photograph.videoTitle)) : ''}</p>
    <p><small>${copy.converted}</small></p>
    <p class="copy-lines">${text(entry.context)} <small>${words.reading}</small></p>
    <p class="folio-links">${[...(entry.references || []),...edition.references.filter(ref=>['andless-mv','andless-day1','andless-day2','tour-la-diary'].includes(ref.id))].map(ref=>external(ref.url,pick(ref.title,language))).join('')}</p>`
}

function visual(entry,context) {
  const {words,text} = context
  return `<div class="material-study" role="img" aria-label="${escape(words.palette)} · ${text(entry.material)}">
    ${entry.palette.map(color=>`<i style="--sample:${escape(color)}"></i>`).join('')}</div>
    <p><small>${text(entry.material)}</small></p><p class="copy-lines">${text(entry.visual)}</p>`
}

function voice(room,quote,context) {
  const {language,words,text,common} = context
  const from = common.interviews[quote.interview]
  const published = language===from.language
  return `<figure>
    <blockquote lang="${published ? from.language : language}" cite="${escape(from.url)}">${published ? escape(quote.original) : text(quote.translation)}</blockquote>
    <figcaption><cite>${escape(room.name[language])} · ${escape(from.publisher)} · ${dateMarkup(from.date,language)}</cite>
      <p><small>${published ? words.quoteText : words.quoteTranslation}</small></p><p class="copy-lines">${text(quote.context)}</p>
      <div class="folio-links">${external(from.url,from.title)}</div>
    </figcaption></figure>
    ${published ? '' : `<details class="quote-source"><summary>${words.quoteText}</summary><p lang="${from.language}">${escape(quote.original)}</p></details>`}`
}

function sound(songs,context) {
  const {language,words,text} = context
  const types={participation:words.songParticipation,soundtrack:words.songSoundtrack,current:words.songCurrent,
    curator:words.songCurator,dimension:words.songDimension}
  return songs.map(song=>{
    const duration = song.duration ? ' · '+Math.floor(song.duration/60)+':'+String(song.duration%60).padStart(2,'0') : ''
    const unit=song.unit && !song.artist.includes(song.unit) ? ' · '+song.unit : ''
    return `<section class="track" data-purpose="${escape(song.purpose)}">
      <h3 class="track-title">${text(song.names)}</h3>
      <p class="track-meta">${types[song.purpose]} · ${escape(song.artist+unit+' · '+song.album)} · ${dateMarkup(song.date,language)}${duration}</p>
      <p class="copy-lines">${text(song.note)}</p>
      <div class="folio-links">${external(song.service,words.trackLink)}
        ${external(song.albumLink,words.album)}${song.video ? external('https://www.youtube.com/watch?v='+song.video,words.video) : ''}
        ${song.creative ? external(song.creative.source,words.creativeSource+' · '+song.creative.roles.map(role=>words[role]).join(', ')) : ''}
      </div></section>`
  }).join('')
}

export async function renderFolio(room,context,editionId) {
  const root = './collections/' + editionId + '/'
  const [entry, profile, edition, common] = await Promise.all([
    readData(new URL(root + 'rooms/' + room.id + '.json',import.meta.url)),
    readData(new URL('./profiles/' + room.id + '.json',import.meta.url)),
    readData(new URL(root + 'edition.json',import.meta.url)),
    readData(new URL('./sources.json',import.meta.url)),
    loadPrintStyles(),
  ])
  const {language} = context
  const c = {...context,edition,common,words:labels(language),text:value=>escape(pick(value,language))}
  const {words,text} = c
  const {view} = entry
  const panels = {
    behind:()=>behind(room,entry,c),
    visual:()=>visual(entry,c),
    voice:()=>entry.quote && voice(room,entry.quote,c),
    sound:()=>sound(view.songs,c),
    details:()=>`<p class="detail-text copy-lines">${text(entry.detail)}</p><p class="copy-lines">${text(entry.discovery)}</p>`,
  }
  const chapters = entry.order.map(key=>{
    const content = panels[key]()
    if (!content) return ''
    return `<details class="folio-entry" data-section="${key}" ${key==='details'?'id="folio-detail"':''}><summary>${words[key]}</summary>
      <div class="folio-entry-content">${content}</div></details>`
  }).join('')
  return `<section data-layout="${escape(entry.layout)}" aria-labelledby="folio-title">
    <div class="folio-lead">
      <div class="folio-essay"><p class="eyebrow">${words.portrait}</p><h2 id="folio-title">${text(entry.title)}</h2>
        <p class="copy-lines">${text(entry.essay)}</p><small class="article-reading">${words.reading}</small>
        <div class="folio-links">${external(entry.activity.url,pick(entry.activity.title,language))}
        ${entry.activity.date ? dateMarkup(entry.activity.date,language) : ''}
        ${portraitLink(context,room.id)}</div>
        ${view.latest?`<p class="track-meta">${words.recentDimension} · ${external(view.latest.url,view.latest.name+' · '+view.latest.title)} · ${dateMarkup(view.latest.date,language)}</p>`:''}</div>
      ${record(room,profile,view,c)}
    </div>${chapters}
  </section>`
}
