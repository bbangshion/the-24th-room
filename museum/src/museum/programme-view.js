import { currentCollection } from '../tour-routes.js'
import { portraitLink } from '../portrait-view.js'
import { screenings, releases } from './programme-data.js'
import { youtube } from './programme.js'
import { wall, escape, button, external, picture, attribution } from './shared.js'

function cinema(host,ctx) {
  const {words:w,anchor,locale,copy,signal}=ctx
  const stage=`<div class="screen-programme" aria-live="polite"></div>
     <ol class="screen-list" aria-label="${w.program}">${screenings.map((film,i)=>`<li>
       ${button('show',film.title,'program-entry',`data-film="${i}" aria-pressed="${i===0}"`)}
       <time datetime="${film.date}">${film.date}</time></li>`).join('')}</ol>`
  wall(host,ctx,'cinema',stage,{kicker:w.program})
  const screen=host.querySelector('.screen-programme')
  let chosen=ctx.cache.get('cinema') || 0
  function show(index, focus=false) {
    chosen=index
    ctx.cache.set('cinema',index)
    const film=screenings[chosen]
    screen.innerHTML=`<div class="screen-lintel" style="--film-accent:${film.accent}">
      <span lang="en">${escape(film.title)}</span><time datetime="${film.date}">${film.date}</time>
    </div>
    <div class="screen-caption">
      <p class="eyebrow">${film.kind[locale]}</p><p class="copy-lines">${film.note[locale]}</p>
      <div class="museum-actions">${button('play',w.openPlayer,'button button-entry','aria-expanded="false" aria-controls="cinema-player"')}
        ${external(youtube(film.id),w.original)}${external(film.source,w.pressSource)}${anchor(film.room,w.enterRoom,'text-link')}</div>
    </div><div id="cinema-player" hidden></div>`
    host.querySelectorAll('[data-film]').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===chosen)))
    if (focus) screen.querySelector('[data-local=play]')?.focus({preventScroll:true})
  }
  show(chosen)
  host.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-local]')
    if (!trigger) return
    if (trigger.dataset.local==='show') return show(Number(trigger.dataset.film))
    if (trigger.dataset.local!=='play') return
    const holder=screen.querySelector('#cinema-player')
    const isOpen=trigger.getAttribute('aria-expanded')==='true'
    holder.hidden=isOpen
    if (isOpen) holder.replaceChildren()
    else {
      const film=screenings[chosen]
      const iframe=document.createElement('iframe')
      iframe.title=film.title+' · '+w.program
      iframe.referrerPolicy='strict-origin-when-cross-origin'
      iframe.allow='encrypted-media; fullscreen; picture-in-picture'
      iframe.allowFullscreen=true
      iframe.src='https://www.youtube-nocookie.com/embed/'+film.id+'?autoplay=0&playsinline=1'
      holder.append(iframe)
    }
    trigger.textContent=isOpen?w.openPlayer:w.closePlayer
    trigger.setAttribute('aria-expanded',String(!isOpen))
  },{signal})
}

function timeGallery(host,ctx) {
  const {words:w,copy,anchor,locale}=ctx
  wall(host,ctx,'time-gallery',`<ol class="time-gallery">${releases.map((release,i)=>`<li style="--period:${release.color}" data-period="${i}">
    <div class="time-object">${release.id==='assemble24'?picture('s24',ctx,'(max-width:700px) 44vw, 240px',false,true):
      '<div class="time-shapes" aria-hidden="true"><i></i><i></i><i></i></div>'}</div>
    <div class="time-legend">
      <time datetime="${release.date}">${release.date}</time>
      <p lang="en" class="eyebrow">${escape(release.title)}</p>
      <h2>${release.chapter[locale]}</h2>
      <p class="copy-lines">${release.note[locale]}</p>
      <div class="museum-actions">${external(release.music,w.pressSource)}
        ${release.video?external(youtube(release.video),w.original):''}${anchor(release.room,w.enterRoom,'text-link')}
        ${release.id==='andless'?anchor('book/'+currentCollection,w.book,'text-link')+portraitLink(ctx,release.room):''}
        ${release.id==='assemble24'?portraitLink(ctx,'s24',true):''}
      </div>
      ${release.id==='assemble24'?attribution(['s24'],copy,true):''}
    </div>
  </li>`).join('')}</ol>`)
}

export function mount(host,route,ctx) {
  if (route==='cinema') cinema(host,ctx)
  else timeGallery(host,ctx)
}
