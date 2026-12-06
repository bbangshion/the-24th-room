import { objektCopy } from './copy.js'
import { getManifest, getPicks, ownerIds, seedWork, countLabel } from './catalog.js'
import { cabinet } from './state.js'
import { qualityModes } from './model.js'
import { shell, link, el, select, command, escape, work } from './shared.js'
import { kstDay, dateSeed } from './model.js'
import { observeArtworkImages } from './media.js'

const browseModes = ['vault','wall','spectrum','atlas','era','evolution','contact']
const programs = ['curation','fashion','library','daily','rotation','connection']
const artModes = ['installation','hall','signature','light','silent','mirror']
const galleryModes = ['gallery','director','composition','memory']
const roomModules = {
  browse:()=>import('./browse.js'), frame:()=>import('./frame.js'), infinite:()=>import('./infinite.js'),
  programme:()=>import('./programme.js'), art:()=>import('./art.js'), gallery:()=>import('./gallery.js'),
}
const stores = new WeakMap()
function loadStyle() {
  const old=document.querySelector('link[data-objekt-style]')
  if (old) return Promise.resolve()
  return new Promise(resolve=>{
    const sheet=document.createElement('link')
    sheet.dataset.objektStyle=''
    sheet.rel='stylesheet'
    sheet.href=new URL('./objekt.css',import.meta.url)
    sheet.onload=resolve
    sheet.onerror=()=>{sheet.remove();resolve()}
    document.head.append(sheet)
  })
}
export function dayOwner(day) {
  return ownerIds[((dateSeed(day)%24)+24)%24]
}
function storefront(host,ctx) {
  const {o,manifest}=ctx
  const today=kstDay()
  const chosen=seedWork(ctx,dayOwner(today))
  const groups = [
    ['collection',['vault','infinite','spectrum','atlas','era','evolution','mirror']],
    ['art',['hall','installation','signature','light','silent']],
    ['programmes',['curation','fashion','contact','library','rotation','connection']],
    ['create',['gallery','composition','director','memory']],
  ]
  const lines=ownerIds.slice(0,24).map(id=>{
    const item=seedWork(ctx,id,true)
    return `<i style="--ob-colour:${item?.[3] || '#6c665a'}"></i>`
  }).join('')
  shell(host,ctx,'museum',`<div class="ob-lobby">
    <div class="ob-lobby-wall" aria-hidden="true">${lines}</div>
    <section class="ob-lobby-open"><p class="ob-mark">${o.snapshot}</p>
    <p class="ob-lobby-count"><b>${countLabel(manifest.counts.total,ctx)}</b> ${o.total}</p>
    <p>${o.independent}</p><p lang="en">Every Objekt, A Work of Art</p>${link(ctx,'infinite',o.infinite,'ob-link ob-primary')}</section>
    </div>
    <div class="ob-home-content">
      <section class="ob-today"><h2>${o.daily}</h2><p class="ob-mark">${o.automatic} · ${today} KST</p>
        ${chosen?work(ctx,chosen):''}${link(ctx,'daily',o.open)}</section>
      <div class="ob-doorway">${groups.map(([head,items])=>`<details${head==='collection'?' open':''}><summary>${o[head]}</summary>
        <ul>${items.map(item=>`<li>${link(ctx,item,o[item])}</li>`).join('')}</ul></details>`).join('')}</div>
    </div><div class="ob-settings">${select('quality',o.quality,qualityModes.map(x=>[x,o[x]]),ctx.objekt.data.quality)}</div>`,
    {mark:o.edition,lead:o.intro})
  el(host,'select[name=quality]').addEventListener('change',e=>ctx.objekt.selectQuality(e.target.value),{signal:ctx.signal})
}
function errorPanel(host,ctx,path) {
  const sources=ctx.manifest?.sources
  host.innerHTML=`<div class="objekt"><nav class="objekt-nav">${link(ctx,'',ctx.o.museum)}${ctx.anchor('atrium',escape(ctx.o.returning),'ob-link')}</nav>
    <header class="ob-heading"><h1 tabindex="-1">${ctx.o.failed}</h1>
    ${command('retry',ctx.o.retry)}${sources?` <a target="_blank" rel="noopener noreferrer" class="ob-link" href="${escape(sources.communityUrl)}">Objekt Top</a>`:''}
    </header></div>`
  el(host,'[data-ob=retry]').addEventListener('click',()=>{mount(host,path,ctx);},{signal:ctx.signal,once:true})
}
export async function mount(host,route,context) {
  if (context.signal.aborted) return
  const o=objektCopy(context.locale)
  let objekt=context.objekt || stores.get(context.cache)
  if (!objekt) {
    objekt=cabinet(context.storage)
    if (context.cache) stores.set(context.cache,objekt)
  }
  const ctx={...context,o,objekt}
  const limit=['performance','battery'].includes(objekt.data.quality) || navigator.connection?.saveData ? 1 : 2
  if (!context.objekt) observeArtworkImages(host,ctx.signal,limit)
  const [,,...parts]=route.split('/')
  const view=route.split('/')[1]
  try {
    const [manifest]=await Promise.all([getManifest(ctx),loadStyle()])
    if (ctx.signal.aborted) return
    ctx.manifest=manifest
    if (!view) {
      ctx.picks=await getPicks(ctx).catch(()=>null)
      if (!ctx.signal.aborted) storefront(host,ctx)
      return
    }
    const key=roomModules[view]?view:browseModes.includes(view)?'browse':programs.includes(view)?'programme':
      artModes.includes(view)?'art':galleryModes.includes(view)?'gallery':null
    if (!key) return errorPanel(host,ctx,route)
    const module=await roomModules[key]()
    if (!ctx.signal.aborted) await module.mount(host,ctx,view,parts)
  } catch (error) {
    if (!ctx.signal.aborted && error?.name!=='AbortError') errorPanel(host,ctx,route)
  }
}
