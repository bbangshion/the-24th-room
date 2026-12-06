import { byId } from '../registry.js'
import { find, ownerLabel, compact, colourFor, seedWork } from './catalog.js'
import { lights, lokal } from './copy.js'
import { framePath, hexRE, parseRef } from './model.js'
import { shell, dateMarkup, link, command, el, select, escape, swatch, external, escapeExit, frameLink } from './shared.js'
import { shareField, shareRoute } from '../museum/shared.js'
import { artworkImage } from './media.js'
import { isOriginalReference } from './media-url.js'

export function sourceSide(url,ctx,name) {
  return url ? external(url,name+' · '+ctx.o.original) : ''
}
export const lightOptions=ctx=>Object.entries(lights).map(([id,text])=>[id,lokal(text,ctx)])
function ambientStage(item,mode,faces,words) {
  const fallback=swatch(item)
  const views=faces.map(([side,url],index)=>`<div data-ob-panel="${side}"${index?' hidden':''}>
    ${artworkImage(url,side,item[2]+' · '+words[side],fallback,words.imageUnavailable)}</div>`)
  return `<div class="ob-stage" data-light="${mode}" style="--ob-art:${colourFor(item)}">
    <div class="ob-art-scale">${views.join('') || fallback}</div></div>`
}
export async function artwork(ctx,ref) {
  const record=await find(ctx,ref)
  return record?compact(record.owner,record.row):null
}
export async function renderFrame(host,ctx,ref,mode='frame') {
  const {o,manifest}=ctx
  const found=await find(ctx,ref)
  if (ctx.signal.aborted) return
  if (!found) {
    shell(host,ctx,'frame',link(ctx,'vault',o.vault),{lead:o.missing})
    return
  }
  const {owner,row,index,rows}=found
  const item=compact(owner,row), title=row[2]
  if(mode==='frame') ctx.objekt.visit(ref)
  const next=rows[index+1], prev=rows[index-1]
  const faces=[['front',row[8]],['back',row[9]]].filter(([side,url])=>isOriginalReference(url,side))
  const originalLinks=faces.map(([side,url])=>sourceSide(url,ctx,o[side])).join(' ')
  const flip=faces.length>1?`<div class="ob-face-picker" role="group" aria-label="${o.imageSide}">
    ${faces.map(([side],index)=>command('face',o[side],`data-ob-face="${side}" aria-pressed="${index===0}"`)).join('')}</div>`:''
  const light=mode==='light'?'spot':'natural'
  const trail = `<nav class="ob-frame-neighbours" aria-label="${o.position}">
      ${prev?frameLink(ctx,owner+'/'+prev[1],o.previous):'<span></span>'}
      <span>${index+1} / ${rows.length}</span>
      ${next?frameLink(ctx,owner+'/'+next[1],o.next):'<span></span>'}
    </nav>`
  const links = `<div class="ob-source-actions">${originalLinks}</div>`
  shell(host,ctx,mode,`${trail}<div class="ob-frame">
    <div class="ob-frame-work">${ambientStage(item,light,faces,o)}
      <div class="ob-art-controls">
      ${command('farther','−',`aria-label="${o.farther}"`)}${command('closer','+',`aria-label="${o.closer}"`)}
      ${select('light',o.lighting,lightOptions(ctx),mode==='light'?'spot':'natural')}
      ${command('silent',o.silent)}${flip}</div></div>
    <section class="ob-frame-label"><p class="ob-mark">${faces.length?o.imageLabel:o.graphic}</p>
    <dl><div><dt>${o.member}</dt><dd>${escape(row[10] || ownerLabel(owner,ctx))}</dd></div>
      <div><dt>${o.season}</dt><dd>${escape(manifest.seasons[row[4]])}</dd></div>
      <div><dt>${o.class}</dt><dd>${escape(manifest.classes[row[5]])}</dd></div>
      <div><dt>${o.date}</dt><dd>${dateMarkup(row[6],ctx.language)}</dd></div>
      <div><dt>${o.colour}</dt><dd>${hexRE.test(row[7]||'')?escape(row[7]):o.unknown}</dd></div></dl>
    <p class="ob-fine">${o.dateHelp}</p>${links}
    <div class="ob-source-actions">${command('pin',o.save)}${command('share',o.share)}</div>
    ${shareField(ctx.words)}
    <div class="ob-source-actions">${link(ctx,'wall/'+owner,o.wall)}
      ${byId[owner]?ctx.anchor(owner,escape(o.room),'ob-link'):row[11].map(id=>ctx.anchor(id,escape(ownerLabel(id,ctx)),'ob-link')).join(' ')}
      ${link(ctx,'mirror/'+ref,o.mirror)} ${mode!=='light'?link(ctx,'light/'+ref,o.light):''}${link(ctx,'connection/'+owner,o.connection)}</div>
    </section></div>
    <section class="ob-focus" hidden role="dialog" aria-modal="true" aria-label="${o.silent}">
      ${ambientStage(item,light,faces,o)}<button type="button" class="ob-control">${o.backFromArt}</button></section>`,
    {mark:ownerLabel(owner,ctx),title:mode==='frame'?title:o[mode]})
  const stage=el(host,'.ob-stage')
  const overlay=el(host,'.ob-focus')
  const trigger=el(host,'[data-ob=silent]')
  let zoom=1
  el(host,'.ob-art-controls').addEventListener('click',e=>{
    const control=e.target.closest('[data-ob]')
    const type=control?.dataset.ob
    if (type==='face') {
      const face=control.dataset.obFace
      for (const button of host.querySelectorAll('[data-ob-face]')) {
        button.setAttribute('aria-pressed',String(button.dataset.obFace===face))
      }
      for (const panel of host.querySelectorAll('[data-ob-panel]')) {
        panel.hidden=panel.dataset.obPanel!==face
      }
    } else if (type==='closer'||type==='farther') {
      zoom=Math.min(2.6,Math.max(1,zoom+(type==='closer'?.2:-.2)))
      stage.style.setProperty('--ob-zoom',zoom)
    }
  },{signal:ctx.signal})
  el(host,'select[name=light]').addEventListener('change',e=>{
    stage.dataset.light=e.target.value
    overlay.querySelector('.ob-stage').dataset.light=e.target.value
  },{signal:ctx.signal})
  el(host,'[data-ob=pin]').addEventListener('click',()=>{
    const result=ctx.objekt.pin(ref)
    ctx.status(o[result]||o.missing)
  },{signal:ctx.signal})
  el(host,'[data-ob=share]').addEventListener('click',()=>shareRoute(framePath(ref),host,ctx),{signal:ctx.signal})
  escapeExit(host,ctx,trigger,overlay)
  if (mode==='silent') trigger.click()
}
export async function mount(host,ctx,mode,parts) {
  const fallback=seedWork(ctx,'s21')?.slice(0,2).join('/')
  const ref=parts.length?parts.join('/'):fallback
  return renderFrame(host,ctx,parseRef(ref)?ref:null,mode)
}
