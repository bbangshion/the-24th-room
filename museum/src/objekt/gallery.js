import { layouts, lights, lokal, rooms as spaces } from './copy.js'
import { cleanGallery, galleryFromShare, galleryShare, parseRef } from './model.js'
import { ownerIds, shard, compact, colourFor, seedWork, getPicks, ownerLabel, countLabel } from './catalog.js'
import { command, dateMarkup, el, escape, external, frameLink, link, select, shell, swatch, work, workStrip } from './shared.js'
import { download, jsonDownload, readFileInput, shareField, shareRoute } from '../museum/shared.js'

const coverPapers={white:'#e8e0d0',dark:'#211f1b',concrete:'#bbb4a4',cinematic:'#211913',architecture:'#c8b79a',
  colour:'#d5a784',editorial:'#e1d0af',quiet:'#999182'}
const labelParts = ref => {
  const [id,slug]=parseRef(ref)||[]
  return {id,slug}
}
const workLabel=(ctx,ref,records)=>{
  if (records?.get(ref)) return records.get(ref)?.[2]
  const {id,slug}=labelParts(ref)
  return ownerLabel(id,ctx)+' · '+slug
}
const modeCases={gallery:'spread',composition:'triptych',director:'mosaic'}
const titleOf=(ctx,gallery)=>gallery.title||ctx.o.untitled
const layoutMenu = (data,ctx) => Object.entries(data).map(([id,labels])=>[id,lokal(labels,ctx)])
const galleryType = 'objekt-gallery'
function toShare(data) {
  const token=galleryShare(data)
  return token?'objekt/gallery/view/'+token:''
}
function settingsMarkup(ctx,draft) {
  const {o}=ctx
  const marginWords=[['narrow',['좁게','Narrow','狭め']],['normal',['보통','Standard','標準']],['wide',['넓게','Wide','広め']]]
  return `<div class="ob-gallery-fields">
    <label>${o.name}<input name="title" maxlength="72" value="${escape(draft.title)}"></label>
    <label>${o.description}<textarea name="description" rows="3" maxlength="176">${escape(draft.description)}</textarea></label>
    </div><details class="ob-design" open>
    <summary>${o.director}</summary><div class="ob-design-fields">
    ${select('layout',o.layout,layoutMenu(layouts,ctx),draft.layout)}
    ${select('space',o.space,layoutMenu(spaces,ctx),draft.space)}
    ${select('light',o.lighting,layoutMenu(lights,ctx),draft.light)}
    ${select('font',o.font,[['serif',o.serif],['sans',o.sans]],draft.font)}
    ${select('margin',o.margins,marginWords.map(([id,words])=>[id,lokal(words,ctx)]),draft.margin)}
    ${select('motion',o.motion,[['still',o.still],['free',o.free]],draft.motion)}
    ${select('music',o.music,[['',o.none],...ownerIds.slice(0,24).map(id=>[id,ownerLabel(id,ctx)])],draft.music || '')}
    <label class="ob-checked"><input name="frame" type="checkbox" ${draft.frame?'checked':''}>${o.frameStyle}</label>
    </div></details>`
}
function ordered(ctx,draft,records) {
  const o=ctx.o
  return draft.works.length?`<ol class="ob-order">${draft.works.map((ref,i)=>`<li>
    <span>${escape(workLabel(ctx,ref,records))}</span><div>
      ${command('up','↑',`aria-label="${o.up}" data-index="${i}" ${!i?'disabled':''}`)}
      ${command('down','↓',`aria-label="${o.down}" data-index="${i}" ${i===draft.works.length-1?'disabled':''}`)}
      ${command('omit',o.remove,`data-index="${i}"`)}</div></li>`).join('')}</ol>` : `<p>${o.chooseMore}</p>`
}

function grouping(data) {
  const limits={diptych:2,triptych:3,quadriptych:4}
  const n=limits[data.layout]
  const batches=[]
  for(let i=0;i<data.works.length;i+=n||data.works.length)batches.push(data.works.slice(i,i+(n||data.works.length)))
  return batches
}
function show(ctx,gallery,items) {
  const {o}=ctx
  return `<div class="ob-composition" data-space="${gallery.space}" data-light="${gallery.light}" data-layout="${gallery.layout}"
    data-font="${gallery.font}" data-margin="${gallery.margin}" data-motion="${gallery.motion}" ${gallery.frame?'data-framed':''}>
    <header><h2>${escape(titleOf(ctx,gallery))}</h2><p>${escape(gallery.description)}</p></header>
    ${grouping(gallery).map(batch=>`<div class="ob-compose-grid">${batch.map(ref=>items.has(ref)?work(ctx,items.get(ref)):
      `<p class="ob-placeholder">${escape(workLabel(ctx,ref))}</p>`).join('')}</div>`).join('')}
    <footer>THE 24TH ROOM · CREATED BY @bbangshion</footer></div>`
}
async function recordsFor(ctx,selection) {
  const refs=[...new Set(selection.filter(parseRef))]
  const groups=Map.groupBy ? Map.groupBy(refs,ref=>ref.split('/')[0]) : refs.reduce((map,ref)=>{
    const {id}=labelParts(ref)
    if(!map.has(id))map.set(id,[])
    map.get(id).push(ref)
    return map
  },new Map())
  const result=new Map()
  const queue=[...groups]
  for(let i=0;i<queue.length&&!ctx.signal.aborted;i+=2) {
    await Promise.all(queue.slice(i,i+2).map(async ([id,refs])=>{
      const rows=await shard(ctx,id)
      for(const ref of refs){
        const row=rows.find(row=>row[1]===labelParts(ref).slug)
        if(row)result.set(ref,compact(id,row))
      }
    }))
  }
  return result
}
function signalStatus(ctx,value) {
  ctx.status(ctx.o[ctx.objekt.persistent?value:'unsaved'])
}
function downloadGallery(draft) {
  jsonDownload({type:galleryType,settings:draft},'the-24th-room-objekt')
}
function drawExport(ctx,data,items) {
  const w=1200,h=1520
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d',{alpha:false})
  if(!g){ctx.status(ctx.o.imageFailed);return}
  const bases={midnight:'#1d1d23',cool:'#b6c3c6',warm:'#bd9172',shadow:'#241d17',white:'#f3ecdf',soft:'#e4d1bc',spot:'#75624f'}
  const paper=bases[data.light] || coverPapers[data.space]
  const dark= ['midnight','shadow'].includes(data.light) || (data.light==='natural' && ['dark','cinematic'].includes(data.space))
  const margin={narrow:66,normal:104,wide:154}[data.margin]
  g.fillStyle=paper;g.fillRect(0,0,w,h)
  g.fillStyle=dark?'#f4e8d6':'#211b16'
  g.textBaseline='top'
  g.font='24px system-ui'
  g.fillText('THE 24TH ROOM',margin,margin)
  g.font='66px '+(data.font==='serif'?'Georgia, serif':'system-ui')
  g.fillText(titleOf(ctx,data),margin,margin+81,w-margin*2)
  g.font='26px system-ui'
  g.fillText(data.description,margin,margin+174,w-margin*2)
  const selected=data.works.map(ref=>items.get(ref)).filter(Boolean)
  if(!selected.length){ctx.status(ctx.o.empty);return}
  const columns=Math.min(selected.length,{diptych:2,triptych:3,quadriptych:4,mosaic:6,colour:4,worlds:6,spread:2,panorama:8}[data.layout])
  const rows=Math.ceil(selected.length/columns)
  const panel=(w-2*margin)/columns
  const height=Math.min((h-margin*2-362)/rows,panel*1.25)
  const frame=data.frame?7:0
  const colors=selected.map(colourFor)
  selected.forEach((item,i)=>{
    const x=margin+i%columns*panel,y=margin+269+Math.floor(i/columns)*height
    if(frame){g.fillStyle=dark?'#c5af8c':'#31251c';g.fillRect(x,y,panel-12,height-16)}
    g.fillStyle=colors[i];g.fillRect(x+frame,y+frame,panel-12-frame*2,height-16-frame*2)
    g.font='16px system-ui'
    g.fillStyle='#211b16';g.fillRect(x+frame+7,y+frame+7,Math.min(panel-26,g.measureText(item[2]).width+15),28)
    g.fillStyle='#fff6ea';g.fillText(item[2],x+frame+13,y+frame+12,panel-38)
  })
  g.font='20px system-ui'
  g.fillStyle=dark?'#f4e8d6':'#211b16'
  g.fillText('CREATED BY @bbangshion · '+ctx.o.graphic,margin,h-margin-24,w-margin*2)
  canvas.toBlob(blob=>{
    if(blob)download(blob,'the-24th-room-objekt.png')
    else ctx.status(ctx.o.imageFailed)
    canvas.width=canvas.height=1
  },'image/png')
}

function kept(ctx) {
  const {o,objekt}=ctx
  return `<details class="ob-kept"><summary>${o.savedOnly} · ${objekt.data.pins.length}</summary>
    <div class="ob-kept-list">${objekt.data.pins.length ? objekt.data.pins.map(ref=>`<section data-ref="${escape(ref)}">
      ${frameLink(ctx,ref,workLabel(ctx,ref))}
      <label><span class="sr-only">${ctx.words.notes}</span><input name="note" maxlength="180" placeholder="${ctx.words.notes}"
        value="${escape(objekt.data.notes.find(([x])=>x===ref)?.[1] || '')}"></label>
      ${command('unpin',o.remove)}</section>`).join('') : link(ctx,'vault',o.vault)}</div></details>`
}
function savedExhibitions(ctx) {
  return `<section class="ob-saved"><h2>${ctx.o.made}</h2>${ctx.objekt.data.galleries.length?`<ol>
    ${ctx.objekt.data.galleries.map(({id,data})=>`<li>${link(ctx,'gallery/saved/'+id,titleOf(ctx,data))}
      <span>${data.works.length} ${ctx.o.total}</span></li>`).join('')}</ol>`:`<p>${ctx.o.chooseMore}</p>`}</section>`
}

async function builder(host,ctx,mode,item) {
  const {o,signal,objekt}=ctx
  let record=item?.data || ctx.cache.get('objekt-draft')
  let draft=cleanGallery(record||{v:1,works:objekt.data.pins.slice(0,mode==='gallery'?6:3),layout:modeCases[mode]})
  let loaded=new Map()
  let wave=0
  const picks=freshPicker(ctx,draft)
  shell(host,ctx,mode,`<div class="ob-gallery-editor">
    <div class="ob-editor"><form class="ob-editor-fields">${settingsMarkup(ctx,draft)}</form>
      <section class="ob-choices"><h2>${o.some}</h2><div data-ob-picks>${picks}</div>
        <div class="ob-row">${link(ctx,'vault',o.vault)}${mode!=='gallery'?command('seed','24 Worlds'):''}</div></section>
      <section><h2>${o.plan}</h2><div data-ob-order>${ordered(ctx,draft,loaded)}</div></section>
      <div class="ob-editor-actions">${command('refresh',o.preview)}
        ${command('save',o.saveShow)}${command('export',o.export)}${command('import',o.import)}
        <input type="file" name="ob-file" aria-label="${o.import}" accept="application/json,.json" hidden>
        ${command('share',o.share)}${command('png',o.png)}</div>
      ${shareField(ctx.words)}<p class="ob-fine">${o.rightsExport}</p></div>
    <section class="ob-preview" aria-label="${o.preview}"></section></div>
    ${kept(ctx)}${savedExhibitions(ctx)}<div class="ob-row">${link(ctx,'memory',o.memory)}${ctx.anchor('collector',escape(ctx.words.collector),'ob-link')}
    ${ctx.anchor('personal',escape(ctx.words.personal),'ob-link')}${ctx.anchor('studio',escape(ctx.words.studio),'ob-link')}</div>`,{lead:o.local})
  const form=el(host,'form')
  const file=el(host,'input[type=file]')
  const preview=el(host,'.ob-preview')
  const order=el(host,'[data-ob-order]')
  const selector=el(host,'[data-ob-picks]')
  function stash() {
    const params=Object.fromEntries(new FormData(form))
    draft=cleanGallery({...draft,...params,frame:form.elements.frame.checked,music:params.music || null})
    ctx.cache.set('objekt-draft',draft)
  }
  function draw() { preview.innerHTML=show(ctx,draft,loaded); order.innerHTML=ordered(ctx,draft,loaded) }
  async function read() {
    const run=++wave
    draw()
    const missing=draft.works.filter(ref=>!loaded.has(ref))
    if(!missing.length)return
    try {
      const rows=await recordsFor(ctx,missing)
      if(signal.aborted||wave!==run)return
      for(const [ref,item] of rows)loaded.set(ref,item)
      if(loaded.size>48) for(const ref of [...loaded.keys()]) if(!draft.works.includes(ref))loaded.delete(ref)
      draw()
      if(missing.some(ref=>!loaded.has(ref)))ctx.status(o.missing)
    } catch { if(!signal.aborted&&run===wave)ctx.status(o.failed) }
  }
  form.addEventListener('submit',e=>{e.preventDefault();stash();draw()},{signal})
  form.addEventListener('input',()=>{stash();preview.innerHTML=show(ctx,draft,loaded)},{signal})
  file.addEventListener('change',async()=>{
    try {
      const value=await readFileInput(file)
      if(signal.aborted)return
      if(value.type===galleryType){
        const gallery=cleanGallery(value.settings,true)
        if(!gallery)throw Error()
        ctx.cache.set('objekt-draft',gallery)
        await builder(host,ctx,mode)
      } else throw Error()
    } catch {if(!signal.aborted)ctx.status(o.invalid)}
  },{signal})
  host.querySelector('.ob-kept').addEventListener('change',e=>{
    if(e.target.name==='note'){objekt.note(e.target.closest('[data-ref]').dataset.ref,e.target.value);signalStatus(ctx,'saved')}
  },{signal})
  const editor=el(host,'.objekt')
  editor.addEventListener('click',async e=>{
    const button=e.target.closest('[data-ob]')
    if(!button)return
    const cmd=button.dataset.ob
    const i=Number(button.dataset.index)
    stash()
    if(cmd==='omit'||cmd==='up'||cmd==='down'){
      if(i<0||i>=draft.works.length||!Number.isInteger(i))return
      if(cmd==='omit')draft.works.splice(i,1)
      else{
        const next=i+(cmd==='up'?-1:1)
        if(next<0||next>=draft.works.length)return
        ;[draft.works[i],draft.works[next]]=[draft.works[next],draft.works[i]]
      }
      selector.innerHTML=freshPicker(ctx,draft);draw()
      order.querySelector('[data-index="'+Math.min(Math.max(0,cmd==='up'?i-1:cmd==='down'?i+1:i),draft.works.length-1)+'"][data-ob="'+cmd+'"]:not(:disabled)')?.focus()
    } else if(cmd==='add') {
      const ref=el(selector,'select')?.value
      if(parseRef(ref)&&!draft.works.includes(ref)&&draft.works.length<24){
        draft.works.push(ref);selector.innerHTML=freshPicker(ctx,draft);read()
      }
    } else if(cmd==='seed') {
      ctx.picks=await getPicks(ctx).catch(()=>null)
      if(signal.aborted)return
      draft={...draft,layout:'worlds',works:ownerIds.slice(0,24).map(id=>seedWork(ctx,id,true)?.slice(0,2).join('/')).filter(Boolean)}
      form.elements.layout.value='worlds';selector.innerHTML=freshPicker(ctx,draft);read()
    } else if(cmd==='unpin') {
      const section=button.closest('[data-ref]')
      objekt.remove(section.dataset.ref);section.remove();selector.innerHTML=freshPicker(ctx,draft)
      el(host,'.ob-kept summary').textContent=o.savedOnly+' · '+objekt.data.pins.length
    } else if(cmd==='save'){
      if(!draft.works.length)return ctx.status(o.chooseMore)
      const key=objekt.save(draft,item?.id)
      if(!key)return ctx.status(o.full)
      signalStatus(ctx,'saved');ctx.cache.delete('objekt-draft');ctx.go('objekt/gallery/saved/'+key)
      return
    } else if(cmd==='import')file.click()
    else if(cmd==='export') {
      if(!draft.works.length)return ctx.status(o.chooseMore)
      downloadGallery(draft)
    } else if(cmd==='png'||cmd==='share') {
      if(!draft.works.length)return ctx.status(o.chooseMore)
      await read()
      if(signal.aborted||draft.works.some(ref=>!loaded.has(ref)))return
      if(cmd==='png')drawExport(ctx,draft,loaded)
      else {
        const route=toShare(draft)
        if(!route)ctx.status(o.length)
        else await shareRoute(route,host,ctx)
      }
    } else if(cmd==='refresh')read()
    ctx.cache.set('objekt-draft',draft)
  },{signal})
  await read()
}

function freshPicker(ctx,draft) {
  const pins=ctx.objekt.data.pins.filter(ref=>!draft.works.includes(ref))
  if(!pins.length||draft.works.length>=24)return `<p>${ctx.o.chooseMore}</p>`
  return `<div class="ob-picker">${select('pin',ctx.o.savedOnly,pins.map(ref=>[ref,workLabel(ctx,ref)]),pins[0])}
    ${command('add',ctx.o.save)}</div>`
}

async function savedView(host,ctx,data,id) {
  const {o,signal,objekt}=ctx
  if(!data){shell(host,ctx,'gallery',link(ctx,'gallery',o.gallery),{lead:o.invalid});return}
  const value=await recordsFor(ctx,data.works)
  if(signal.aborted)return
  const available=data.works.every(ref=>value.has(ref))
  let sound=''
  if (data.music) {
    try {
      const {roomSongs}=await import('./programme.js')
      const [song]=await roomSongs(data.music,ctx)
      if(song)sound=external(song.service,lokal(song.names,ctx))
    } catch { /* The shared exhibition remains readable offline. */ }
  }
  if(signal.aborted)return
  const share=toShare(data)
  shell(host,ctx,'gallery',`${show(ctx,data,value)}
    ${sound?`<p>${o.musicNote} · ${sound}</p>`:''}
    <div class="ob-editor-actions">
      ${command('edit',id?o.edit:o.duplicate)}
      ${id?command('clone',o.duplicate):''}${id?command('erase',o.erase):''}
      ${command('export',o.export)}${available?command('png',o.png):''}${share&&available?command('share',o.share):''}
    </div>${shareField(ctx.words)}${link(ctx,'gallery',o.gallery)}`,{title:titleOf(ctx,data),lead:available?'':o.missing})
  el(host,'.ob-editor-actions').addEventListener('click',async e=>{
    const type=e.target.closest('[data-ob]')?.dataset.ob
    if(type==='edit') {
      if(id)await builder(host,ctx,'gallery',{id,data})
      else {ctx.cache.set('objekt-draft',data);ctx.go('objekt/gallery')}
    } else if(type==='clone') {
      const clone=objekt.save(data)
      if(clone)ctx.go('objekt/gallery/saved/'+clone)
      else ctx.status(o.full)
    } else if(type==='erase'&&confirm(o.confirm)) {
      objekt.erase(id);ctx.go('objekt/gallery')
    } else if(type==='export')downloadGallery(data)
    else if(type==='png')drawExport(ctx,data,value)
    else if(type==='share')await shareRoute(share,host,ctx)
  },{signal})
}

async function memory(host,ctx) {
  const {o,signal,objekt}=ctx
  const recent=objekt.data.history.slice(0,12)
  let panels=new Map()
  try { panels=await recordsFor(ctx,recent.map(x=>x[0])) } catch { /* Recorded links stay available. */ }
  if(signal.aborted)return
  const choices=recent.map(x=>x[0]).filter(ref=>panels.has(ref))
  shell(host,ctx,'memory',`<div class="ob-memory"><section><h2>${o.history}</h2>
      <p>${countLabel(objekt.data.history.length,ctx)} ${o.total}</p>
      <ol>${recent.map(([ref,date])=>`<li>${frameLink(ctx,ref,workLabel(ctx,ref,panels))} <time datetime="${date}">${date.slice(0,10)}</time></li>`).join('')}</ol>
      ${choices.length?workStrip(ctx,choices.map(ref=>panels.get(ref)),'ob-contact'):link(ctx,'vault',o.vault)}</section>
    <section><h2>${o.visited}</h2><ol>${objekt.data.exhibitions.slice(0,15).map(([path])=>
      `<li>${link(ctx,path,o[path.split('/')[0]]||path)}</li>`).join('')}</ol>
      <p>${ctx.visit.count} / 24 ${o.room}</p>${ctx.anchor('map',escape(ctx.copy.map),'ob-link')}
      ${ctx.visit.complete?ctx.anchor('finale',escape(ctx.words.finale),'ob-link'):''}</section></div>
    <div class="ob-editor-actions">${command('export',o.export)}${choices.length?command('png',o.png):''}</div>
    ${link(ctx,'gallery',o.gallery)} ${savedExhibitions(ctx)}`,{lead:o.memoryIntro})
  el(host,'[data-ob=export]').addEventListener('click',()=>jsonDownload({
    type:'objekt-visit-notes',history:objekt.data.history,exhibitions:objekt.data.exhibitions,
    pins:objekt.data.pins,galleries:objekt.data.galleries,notes:objekt.data.notes,
  },'the-24th-room-objekt-visits'),{signal})
  el(host,'[data-ob=png]')?.addEventListener('click',()=>drawExport(ctx,cleanGallery({v:1,works:choices,title:o.memory,layout:'mosaic'}),panels),{signal})
}

export async function mount(host,ctx,mode,parts) {
  if(mode==='memory')return memory(host,ctx)
  if(parts[0]==='saved'){
    const item=ctx.objekt.data.galleries.find(x=>x.id===parts[1])
    return savedView(host,ctx,item?.data,item?.id)
  }
  if(parts[0]==='view')return savedView(host,ctx,galleryFromShare(parts[1]),null)
  return builder(host,ctx,mode)
}
