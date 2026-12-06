import { byId } from '../registry.js'
import { wall, button, escape, options, workSelect, notifySave, shareField, shareRoute, download } from './shared.js'
import { cleanPoster, defaultPoster, decodeShare, encodeShare, formats, roomIds, templates, posterTypes, papers, idOfPair, visitedMask, localIso } from './model.js'
import { preparePoster, drawPoster } from './poster-art.js'

function subject(path,ctx) {
  if (!path.length) return null
  if (path[0]==='view') return decodeShare(path[1],cleanPoster)
  const work=path[0]
  if (byId[work]) return {...defaultPoster,work}
  if (work.includes('-')) {
    const pair=idOfPair(...work.split('-'))
    return pair?{...defaultPoster,work:pair,type:'dual'}:null
  }
  if (work==='andless') return {...defaultPoster,type:'season',work:null}
  if (work==='constellation') return {...defaultPoster,type:'constellation',work:null,stars:visitedMask(ctx.visited),paper:'graphite',template:'grid',format:'landscape'}
  if (work==='finale'&&ctx.visit.complete) return {...defaultPoster,type:'completion',work:null,format:'landscape'}
  return null
}

export function mount(host,route,ctx) {
  const {words:w,signal,anchor}=ctx
  const path=route.split('/').slice(1),key='studio:'+route
  const imported=subject(path,ctx)
  const initial=ctx.cache.get(key)||imported||{...defaultPoster,work:ctx.visit.last||'s01',date:localIso()}
  const typeNames={...w,personal:w.personal,dual:w.dual}
  const showChoices=ctx.store.read().shows.map(record=>({id:record.id,show:record.show}))
  if (initial.personal && !showChoices.some(x=>JSON.stringify(x.show)===JSON.stringify(initial.personal))) {
    showChoices.unshift({id:'share',show:initial.personal})
  }
  const personalId=showChoices.find(x=>JSON.stringify(x.show)===JSON.stringify(initial.personal))?.id ?? showChoices[0]?.id
  const [first,second='s19']=(initial.work || 's12').split('-')
  const formatLabels=Object.fromEntries(Object.entries(formats).map(([k,wh])=>[k,wh.join(' × ')]))
  const kinds=posterTypes.filter(kind=>(kind!=='personal'||showChoices.length) && (kind!=='completion'||ctx.visit.complete||initial.type==='completion'))
  const inputs=`<form class="studio-typeset">
    <div class="studio-primary">
      <label>${w.posterType}<select name="type">${options(kinds,initial.type,typeNames)}</select></label>
      <div class="studio-subject" data-subject="rooms">
        <label>${w.pairFirst}<select name="first">${workSelect(roomIds,ctx.language,first)}</select></label>
        <label data-subject="second">${w.pairSecond}<select name="second">${workSelect(roomIds,ctx.language,second)}</select></label>
      </div>
      <label data-subject="personal">${w.personal}<select name="show">${showChoices.map(({id,show})=>`<option value="${id}" ${id===personalId?'selected':''}>${escape(show.title||w.untitled)}</option>`).join('')}</select></label>
      <label>${w.template}<select name="template">${options(templates,initial.template,w)}</select></label>
      <label>${w.format}<select name="format">${options(Object.keys(formats),initial.format,formatLabels)}</select></label>
    </div>
    <details class="studio-details"><summary>${w.seed}</summary><div class="studio-fields">
      <label>${w.title}<input name="title" value="${escape(initial.title)}" maxlength="60"></label>
      <label>${w.subtitle}<input name="subtitle" value="${escape(initial.subtitle)}" maxlength="85"></label>
      <label>${w.number}<input name="number" value="${escape(initial.number)}" maxlength="22"></label>
      <label>${w.date}<input name="date" type="date" value="${escape(initial.date)}"></label>
      <label>${w.credit}<input name="credit" value="${escape(initial.credit)}" maxlength="30"></label>
      <label>${w.paper}<select name="paper">${options(papers,initial.paper,w)}</select></label>
      <label>${w.placement}<select name="placement">${options(['left','right'],initial.placement,{left:w.placeLeft,right:w.placeRight})}</select></label>
      <label>${w.alignment}<select name="align">${options(['left','center'],initial.align,{left:w.placeLeft,center:w.alignCenter})}</select></label>
      <label>${w.margin}<select name="margin">${options(['standard','wide','tight'],initial.margin,{standard:w.regular,wide:w.wide,tight:w.tight})}</select></label>
      <label class="museum-check"><input name="serif" type="checkbox" ${initial.serif?'checked':''}>${w.serif}</label>
      <label class="museum-check"><input name="frame" type="checkbox" ${initial.frame?'checked':''}>${w.frame}</label>
      <label class="museum-check"><input name="image" type="checkbox" ${initial.image?'checked':''}>${w.image}</label>
      <p class="fine">${w.rights}</p></div></details>
    <div class="museum-actions">${button('render',w.buildPoster,'button button-entry')}
       ${button('png',w.savePng)}${button('share-png',w.sharePng)}</div>
    <div class="museum-actions">${button('keep',w.save)}${button('share',w.share)}${anchor('personal',w.personal,'text-link')}</div>
    ${shareField(w)}
  </form>`
  wall(host,ctx,'studio',`<div class="studio-workbench">${inputs}
    <figure class="poster-proof"><canvas width="432" height="540" role="img" aria-label="${w.posterPreview}"></canvas>
      <figcaption>${w.posterPreview} <output class="studio-result" aria-live="polite"></output></figcaption></figure></div>`,{intro:path.length && !imported?w.invalid:''})
  const form=host.querySelector('form'),e=form.elements, proof=host.querySelector('canvas'),output=host.querySelector('output')
  let job=0,running=false, previewData=null, previewKey=''
  function updateSubjects() {
    const type=e.type.value
    host.querySelector('[data-subject=rooms]').hidden=type!=='single'&&type!=='dual'
    host.querySelector('[data-subject=second]').hidden=type!=='dual'
    host.querySelector('[data-subject=personal]').hidden=type!=='personal'
    e.image.disabled=!['single','dual','personal'].includes(type)
  }
  function readSettings() {
    const type=e.type.value
    const work=type==='dual'?idOfPair(e.first.value,e.second.value):type==='single'?e.first.value:null
    const personal=type==='personal'?showChoices.find(item=>item.id===e.show.value)?.show:null
    const text=Object.fromEntries(['title','subtitle','number','date','credit','paper','placement','align','margin','format','template'].map(key=>[key,e[key].value]))
    return cleanPoster({v:1,type,work,personal,...text,
      image:e.image.checked&&!e.image.disabled,serif:e.serif.checked,frame:e.frame.checked,
      stars:initial.type==='constellation'?initial.stars:visitedMask(ctx.visited)})
  }
  async function dataFor(settings) {
    const identifier=JSON.stringify([settings.type,settings.work,settings.personal?.stops,settings.image,settings.stars])
    if (previewData&&identifier===previewKey) return previewData
    return preparePoster(settings,ctx)
  }
  function renderSmall(settings,data) {
    const [w,h]=formats[settings.format], ratio=Math.min(1,720/Math.max(w,h))
    proof.width=Math.round(w*ratio);proof.height=Math.round(h*ratio)
    drawPoster(proof,settings,data,ctx)
    proof.dataset.rendered='true'
    output.textContent=w+' × '+h
  }
  async function render() {
    const settings=readSettings()
    if (!settings) return ctx.status(e.type.value==='dual'?w.pairInvalid:w.invalid)
    const seq=++job
    output.textContent=w.working
    try {
      const data=await dataFor(settings)
      if (signal.aborted||seq!==job) return
      previewData=data
      previewKey=JSON.stringify([settings.type,settings.work,settings.personal?.stops,settings.image,settings.stars])
      renderSmall(settings,data)
    } catch { if (!signal.aborted&&seq===job) output.textContent=w.pngFail }
  }
  async function produce(share) {
    if (running) return
    const settings=readSettings()
    if (!settings) return ctx.status(w.pairInvalid)
    running=true
    const seq=++job
    output.textContent=w.working
    try {
      const data=await dataFor(settings)
      if (signal.aborted) return
      const canvas=document.createElement('canvas')
      ;[canvas.width,canvas.height]=formats[settings.format]
      let blob
      try {
        drawPoster(canvas,settings,data,ctx)
        blob=await new Promise((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(Error('PNG unavailable')),'image/png'))
      } finally { canvas.width=1;canvas.height=1 }
      if (signal.aborted) return
      if (seq===job) renderSmall(settings,data)
      const name='the-24th-room-'+settings.type+'-'+settings.format+'.png'
      if (share&&navigator.share) {
        const file=new File([blob],name,{type:'image/png'})
        try {
          if (navigator.canShare?.({files:[file]})) {await navigator.share({files:[file],title:'THE 24TH ROOM'});return}
        } catch (error) { if (error.name==='AbortError') return }
      }
      download(blob,name);ctx.status(w.pngReady)
    } catch { if (!signal.aborted) {output.textContent=w.pngFail;ctx.status(w.pngFail)} }
    finally {running=false}
  }
  updateSubjects()
  form.addEventListener('submit',evt=>evt.preventDefault(),{signal})
  form.addEventListener('input',()=>{
    updateSubjects()
    const settings=readSettings()
    if (settings) ctx.cache.set(key,settings)
  },{signal})
  host.addEventListener('click',event=>{
    const action=event.target.closest('[data-local]')?.dataset.local
    if (action==='render') return render()
    if (action==='png'||action==='share-png') return produce(action==='share-png')
    if (action==='keep'||action==='share') {
      const settings=readSettings()
      if (!settings) return ctx.status(w.invalid)
      const token=encodeShare(settings)
      if (!token) return ctx.status(w.invalid)
      if (action==='keep') return notifySave(ctx,ctx.store.keep({type:'poster',ref:settings}))
      return shareRoute('studio/view/'+token,host,ctx)
    }
  },{signal})
  render()
}
