import { byId } from '../registry.js'
import { portraitFor, portraitPicture, creditsFor } from '../portrait-view.js'
import { escape } from '../exhibition/shared.js'
import { artistTitle, encodeShare } from './model.js'

export { escape }

export const picture = portraitPicture

export function wall(host,ctx,key,content,{kicker='',intro='',layout=key}={}) {
  host.innerHTML=`<div class="museum-wing" data-wing="${layout}">
    <nav class="museum-returns" aria-label="${ctx.words.atrium}">${ctx.anchor(key==='atrium'?'entrance':'atrium',key==='atrium'?ctx.copy.again:ctx.words.atrium,'text-link')}${ctx.anchor('map',ctx.copy.map,'text-link')}</nav>
    <header class="museum-heading">${kicker?`<p class="eyebrow">${escape(kicker)}</p>`:''}<h1 tabindex="-1">${escape(ctx.words[key])}</h1>${intro?`<p class="copy-lines">${escape(intro)}</p>`:''}</header>${content}</div>`
}

export const button=(action,label,style='text-link',extra='')=>`<button class="${style}" type="button" data-local="${action}" ${extra}>${escape(label)}</button>`
export const external=(url,label)=>`<a class="text-link" href="${escape(url)}" rel="noopener noreferrer" target="_blank">${escape(label)}</a>`

export function attribution(ids,words,archive=false) {
  const links=[...new Set(ids)].map(id=>creditsFor(portraitFor(id,archive),id)).filter(Boolean)
  return links.length ? `<details class="museum-credits"><summary>${escape(words.source || 'Credits')}</summary><p>${links.join(' · ')}</p></details>` : ''
}

export function workSelect(ids,language,selected) {
  return ids.map(id=>`<option value="${escape(id)}" ${id===selected?'selected':''}>${escape(byId[id] ? byId[id].code+' · '+byId[id].name[language] : artistTitle(id))}</option>`).join('')
}

export const options=(values,selected,labels)=>values.map(key=>`<option value="${escape(key)}" ${selected===key?'selected':''}>${escape(labels[key]||key)}</option>`).join('')

export function download(blob,name) {
  const url=URL.createObjectURL(blob)
  const link=document.createElement('a')
  link.href=url;link.download=name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1500)
}

export function jsonDownload(data,name) {
  download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),name+'.json')
}

export async function readFileInput(input) {
  const file=input.files?.[0]
  input.value=''
  if (!file || file.size>180_000) throw Error('Unsupported document')
  return JSON.parse(await file.text())
}

export async function shareRoute(route,host,ctx,{native=true}={}) {
  const field=host.querySelector('.museum-share')
  if (!route || !field) return ctx.status(ctx.words.invalid)
  const url=new URL(location.pathname,location.origin)
  url.searchParams.set('lang',ctx.language)
  url.hash='/'+route
  field.hidden=false
  const input=field.querySelector('input')
  input.value=url.href
  if (native && navigator.share) {
    try { await navigator.share({title:'THE 24TH ROOM',url:url.href});return }
    catch (error) { if (error.name==='AbortError') return }
  }
  try {
    if (!navigator.clipboard) throw Error('Clipboard unavailable')
    await navigator.clipboard.writeText(url.href)
    ctx.status(ctx.words.copied)
  } catch { input.focus();input.select();ctx.status(ctx.words.shareReady) }
}

export const shareField=words=>`<label class="museum-share" hidden>${words.link}<input type="url" readonly></label>`

export function notifySave(ctx,kind) {
  const messages={saved:ctx.store.persistent?'saved':'memory',already:'already',full:'full',invalid:'invalid'}
  ctx.status(ctx.words[messages[kind] || 'invalid'])
}

export function sharePersonal(value) {
  const token=encodeShare(value)
  return token ? 'personal/view/'+token : ''
}
