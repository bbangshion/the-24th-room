import { byId } from '../registry.js'
import { archivePreview, portraitLink } from '../portrait-view.js'
import { colourNames, lokal } from './copy.js'
import { ownerRE } from './model.js'
import { ownerIds, ownerLabel, countLabel, compact, shard, filterWorks, getWalls, seedWork, getWallIndex, getPicks, getConnections } from './catalog.js'
import { select, link, shell, work, command, el, escape, workStrip, dateMarkup, external, frameLink } from './shared.js'

const pageSize=12
const duo = (label,count,ctx)=> label+' · '+countLabel(count,ctx)
const colorList=ctx=>Object.entries(colourNames).map(([key,labels])=>[key,lokal(labels,ctx)])
const roomList=ctx=>ownerIds.map(id=>[id,duo(ownerLabel(id,ctx),ctx.manifest.counts.members[id],ctx)])

function showOwner(ctx,mode,owner,note) {
  const room=byId[owner]
  if (!room) return ''
  const item=seedWork(ctx,owner,true)
  return `<section class="ob-member" style="--ob-room:${room.accent}" data-composition="${['split','strip','mount','corner'][room.index%4]}">
    <div><p class="ob-mark">${room.code} · ${escape(room.name[ctx.language])}</p><h2>${room.title}</h2>
      <p class="copy-lines">${escape(note)}</p>${ctx.anchor(owner,escape(ctx.o.room),'ob-link')}</div>
    ${item?work(ctx,item):''}</section>${mode==='evolution'?archivePreview(ctx,[owner]):''}`
}
function atlasCodes(ctx,index,connections) {
  return `<div class="ob-atlas">
    ${['member','season','class','colour','time'].map(axis=>`<details${axis==='season'?' open':''}><summary>${ctx.o[axis]}</summary>
      <ul>${index.axes[axis].map(sector=>{
        const text=axis==='member'?ownerLabel(sector.id,ctx):axis==='colour'?lokal(colourNames[sector.id],ctx):sector.label
        return `<li>${link(ctx,'infinite/'+axis+'/'+sector.id,duo(text,sector.count,ctx))}</li>`
      }).join('')}</ul></details>`).join('')}
      <details><summary>${ctx.o.dimension}</summary><ul>${connections.map(record=>`<li>${frameLink(ctx,record.work.slice(0,2).join('/'),record.work[2])}
        <p>${external(record.ref,record.name)}</p></li>`).join('')}</ul></details>
      <details><summary>${ctx.o.fashion}</summary><p>${link(ctx,'fashion',ctx.o.fashion)} · ${link(ctx,'curation',ctx.o.curation)}</p></details>
    </div>`
}
export async function mount(host,ctx,mode,parts) {
  const {o,manifest}=ctx
  const [ownerIn]=parts
  const owner=ownerRE.test(ownerIn)?ownerIn:'s01'
  const [note,index,picks,connections,openingRows]=await Promise.all([
    ['wall','evolution'].includes(mode)?getWalls(ctx):null,mode==='atlas'||mode==='era'?getWallIndex(ctx):null, ['wall','evolution'].includes(mode)?getPicks(ctx).catch(()=>null):null,
    mode==='atlas'?getConnections(ctx):[], shard(ctx,owner),
  ])
  if (ctx.signal.aborted) return
  ctx.picks=picks
  const seasonNames=manifest.seasons.map((name,i)=>[String(i),duo(name,manifest.counts.seasons[name],ctx)])
  const classes=manifest.classes.map((name,i)=>[String(i),duo(name,manifest.counts.classes[name],ctx)])
  const all=[['',o.whole]]
  const sorts=[['newest',o.newest],['oldest',o.oldest],['code',o.code]]
  const sort=mode==='evolution'||mode==='era'?'oldest':'newest'
  const isContact=mode==='contact'
  const lead=mode==='spectrum'?o.shadeNote:mode==='era'||mode==='evolution'?o.dateNote:''
  const list = index&&mode==='atlas'?atlasCodes(ctx,index,connections):
    mode==='era'?`<ol class="ob-era-nav">${index.axes.time.map(s=>`<li>${link(ctx,'infinite/time/'+s.id,duo(s.label,s.count,ctx))}</li>`).join('')}</ol>${portraitLink(ctx,owner,true,'ob-link')}`:''
  shell(host,ctx,mode,`${list}<div data-ob-member>${note?showOwner(ctx,mode,owner,lokal(note[owner],ctx)):''}</div>
    <form class="ob-filters">
      ${select('owner',o.member,roomList(ctx),owner)}
      ${select('season',o.season,[...all,...seasonNames],'')}
      ${select('class',o.class,[...all,...classes],'')}
      ${select('colour',o.colour,[...all,...colorList(ctx)],'')}
      ${select('sort',o.sort,sorts,sort)}
      <label>${o.search}<input name="search" type="search" maxlength="90"></label>
      <button class="ob-control" type="submit">${o.apply}</button>
    </form>
    <div class="ob-count" role="status" aria-live="polite"></div><div class="ob-results" aria-busy="true"></div>
    <nav class="ob-paging" aria-label="${o.position}">${command('previous',o.previous)}
      <span data-ob-page-number></span>${command('next',o.next)}</nav>${link(ctx,'infinite',o.infinite)}`,
    {lead,variant:mode})
  const form=el(host,'form'), results=el(host,'.ob-results'), count=el(host,'.ob-count')
  const pager=el(host,'.ob-paging'), section=el(host,'[data-ob-member]')
  let page=0, sequence=0, rows=openingRows, selected=owner
  let filtered=[]
  const draw=()=>{
    const pages=Math.ceil(filtered.length/pageSize)
    const actual=mode==='wall'&&byId[selected]?['split','strip','mount','corner'][byId[selected].index%4]:'mount'
    results.innerHTML=(mode==='evolution'&&filtered.length&&page===0?`<p class="ob-date-span">${dateMarkup(filtered[0][6],ctx.language)} — ${dateMarkup(filtered.at(-1)[6],ctx.language)}</p>`:'') +
      workStrip(ctx,filtered.slice(page*pageSize,(page+1)*pageSize).map(row=>compact(selected,row)),
        isContact?'ob-contact':mode==='wall'?'ob-grid ob-wall-grid ob-'+actual:mode==='spectrum'?'ob-grid ob-colour-grid':'ob-grid',
        undefined,['era','evolution'].includes(mode))
    results.ariaBusy='false'
    count.textContent=filtered.length ? countLabel(filtered.length,ctx)+' '+o.total : o.empty
    el(host,'[data-ob-page-number]').textContent=pages?`${page+1} / ${pages}`:''
    el(pager,'[data-ob=previous]').disabled=page===0
    el(pager,'[data-ob=next]').disabled=page+1>=pages
  }
  async function update() {
    const task=++sequence
    const query=Object.fromEntries(new FormData(form))
    const owner=query.owner
    page=0
    count.textContent=o.loading
    results.ariaBusy='true'
    try {
      const updated=owner!==selected || !rows.length ? await shard(ctx,owner) : rows
      if (ctx.signal.aborted || task!==sequence) return
      rows=updated
      selected=owner
      if(note) section.innerHTML=showOwner(ctx,mode,selected,lokal(note[selected],ctx))
      query.aliases=[ownerLabel(owner,ctx),...(manifest.members[owner].aliases||[])]
      filtered=filterWorks(rows,query)
      draw()
    } catch {
      if (ctx.signal.aborted || task!==sequence) return
      results.ariaBusy='false'
      count.textContent=o.failed
      results.innerHTML=command('retry',o.retry)
    }
  }
  form.addEventListener('submit',e=>{e.preventDefault();update()},{signal:ctx.signal})
  form.addEventListener('change',event=>{if(event.target.tagName==='SELECT')update()},{signal:ctx.signal})
  results.addEventListener('click',e=>{if(e.target.closest('[data-ob=retry]'))update()},{signal:ctx.signal})
  pager.addEventListener('click',e=>{
    const move=e.target.closest('[data-ob]')?.dataset.ob
    if (!move) return
    page+=move==='previous'?-1:1
    draw()
  },{signal:ctx.signal})
  if (mode==='contact') ctx.objekt.exhibition('contact')
  await update()
}
