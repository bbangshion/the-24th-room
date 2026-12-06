import { dateMarkup, escape, external } from '../exhibition/shared.js'
import { colourFor, ownerLabel } from './catalog.js'
import { framePath, inkFor } from './model.js'
import { artworkImage } from './media.js'

export { dateMarkup, escape, external }
export const select = (name, label, entries, value)=>`<label>${escape(label)}<select name="${name}">
  ${entries.map(([id,text])=>`<option value="${escape(id)}"${String(id)===String(value)?' selected':''}>${escape(text)}</option>`).join('')}
  </select></label>`
export const command = (action,label,attrs='')=>`<button type="button" class="ob-control" data-ob="${action}" ${attrs}>${escape(label)}</button>`
export function link(ctx,path,text,cls='ob-link',attrs='') {
  return ctx.anchor('objekt'+(path?'/'+path:''),escape(text),cls,attrs)
}
export function frameLink(ctx,ref,text,cls='ob-link') {
  return ctx.anchor(framePath(ref),escape(text),cls)
}
export function credits(ctx) {
  const sources=ctx.manifest.sources
  return `<details class="ob-credits"><summary>${ctx.o.source}</summary><p>${ctx.o.photoCredits}</p><p>
    ${external(sources.communityUrl,'Objekt Top')} · ${external(sources.officialUrl,ctx.o.official)} ·
    ${external(sources.termsUrl,'COSMO Terms of Use')}</p></details>`
}
export function shell(host,ctx,key,html,{title='',lead='',mark='',variant=''}={}) {
  const o=ctx.o
  host.innerHTML=`<div class="objekt" data-ob-page="${key}" data-ob-variant="${escape(variant)}">
    <nav class="objekt-nav" aria-label="${o.museum}">${link(ctx,'',o.museum)}${ctx.anchor('atrium',escape(o.returning),'ob-link')}</nav>
    <header class="ob-heading">${mark?`<p class="ob-mark">${escape(mark)}</p>`:''}
      <h1 tabindex="-1">${escape(title || o[key])}</h1>${lead?`<p class="ob-lead copy-lines">${escape(lead)}</p>`:''}
    </header>${html}${credits(ctx)}</div>`
}
export function swatch(item,{code=true}={}) {
  const color=colourFor(item)
  const serial=item[2].match(/[0-9]{2,4}[A-Z]?$/i)?.[0] || item[0].toUpperCase()
  return `<span class="ob-swatch" style="--ob-art:${color};--ob-ink:${inkFor(color)}" aria-hidden="true">
    <span class="ob-swatch-id">${escape(item[0].toUpperCase())}</span><i></i>${code?`<span class="ob-serial">${escape(serial)}</span>`:''}</span>`
}
export function work(ctx,item,{style='',note='',date=false}={}) {
  const [owner,slug,code,,day,front]=item
  const label=`<span class="ob-caption"><strong>${escape(code)}</strong><span>${escape(ownerLabel(owner,ctx))}${date&&day?' · '+dateMarkup(day,ctx.language):''}</span></span>`
  return `<figure class="ob-work ${style}">${ctx.anchor(framePath(owner+'/'+slug),artworkImage(front,'front','',swatch(item))+label,'ob-work-link')}
    ${note?`<figcaption class="copy-lines">${escape(note)}</figcaption>`:''}</figure>`
}
export function workStrip(ctx,items,cls='ob-grid',note=()=>'',date=false) {
  return `<div class="${cls}">${items.map(item=>work(ctx,item,{date,note:note(item)})).join('')}</div>`
}
export function camera(ctx,items,label) {
  return `<div class="ob-art-list"><p>${escape(label)}</p><ol>${items.map(item=>`<li>${frameLink(ctx,item[0]+'/'+item[1],item[2])}</li>`).join('')}</ol></div>`
}
export function escapeExit(host,ctx,trigger,view) {
  const reenable=()=>{
    view.hidden=true
    trigger.focus()
  }
  function key(e) {
    if (view.hidden) return
    if (e.key==='Escape') { e.preventDefault();reenable() }
    if (e.key==='Tab') { e.preventDefault();view.querySelector('button').focus() }
  }
  trigger.addEventListener('click',()=>{view.hidden=false;view.querySelector('button').focus()},{signal:ctx.signal})
  view.addEventListener('click',reenable,{signal:ctx.signal})
  document.addEventListener('keydown',key,{signal:ctx.signal})
}
export const el = (host,query)=>host.querySelector(query)
