import { objektCopy } from '../objekt/copy.js'
import { byId } from '../registry.js'
import { artistTitle, cleanText, encodeShare } from './model.js'
import { wall, button, escape, notifySave, readFileInput, jsonDownload, sharePersonal } from './shared.js'

export function storedWork(item,ctx) {
  const {words:w}=ctx
  if (item.type==='personal') return {title:item.ref.title||w.untitled,route:sharePersonal(item.ref)}
  if (item.type==='poster') return {title:item.ref.title||artistTitle(item.ref.work)||w.studio,route:'studio/view/'+encodeShare(item.ref)}
  if (item.type==='dual') return {title:artistTitle(item.ref),route:'dual/'+item.ref}
  if (item.type==='season') return {title:item.ref==='andless'?'ANDLESS':item.ref,route:'exhibition/'+item.ref}
  if (item.type==='note') return {title:w.notes}
  if (item.ref==='room00') return {title:'ROOM 00',route:'room00'}
  return {title:artistTitle(item.ref),route:item.ref}
}

export function mount(host,route,ctx) {
  const {words:w,anchor,signal}=ctx
  const data=ctx.store.read()
  wall(host,ctx,'collector',`<div class="collector-intro">
    <label>${w.collectionTitle}<input name="cabinet-title" maxlength="60" value="${escape(data.title)}"></label>
    <div class="museum-actions">${button('export',w.exportFile)}${button('import',w.importFile)}
      <input class="collection-file" type="file" accept=".json,application/json" hidden aria-label="${w.importFile}"></div>
    <p class="fine">${w.backupText}</p>
  </div>
  ${anchor('objekt/gallery',objektCopy(ctx.locale).gallery,'text-link')}<div class="collector-content"></div>
  <form class="collector-note">
    <label>${w.notes}<textarea name="note" maxlength="200" rows="3" required></textarea></label>
    <button class="button button-entry">${w.save}</button>
  </form>`)
  const list=host.querySelector('.collector-content'),title=host.querySelector('[name=cabinet-title]')
  function refresh(focusId,action) {
    const {works}=ctx.store.read()
    list.innerHTML=works.length?`<ol class="collector-index">${works.map((item,i)=>{
      const work=storedWork(item,ctx)
      const related=byId[item.ref]
      const caption=work.route ? anchor(work.route,escape(work.title),'text-link') : escape(work.title)
      return `<li data-item-id="${item.id}" style="--room-accent:${related?.accent||'#bcab91'}">
        <div><p class="eyebrow">${w[item.type]||w.artwork}</p><h2>${caption}</h2>
          <label class="${item.note?'note-enter':'saved-empty'}"><span class="sr-only">${w.notes}</span>
            <input name="saved-note" maxlength="200" value="${escape(item.note)}" placeholder="${w.notes}" data-id="${item.id}"></label>
        </div>
        <div class="museum-actions">
          ${button('earlier',w.up,'text-link',`data-id="${item.id}" ${i===0?'disabled':''}`)}
          ${button('later',w.down,'text-link',`data-id="${item.id}" ${i===works.length-1?'disabled':''}`)}
          ${button('remove',w.remove,'text-link',`data-id="${item.id}"`)}
        </div>
      </li>`
    }).join('')}</ol>`:`<p>${w.empty}</p>`
    if (focusId) (list.querySelector(`[data-id="${focusId}"][data-local="${action}"]:not(:disabled)`)||title)?.focus({preventScroll:true})
  }
  refresh()
  title.addEventListener('change',()=>{
    ctx.store.update(data=>({...data,title:cleanText(title.value,60)}))
    ctx.status(ctx.store.persistent?w.saved:w.memory)
  },{signal})
  list.addEventListener('change',event=>{
    const field=event.target.closest('[name=saved-note]')
    if (!field) return
    ctx.store.update(state=>({...state,works:state.works.map(item=>item.id===field.dataset.id?{...item,note:cleanText(field.value,200)}:item)}))
  },{signal})
  const file=host.querySelector('.collection-file')
  file.addEventListener('change',async()=>{
    try {
      const payload=await readFileInput(file)
      if (signal.aborted) return
      if (!ctx.store.merge(payload)) throw Error('Invalid')
      title.value=ctx.store.read().title
      refresh();ctx.status(w.restored)
    } catch {if (!signal.aborted) ctx.status(w.invalid)}
  },{signal})
  host.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault()
    const field=event.currentTarget.elements.note
    const status=ctx.store.keep({type:'note',ref:'note',note:field.value})
    notifySave(ctx,status)
    if (status==='saved') {field.value='';refresh()}
  },{signal})
  host.addEventListener('click',event=>{
    const control=event.target.closest('[data-local]')
    const action=control?.dataset.local
    if (action==='export') return jsonDownload(ctx.store.read(),'the-24th-room-collection')
    if (action==='import') return file.click()
    if (!['earlier','later','remove'].includes(action)) return
    const id=control.dataset.id
    ctx.store.update(state=>{
      const works=[...state.works]
      const index=works.findIndex(item=>item.id===id)
      if (index<0) return state
      if (action==='remove') works.splice(index,1)
      else {
        const next=action==='earlier'?index-1:index+1
        if (next>=0 && next<works.length) [works[index],works[next]]=[works[next],works[index]]
      }
      return {...state,works}
    })
    refresh(id,action)
  },{signal})
}
