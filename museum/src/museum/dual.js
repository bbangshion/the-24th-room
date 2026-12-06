import { portraitLink, portraitWords } from '../portrait-view.js'
import { byId } from '../registry.js'
import { idOfPair, pairProfile, roomIds } from './model.js'
import { drivePair } from './pair-art.js'
import { wall, button, escape, picture, attribution, workSelect, shareField, shareRoute, notifySave } from './shared.js'
import { dateMarkup, external } from '../exhibition/shared.js'

export function pairMount(profile,ctx) {
  const faces=profile.rooms.map((room,i)=>`<figure data-side="${i+1}" style="--side-color:${room.accent}">
    ${picture(room.id,ctx,'(max-width:700px) 34vw, 310px',true)}<figcaption>${room.code} · ${escape(room.name[ctx.language])}</figcaption>
  </figure>`).join('')
  return `<div class="dual-installation" data-composition="${profile.style}" style="--side1:${profile.palette[0]};--side2:${profile.palette[1]}">
    <canvas width="768" height="452" aria-hidden="true"></canvas><div class="dual-portraits">${faces}</div>
  </div>`
}

export function observePair(installation,profile,ctx,values) {
  const quiet=ctx.appearance.less||ctx.appearance.still||matchMedia('(prefers-reduced-motion: reduce)').matches
  const canvas=installation.querySelector('canvas')
  if (quiet) {canvas.width=504;canvas.height=296}
  return drivePair(canvas,profile,ctx.signal,values,quiet)
}

async function pairReferences(host,profile,ctx) {
  const panel=host.querySelector('.dual-references')
  try {
    const url=new URL('../content/pairs/'+profile.rooms[0].id+'.json',import.meta.url)
    const response=await fetch(url,{signal:ctx.signal})
    if (!response.ok) return
    const index=await response.json()
    const entries=index[profile.id]
    if (!entries?.length || ctx.signal.aborted) return
    const links=entries.map(item=>`<li>${external(item.url,item.name+' · '+item.title)} · ${dateMarkup(item.date,ctx.language)}</li>`)
    panel.querySelector('ul').innerHTML=links.join('')
    panel.hidden=false
  } catch { /* The artwork can be viewed when the release notes are unavailable. */ }
}

export function mount(host,route,ctx) {
  const {words:w,copy,signal,anchor}=ctx
  const [,input]=route.split('/')
  const current=input&&pairProfile(input,ctx.locale)
  const defaults=current?.rooms.map(x=>x.id) || ctx.cache.get('pair-choices') || ['s12','s19']
  const view=current? `<section class="dual-curatorial">
     <header><p class="eyebrow">${current.rooms.map(room=>room.code).join(' × ')}</p><h2 lang="${ctx.language}">${escape(current.title)}</h2><p>${escape(current.essay)}</p></header>
     <div class="current-pair">${pairMount(current,ctx)}</div>
     <div class="dual-tool"><label>${w.joint}<input type="range" name="light" min="0" max="100" value="50"></label>
       ${button('swap',w.swap,'text-link','aria-pressed="false"')}${button('focus',copy.artView)}
     </div>
     <div class="museum-actions">${button('save',w.save,'button button-entry')}${button('share',w.share)}
       ${anchor('studio/'+current.id,w.studio,'text-link')}</div>
     ${shareField(w)}
     <div class="museum-actions">${current.rooms.map(room=>anchor(room.id,room.code+' · '+w.enterRoom,'text-link')).join('')}</div>
     <div class="museum-actions">${current.rooms.map(room=>
       portraitLink(ctx,room.id,false,'text-link',room.code+' · '+portraitWords(ctx.language).official)).join('')}</div>
     ${attribution(current.rooms.map(room=>room.id),copy)}
     <details class="museum-credits dual-references" hidden><summary>${w.sharedWork}</summary><ul></ul></details>
   </section><dialog class="dual-focus" aria-labelledby="dual-dialog-title"><div><h2 id="dual-dialog-title">${escape(current.title)}</h2><form method="dialog"><button class="text-link">${copy.close}</button></form></div></dialog>` : ''
  wall(host,ctx,'dual',`<form class="dual-chooser">
    <label>${w.pairFirst}<select name="first">${workSelect(roomIds,ctx.language,defaults[0])}</select></label>
    <label>${w.pairSecond}<select name="second">${workSelect(roomIds,ctx.language,defaults[1])}</select></label>
    <button class="button button-entry">${w.pairOpen}</button></form>
    ${!input?`<div class="pair-examples">${['s12-s19','s20-s21','s12-s20','s19-s21'].map(id=>anchor('dual/'+id,pairProfile(id,ctx.locale).title,'text-link')).join('')}</div>`:''}
    ${view}`,{intro:input&&!current?w.pairInvalid:w.pairIntro})
  const form=host.querySelector('form')
  form.addEventListener('change',()=>ctx.cache.set('pair-choices',[form.elements.first.value,form.elements.second.value]),{signal})
  form.addEventListener('submit',event=>{
    event.preventDefault()
    const id=idOfPair(form.elements.first.value,form.elements.second.value)
    if (!id) return ctx.status(w.pairInvalid)
    ctx.go('dual/'+id)
  },{signal})
  if (!current) return
  pairReferences(host,current,ctx)
  const dock=host.querySelector('.current-pair'),art=dock.firstElementChild
  const dial=host.querySelector('input[type=range]'),modal=host.querySelector('dialog')
  const state=ctx.cache.get('pair:'+current.id) || {value:.5,flip:false}
  ctx.cache.set('pair:'+current.id,state)
  dial.value=state.value*100
  function setSides() {
    art.toggleAttribute('data-flipped',state.flip)
    host.querySelector('[data-local=swap]').setAttribute('aria-pressed',String(state.flip))
  }
  setSides()
  const redraw=observePair(art,current,ctx,()=>state)
  dial.addEventListener('input',()=>{state.value=Number(dial.value)/100;redraw()},{signal})
  modal.addEventListener('close',()=>{dock.append(art);host.querySelector('[data-local=focus]').focus()},{signal})
  signal.addEventListener('abort',()=>{if(modal.open)modal.close()},{once:true})
  host.addEventListener('click',event=>{
    const action=event.target.closest('[data-local]')?.dataset.local
    if (action==='focus') {modal.append(art);modal.showModal()}
    if (action==='swap') {state.flip=!state.flip;setSides();redraw()}
    if (action==='save') notifySave(ctx,ctx.store.keep({type:'dual',ref:current.id}))
    if (action==='share') return shareRoute('dual/'+current.id,host,ctx)
  },{signal})
}
