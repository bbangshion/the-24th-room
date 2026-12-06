import { portraitLink, portraitWords } from '../portrait-view.js'
import { byId } from '../registry.js'
import { currentCollection } from '../tour-routes.js'
import { loadRoom } from '../stage.js'
import { W,H } from '../rooms/draw.js'
import { cleanPersonal, decodeShare, encodeShare, cleanText, papers, roomIds, artistTitle, pairProfile } from './model.js'
import { wall, picture, escape, button, options, workSelect, sharePersonal, shareField, shareRoute, notifySave, readFileInput, jsonDownload, external, attribution } from './shared.js'

const fresh=()=>({v:1,title:'',intro:'',paper:'linen',music:null,stops:['s12','s19','s20','s21']})
const roomChoices=ctx=>[...roomIds,...new Set(ctx.store.read().works.filter(x=>x.type==='dual').map(x=>x.ref))]
const routeForRecord=id=>'personal/saved/'+id

function editor(host,route,ctx) {
  const {words:w,copy,anchor,signal}=ctx
  const id=route.split('/')[2] || null
  const record=id?ctx.store.read().shows.find(item=>item.id===id):null
  const draftKey='personal-editor:'+(id || 'new')
  let draft=ctx.cache.get(draftKey) || (record?{...record.show,stops:[...record.show.stops]}:fresh())
  ctx.cache.set(draftKey,draft)
  function showLibrary() {
    return ctx.store.read().shows.map(({id,show})=>`<li>${anchor(routeForRecord(id),escape(show.title||w.untitled),'text-link')} <small>${show.stops.length} / 12</small></li>`).join('')
  }
  function archiveShareLink() {
    if (!id || !record || !/\/museum\/(?:index\.html)?$/.test(location.pathname)) return ''
    const parent=new URL('../',location.href)
    parent.hash='#/my/share?'+new URLSearchParams({exhibition:id})
    const label=['아카이브 컬렉션과 공유','Share with archive collection','アーカイブのコレクションと共有'][ctx.locale]
    return `<a class="text-link" href="${escape(parent.href)}">${escape(label)}</a>`
  }
  const editorial=`<form class="personal-editor"><div class="personal-fields">
    <label>${w.title}<input name="title" maxlength="60" value="${escape(draft.title)}" placeholder="${w.untitled}"></label>
    <label>${w.intro}<textarea name="intro" maxlength="220" rows="4">${escape(draft.intro)}</textarea></label>
    <label>${w.paper}<select name="paper">${options(papers,draft.paper,w)}</select></label>
    <label>${w.music}<select name="music"></select></label>
  </div>
  <section class="personal-arrange">
    <h2>${w.arrangement}</h2>
    <ol class="personal-order"></ol>
    <div class="museum-field-row"><label>${w.chooseWork}<select name="choose">${workSelect(roomChoices(ctx),ctx.language,'s21')}</select></label>${button('add',w.add)}</div>
    <p class="fine">${w.limits}</p>
  </section>
  <div class="museum-actions personal-tools">
    ${button('preview',w.preview,'button button-entry')}${button('save',w.saveShow)}${button('share',w.share)}
    ${button('export',w.exportFile)}${button('import',w.importFile)}
    ${id&&record?button('duplicate',w.duplicate)+button('delete',w.delShow):''}
    ${archiveShareLink()}
    <input type="file" name="file" accept=".json,application/json" hidden aria-label="${w.importFile}">
  </div>${shareField(w)}</form>
  <section class="personal-library"><h2>${w.savedShows}</h2><ul>${showLibrary()}</ul>
    ${id?anchor('personal',w.reset,'text-link'):''}<p class="fine">${w.backupText}</p></section>`
  wall(host,ctx,'personal',editorial,{intro:id&&!record?w.invalid:w.privateExhibit})
  const form=host.querySelector('form'), list=host.querySelector('.personal-order')
  function updateOrder(focusAction,index) {
    const available=[...new Set(draft.stops.flatMap(value=>value.split('-')))]
    if (!available.includes(draft.music)) draft.music=null
    form.elements.music.innerHTML=`<option value="">${w.noMusic}</option>`+workSelect(available,ctx.language,draft.music)
    list.innerHTML=draft.stops.map((stop,i)=>`<li>
      <span>${escape(artistTitle(stop))}</span><div class="museum-actions">
        ${button('up',w.up,'text-link',`data-index="${i}" ${i===0?'disabled':''}`)}
        ${button('down',w.down,'text-link',`data-index="${i}" ${i===draft.stops.length-1?'disabled':''}`)}
        ${button('remove',w.remove,'text-link',`data-index="${i}"`)}
      </div></li>`).join('')
    if (focusAction) (list.querySelector(`[data-index="${index}"][data-local="${focusAction}"]:not(:disabled)`)||form.querySelector('[data-local=add]'))?.focus({preventScroll:true})
  }
  updateOrder()
  form.addEventListener('submit',event=>event.preventDefault(),{signal})
  form.addEventListener('input',()=>{
    draft.title=form.elements.title.value
    draft.intro=form.elements.intro.value
    draft.paper=form.elements.paper.value
    draft.music=form.elements.music.value || null
  },{signal})
  form.elements.file.addEventListener('change',async()=>{
    try {
      const imported=cleanPersonal(await readFileInput(form.elements.file),true)
      if (!imported) throw Error('Invalid')
      if (signal.aborted) return
      draft={...imported}
      ctx.cache.set(draftKey,draft)
      form.elements.title.value=draft.title;form.elements.intro.value=draft.intro;form.elements.paper.value=draft.paper
      updateOrder()
      ctx.status(w.restored)
    } catch { if (!signal.aborted) ctx.status(w.invalid) }
  },{signal})
  host.addEventListener('click',event=>{
    const control=event.target.closest('[data-local]')
    const action=control?.dataset.local
    if (!action) return
    if (['up','down','remove'].includes(action)) {
      const i=Number(control.dataset.index), next=i+(action==='up'?-1:1)
      if (action==='remove') draft.stops.splice(i,1)
      else if (next>=0 && next<draft.stops.length) [draft.stops[i],draft.stops[next]]=[draft.stops[next],draft.stops[i]]
      updateOrder(action,action==='remove'?Math.min(i,draft.stops.length-1):next)
      return
    }
    if (action==='add') {
      const selected=form.elements.choose.value
      if (draft.stops.includes(selected)) return
      if (draft.stops.length>=12) return ctx.status(w.limits)
      draft.stops.push(selected);updateOrder();return
    }
    if (action==='import') return form.elements.file.click()
    if (action==='delete') {
      if (id&&record&&window.confirm(w.confirmDel)) {
        ctx.store.update(data=>({...data,shows:data.shows.filter(item=>item.id!==id)}))
        ctx.cache.delete(draftKey)
        ctx.go('personal')
      }
      return
    }
    const show=cleanPersonal({...draft,title:cleanText(draft.title,60),intro:cleanText(draft.intro,220)})
    if (!show) return ctx.status(w.artEmpty)
    if (action==='save' || action==='duplicate') {
      const saved=ctx.store.saveShow(show,action==='save'?id:null)
      if (!saved) return ctx.status(w.full)
      ctx.status(ctx.store.persistent?w.saved:w.memory)
      if (saved===id) host.querySelector('.personal-library ul').innerHTML=showLibrary()
      else ctx.go(routeForRecord(saved))
    }
    if (action==='preview') {
      const route=sharePersonal(show)
      if (route) ctx.go(route)
      else ctx.status(w.invalid)
    }
    if (action==='share') return shareRoute(sharePersonal(show),host,ctx)
    if (action==='export') jsonDownload(show,'the-24th-room-exhibition')
  },{signal})
}

async function getMusic(show,ctx,container) {
  if (!show.music || !container) return
  const base=new URL('../exhibition/',import.meta.url)
  try {
    const response=await fetch(new URL('collections/'+currentCollection+'/rooms/'+show.music+'.json',base),{signal:ctx.signal})
    if (!response.ok) return
    const {view}=await response.json()
    const track=view?.songs[0]
    if (track && !ctx.signal.aborted) container.innerHTML=external(track.service,ctx.words.musicLink+' · '+track.names[ctx.locale])
  } catch { /* The selected room remains available. */ }
}

function cover(show,base,ctx) {
  const {anchor,words:w}=ctx
  const bands=show.stops.flatMap(work=>work.split('-')).map(id=>`<i style="--cover-ink:${byId[id].accent}"></i>`).join('')
  return `<div class="personal-jacket" data-paper="${show.paper}">
    <div class="personal-bands" aria-hidden="true">${bands}</div>
    <p class="eyebrow">${w.personal}</p><h2>${escape(show.title||w.untitled)}</h2>
    ${show.intro?`<p>${escape(show.intro)}</p>`:''}
    <ol>${show.stops.map((work,i)=>`<li>${anchor(base+'/'+(i+1),escape(artistTitle(work)),'text-link')}</li>`).join('')}</ol>
    ${anchor(base+'/1',w.visitShow,'button button-entry')}
    <p class="print-credit" lang="en">THE 24TH ROOM / CREATED BY @bbangshion</p>
  </div>`
}

async function installWork(installation,work,ctx) {
  const composition=work.includes('-')?pairProfile(work,ctx.locale):null
  if (composition) {
    const {pairMount,observePair}=await import('./dual.js')
    if (ctx.signal.aborted) return
    installation.innerHTML=pairMount(composition,ctx)
    observePair(installation.firstElementChild,composition,ctx,()=>({value:.5,flip:false}))
    return
  }
  const room=byId[work]
  if (!room) return
  installation.innerHTML=`<div class="personal-installation" style="--room-accent:${room.accent}">
    <canvas width="768" height="452" aria-hidden="true"></canvas>${picture(work,ctx,'(max-width:700px) 50vw, 320px',true)}</div>`
  const {paint}=await loadRoom(work)
  if (ctx.signal.aborted) return
  const canvas=installation.querySelector('canvas'),c=canvas.getContext('2d',{alpha:false})
  if (!c) return
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
  paint(c,{value:room.rest,x:.5,y:.5,scroll:0,mobile:false})
}

function viewing(host,route,ctx) {
  const parts=route.split('/'),token=parts[2]
  const show=decodeShare(token,cleanPersonal)
  const {words:w,anchor,signal}=ctx
  if (!show || (parts[3] && Number(parts[3])>show.stops.length)) {
    return wall(host,ctx,'personal',anchor('personal',w.reset,'button button-entry'),{intro:w.invalid})
  }
  const base='personal/view/'+token
  const frame=parts[3] ? Number(parts[3])-1 : null
  const work=frame!==null ? show.stops[frame] : null
  const sheet=work?`<section class="personal-stop" data-paper="${show.paper}"><p class="eyebrow">${frame+1} / ${show.stops.length}</p>
    <h2 lang="en">${escape(artistTitle(work))}</h2><div class="personal-work"></div>
    <div class="museum-actions">${anchor(work.includes('-')?'dual/'+work:work,w.enterRoom,'text-link')}
    ${anchor(frame>0?base+'/'+frame:base,w.previous,'text-link')}
    ${anchor(frame+1<show.stops.length?base+'/'+(frame+2):base,frame+1<show.stops.length?w.next:w.preview,'text-link')}</div>
    <div class="museum-actions">${work.split('-').map(id=>
      portraitLink(ctx,id,false,'text-link',byId[id].code+' · '+portraitWords(ctx.language).official)).join('')}</div>
    ${attribution(work.split('-'),ctx.copy)}</section>`:cover(show,base,ctx)
  const studioToken=encodeShare({v:1,type:'personal',personal:show,template:'gallery',format:'print',paper:show.paper,frame:true})
  wall(host,ctx,'personal',sheet+`<div class="museum-actions personal-links">
    ${button('keep',w.save,'button button-entry')}${button('share',w.share)}${button('edit',w.duplicate)}${button('export-view',w.exportFile)}
    ${studioToken?anchor('studio/view/'+studioToken,w.studio,'text-link'):''}<span class="personal-music"></span>
  </div>${shareField(w)}`,{kicker:show.title||w.untitled})
  if (work) installWork(host.querySelector('.personal-work'),work,ctx).catch(()=>{})
  getMusic(show,ctx,host.querySelector('.personal-music'))
  host.addEventListener('click',event=>{
    const action=event.target.closest('[data-local]')?.dataset.local
    if (action==='share') return shareRoute(base,host,ctx)
    if (action==='keep') notifySave(ctx,ctx.store.keep({type:'personal',ref:show}))
    if (action==='export-view') jsonDownload(show,'the-24th-room-exhibition')
    if (action==='edit') {
      const id=ctx.store.saveShow(show)
      if (id) ctx.go(routeForRecord(id))
      else ctx.status(w.full)
    }
  },{signal})
}

export function mount(host,route,ctx) {
  if (route.startsWith('personal/view/')) viewing(host,route,ctx)
  else editor(host,route,ctx)
}
