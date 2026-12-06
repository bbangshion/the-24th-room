import { rooms } from '../registry.js'
import { archivePreview, portraitLink } from '../portrait-view.js'
import { pieces, drawInstallation } from './installation-art.js'
import { renderFrame, artwork } from './frame.js'
import { lokal } from './copy.js'
import { ownerIds, ownerLabel, shard, seedWork, colourFor, compact, getPicks } from './catalog.js'
import { shell, camera, command, el, escape, link, select, swatch, work, dateMarkup, frameLink } from './shared.js'

function instruments(host,ctx,piece,cells) {
  const canvas=el(host,'canvas'), slider=el(host,'input[type=range]')
  const painter=canvas.getContext('2d',{alpha:false})
  if (!painter) { canvas.hidden=true;slider.closest('label').hidden=true;return }
  let handle=0, active=true
  const quality=ctx.objekt.data.quality
  const density=Math.min(devicePixelRatio || 1,quality==='high'?2:quality==='standard'?1.5:1)
  function invalidate() {
    if (!handle && active && !document.hidden && !ctx.signal.aborted)handle=requestAnimationFrame(draw)
  }
  function draw() {
    handle=0
    if (ctx.signal.aborted || document.hidden || !active) return
    const {width,height}=canvas.getBoundingClientRect()
    if (width<2 || height<2)return
    if(canvas.width!==Math.round(width*density) || canvas.height!==Math.round(height*density)){
      canvas.width=Math.round(width*density);canvas.height=Math.round(height*density)
    }
    painter.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
    drawInstallation(painter,width,height,piece.id,cells,Number(slider.value)/100)
  }
  const resizer=typeof ResizeObserver==='function'?new ResizeObserver(invalidate):null
  const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting;invalidate()
  }):null
  resizer?.observe(canvas)
  visibility?.observe(canvas)
  slider.addEventListener('input',invalidate,{signal:ctx.signal})
  document.addEventListener('visibilitychange',invalidate,{signal:ctx.signal})
  if(!resizer)window.addEventListener('resize',invalidate,{signal:ctx.signal})
  ctx.signal.addEventListener('abort',()=>{
    resizer?.disconnect();visibility?.disconnect();cancelAnimationFrame(handle)
  },{once:true})
  invalidate()
}

function installation(host,ctx,mode,id) {
  const o=ctx.o
  const selection=mode==='signature'?'one-universe':id
  const piece=pieces.find(x=>x.id===selection) || pieces[0]
  const items=rooms.map(room=>seedWork(ctx,room.id,true)).filter(Boolean)
  const cells=items.map(item=>({label:item[0].toUpperCase(),code:item[2],accent:colourFor(item)}))
  const title=lokal(piece.title,ctx)
  const intro=lokal(piece.intro,ctx)
  const chooser=`<div class="ob-inline">${select('piece',o.selection,pieces.map(x=>[x.id,lokal(x.title,ctx)]),piece.id)}</div>`
  shell(host,ctx,mode,`${mode==='installation'?chooser:''}<div class="ob-installation">
      ${mode==='signature'?`<img class="ob-signature-mark" src="${ctx.getFile('media/triples-mark.webp')}" width="264" height="440" alt="" aria-hidden="true">`:''}
      <canvas aria-hidden="true"></canvas><p class="ob-mark">${o.graphic}</p></div>
    <label class="ob-lens">${escape(lokal(piece.control,ctx))}<input type="range" min="0" max="100" value="50"></label>
    <details class="ob-installation-notes"><summary>${o.selected}</summary>${camera(ctx,items,o.graphic)}</details>`,
    {title:mode==='signature'?o.signature:title,mark:o[mode],lead:intro})
  el(host,'select[name=piece]')?.addEventListener('change',e=>ctx.go('objekt/installation/'+e.target.value),{signal:ctx.signal})
  instruments(host,ctx,piece,cells)
  ctx.objekt.exhibition(mode==='signature'?mode:mode+'/'+piece.id)
}

function hall(host,ctx) {
  const o=ctx.o
  const works=rooms.map(room=>seedWork(ctx,room.id,true)).filter(Boolean)
  shell(host,ctx,'hall',`<div class="ob-hall">
      ${works.map(item=>work(ctx,item)).join('')}</div>
    <div class="ob-hall-doors">${link(ctx,'signature',o.signature,'ob-link ob-primary')}${link(ctx,'installation',o.installation)}
    ${link(ctx,'connection/s01',o.music)}${link(ctx,'curation/24-colors',o.curation)}
    ${ctx.anchor('exhibition/andless',escape(ctx.copy.exhibitionGuide)+' · ANDLESS','ob-link')}
    ${portraitLink(ctx,ctx.visit.last,false,'ob-link')}${portraitLink(ctx,ctx.visit.last,true,'ob-link')}</div>`,
    {lead:o.artIntro})
  ctx.objekt.exhibition('hall')
}

function frameSelect(ctx,name,label,defaultValue) {
  return `<fieldset><legend>${label}</legend>${select(name,label,ownerIds.map(id=>[id,ownerLabel(id,ctx)]),defaultValue)}
    <label>${ctx.o.code}<input name="${name}-code" type="search" maxlength="100"></label></fieldset>`
}
async function resolve(ctx,owner,needle,fallback) {
  const rows=await shard(ctx,owner)
  if(!needle)return compact(owner,rows[fallback==='oldest'?rows.length-1:0])
  const lower=needle.toLowerCase()
  const match=rows.find(row=>[row[1],row[2],row[3]].some(v=>String(v).toLowerCase()===lower))
  return match?compact(owner,match):null
}
async function mirror(host,ctx,parts) {
  const {o,signal}=ctx
  ctx.picks=await getPicks(ctx).catch(()=>null)
  if(signal.aborted)return
  const one=parts.length?await artwork(ctx,parts.join('/')):seedWork(ctx,'s12')
  const other=one?.[0]==='s19'?'s20':'s19'
  let second=seedWork(ctx,other)
  if(signal.aborted)return
  shell(host,ctx,'mirror',`<form class="ob-mirror-choose">${frameSelect(ctx,'left',o.firstWork,one?.[0] || 's12')}
    ${frameSelect(ctx,'right',o.secondWork,other)}<button class="ob-control" type="submit">${o.compare}</button></form>
    <p data-ob-compare-status role="status"></p>
    <div class="ob-mirror"></div><label class="ob-lens">${o.compareSplit}<input type="range" min="0" max="80" value="35"></label>
    <div data-portrait-archive></div>`,{lead:o.compareHint})
  const panel=el(host,'.ob-mirror'),form=el(host,'form'),status=el(host,'[data-ob-compare-status]')
  function draw(a,b){
    panel.innerHTML=`${a?work(ctx,a):''}${b?work(ctx,b):''}`
    el(host,'[data-portrait-archive]').innerHTML=archivePreview(ctx,[a?.[0],b?.[0]])
  }
  draw(one,second)
  if(one)form.elements['left-code'].value=one[1]
  let pending=0
  form.addEventListener('submit',async e=>{
    e.preventDefault()
    const key=++pending
    const left=form.elements.left.value,right=form.elements.right.value
    status.textContent=o.loading
    try {
      const items=await Promise.all([
        resolve(ctx,left,form.elements['left-code'].value.trim(),'newest'),
        resolve(ctx,right,form.elements['right-code'].value.trim(),left===right?'oldest':'newest'),
      ])
      if(signal.aborted||key!==pending)return
      if(items.some(x=>!x)){status.textContent=o.missing;return}
      if(items[0][1]===items[1][1]){status.textContent=o.same;return}
      status.textContent='';draw(...items)
      ctx.objekt.exhibition('mirror')
    } catch { if(!signal.aborted)status.textContent=o.failed }
  },{signal})
  for (const name of ['left','right'])form.elements[name].addEventListener('change',()=>{form.elements[name+'-code'].value=''},{signal})
  el(host,'input[type=range]').addEventListener('input',e=>panel.style.setProperty('--ob-gap',e.target.value+'px'),{signal})
}

export async function mount(host,ctx,mode,parts) {
  if (['installation','signature','hall'].includes(mode)) {
    ctx.picks=await getPicks(ctx).catch(()=>null)
    if (ctx.signal.aborted) return
    if (mode==='hall') return hall(host,ctx)
    return installation(host,ctx,mode,parts[0])
  }
  if (mode==='mirror')return mirror(host,ctx,parts)
  const ref=parts.length?parts.join('/'):seedWork(ctx,'s21')?.slice(0,2).join('/')
  return renderFrame(host,ctx,ref,mode)
}
