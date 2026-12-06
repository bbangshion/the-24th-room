import { objektCopy } from '../objekt/copy.js'
import { byId } from '../registry.js'
import { currentCollection } from '../tour-routes.js'
import { coordinates,starLinks } from './sky-art.js'
import { wall, escape, shareField, shareRoute, button } from './shared.js'
import { storedWork } from './collector.js'
import { subst } from './copy.js'

export function mount(host,route,ctx) {
  const {words:w,copy,anchor,visited,visit}=ctx
  if (!visit.complete) {
    return wall(host,ctx,'finale',`<div class="finale-record"><p>${subst(w.progress,{count:visit.count})}</p>
      ${anchor('map',copy.map,'button button-entry')}</div>`,{intro:w.finishGate})
  }
  const state=ctx.store.read()
  const lines=starLinks(visited).map(({a,b})=>`<path d="M${a.join(',')}L${b.join(',')}"/>`).join('')
  const dots=Object.keys(visited).map(id=>{
    const room=byId[id], [x,y]=coordinates(room.index)
    return `<circle cx="${x}" cy="${y}" r="7" fill="${room.accent}"/>`
  }).join('')
  const order=ctx.order.filter(id=>visited[id])
  const record=`<section class="finale-record">
    <h2>${w.record}</h2><p>${subst(w.progress,{count:visit.count})}</p>
    <p class="fine">${w.orderNote}</p>
    ${order.length?`<ol class="finale-order">${order.map(id=>`<li>${anchor(id,byId[id].code,'text-link')}</li>`).join('')}</ol>`:`<p>${w.noEntries}</p>`}
  </section>`
  const library=state.works.filter(item=>item.type!=='note').slice(0,30)
  wall(host,ctx,'finale',`<figure class="finale-light"><svg viewBox="0 0 980 575" role="img" aria-label="${w.finishedSky}">
    <g class="sky-paths lit">${lines}</g>${dots}</svg>
    <figcaption><p lang="en">24 Girls · 24 Worlds · One Universe</p><p>${w.finishNote}</p></figcaption></figure>
    <div class="museum-actions">
      <button data-action="completion-ticket" type="button" class="button button-entry">${copy.completionTicket}</button>
      ${anchor('studio/finale',w.studio,'text-link')}${anchor('objekt/memory',objektCopy(ctx.locale).memory,'text-link')}${anchor('room00',copy.roomZero,'text-link')}${button('share',w.share)}
    </div>${shareField(w)}
    <div class="finale-folds">${record}
      <section class="finale-record"><h2>${w.collector}</h2>${library.length?`<ul>${library.map(item=>{
        const work=storedWork(item,ctx)
        return `<li>${work.route ? anchor(work.route,escape(work.title),'text-link') : escape(work.title)}</li>`
      }).join('')}</ul>`:''}${anchor('collector',w.view,'text-link')}</section>
      <section class="finale-record"><h2>${w.savedShows}</h2><ul>${state.shows.map(item=>`<li>${anchor('personal/saved/'+item.id,escape(item.show.title||w.untitled),'text-link')}</li>`).join('')}</ul>
        <h2>${w.seasons}</h2><ul>${state.editions.map(id=>`<li>${anchor('exhibition/'+id,id===currentCollection?'ANDLESS':escape(id),'text-link')}</li>`).join('')}</ul></section>
    </div><p class="print-credit" lang="en">THE 24TH ROOM · CREATED BY @bbangshion</p>`,{kicker:'ROOM 00'})
  host.querySelector('[data-local=share]').addEventListener('click',()=>shareRoute('constellation/'+(2**24-1).toString(36),host,ctx),{signal:ctx.signal})
}
