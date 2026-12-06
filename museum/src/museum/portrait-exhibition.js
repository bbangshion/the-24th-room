import { byId, rooms, officialProfile } from '../registry.js'
import { portraitFor, portraitPicture, portraitWords, portraitLink, creditsFor } from '../portrait-view.js'
import { readData, dateMarkup } from '../exhibition/shared.js'
import { wall, escape, external, button } from './shared.js'

function selector(ctx,words,id) {
  return `<label class="portrait-select">${escape(words.member)}<select data-portrait-picker>
    ${rooms.map(room=>`<option value="${room.id}"${id===room.id?' selected':''}>${escape(room.code+' · '+room.name[ctx.language])}</option>`).join('')}
    </select></label>`
}

function editionNav(ctx,id,archive) {
  return `<nav class="museum-actions portrait-edition-nav">${portraitLink(ctx,id,!archive)}
    ${ctx.anchor(id,escape(ctx.words.enterRoom),'text-link')}</nav>`
}

function card(ctx,id,archive,priority) {
  const record=portraitFor(id,archive)
  const room=byId[id]
  if(!record || !room)return ''
  return `<figure class="portrait-edition-print">
    ${portraitPicture(id,ctx,'(max-width:700px) 63vw, 282px',priority,archive)}
    <figcaption><strong>${escape(room.code+' · '+room.name[ctx.language])}</strong>
      <span>${escape(record.event)}</span><span>${creditsFor(record)}</span></figcaption>
  </figure>`
}

function archiveView(host,ctx,words,id) {
  const names=rooms.map(room=>`<li>${ctx.anchor('portraits/assemble24/'+room.id,escape(room.code+' · '+room.name[ctx.language]),'text-link',id===room.id?'aria-current="page"':'')}</li>`).join('')
  wall(host,ctx,'portraits',`<div class="portrait-edition">
    ${editionNav(ctx,id,true)}${selector(ctx,words,id)}
    <div class="portrait-archive-wall"><div>${card(ctx,id,true,true)}</div>
      <aside><h2>ASSEMBLE24</h2><ul class="portrait-room-index">${names}</ul></aside></div></div>`,
    {intro:words.archiveGuide})
}

function officialPost(host,ctx,words,official,id) {
  const post=official.posts[id] ?? {}
  const candidate=typeof post.id==='string'&&/^\d{19}$/.test(post.id)&&post.url==='https://x.com/triplescosmos/status/'+post.id
  const date=post.publishedKst?dateMarkup(post.publishedKst,ctx.language):
    dateMarkup(official.from,ctx.language)+' – '+dateMarkup(official.through,ctx.language)
  wall(host,ctx,'portraits',`<div class="portrait-edition">
    ${editionNav(ctx,id,false)}${selector(ctx,words,id)}
    <div class="portrait-compare">
      <section class="portrait-official-plate" aria-label="${escape(words.official)}">
        <p>${escape(post.publishedKst?words.posted:words.postedRange)} · ${date}</p>
        <div class="museum-actions">${candidate?`<a class="button button-entry" href="${escape(post.url)}" target="_blank" rel="noopener noreferrer">${escape(words.sourcePost)}</a>
          ${button('official-post',words.openPost,'text-link','aria-expanded="false" aria-controls="portrait-post"')}`:external(official.series,words.allPosts)}</div>
        <div id="portrait-post" hidden></div>
        ${candidate?'':`<p>${escape(words.unavailable)}</p>`}
        <p>${external(officialProfile,ctx.copy.official)}</p>
      </section>
      <section><h2>${escape(words.print)}</h2>${card(ctx,id,false,true)}</section>
    </div></div>`,{intro:words.officialGuide})
  const trigger=host.querySelector('[data-local=official-post]')
  if (!trigger) return
  const holder=host.querySelector('#portrait-post')
  let frame,timer
  const showSource=()=>{
    clearTimeout(timer)
    frame?.remove()
    frame=null
    holder.querySelector('[role=status]').textContent=words.failed
  }
  const reset=()=>{
    clearTimeout(timer)
    frame=null
    holder.replaceChildren()
    holder.hidden=true
    trigger.textContent=words.openPost
    trigger.setAttribute('aria-expanded','false')
  }
  ctx.signal.addEventListener('abort',reset,{once:true})
  window.addEventListener('message',event=>{
    if(!frame || event.source!==frame.contentWindow || event.origin!=='null')return
    const {type,height,status}=event.data||{}
    if(type!=='portrait-post')return
    if(Number.isFinite(height))frame.height=String(Math.max(220,Math.min(Math.ceil(height),850)))
    if(status==='error') showSource()
    if(status==='ready') {
      clearTimeout(timer)
      frame.removeAttribute('aria-hidden')
      frame.removeAttribute('tabindex')
      holder.querySelector('[role=status]').textContent=''
    }
  },{signal:ctx.signal})
  trigger.addEventListener('click',()=>{
    if(!holder.hidden){reset();return}
    const status=document.createElement('p')
    status.setAttribute('role','status')
    status.textContent=words.loading
    frame=document.createElement('iframe')
    frame.title=byId[id].name[ctx.language]+' · '+words.official
    frame.setAttribute('aria-hidden','true')
    frame.tabIndex=-1
    frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox')
    frame.referrerPolicy='no-referrer'
    frame.height='270'
    const url=new URL(ctx.getFile('media/portrait-post.html'))
    url.searchParams.set('id',post.id)
    url.searchParams.set('lang',ctx.language)
    frame.src=url.href
    holder.replaceChildren(frame,status)
    holder.hidden=false
    trigger.textContent=words.closePost
    trigger.setAttribute('aria-expanded','true')
    timer=setTimeout(showSource,10000)
  },{signal:ctx.signal})
}

export async function mount(host,route,ctx) {
  const parts=route.split('/')
  const archive=parts[1]==='assemble24'
  const selected=parts[archive?2:1]
  const id=Object.hasOwn(byId,selected)?selected:ctx.visit.last || 's01'
  const words=portraitWords(ctx.language)
  const scoped={...ctx,words:{...ctx.words,portraits:archive?words.archive:words.official}}
  if (archive) archiveView(host,scoped,words,id)
  else {
    const official=await readData(new URL('../exhibition/official-portraits.json',import.meta.url))
    if (ctx.signal.aborted) return
    officialPost(host,scoped,words,official,id)
  }
  host.querySelector('[data-portrait-picker]').addEventListener('change',event=>{
    ctx.go('portraits'+(archive?'/assemble24':'')+'/'+event.target.value)
  },{signal:ctx.signal})
}
