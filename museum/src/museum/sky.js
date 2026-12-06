import { rooms,byId } from '../registry.js'
import { portraitLink, portraitPicture } from '../portrait-view.js'
import { maskVisits, visitedMask, defaultPoster, encodeShare } from './model.js'
import { coordinates, starLinks } from './sky-art.js'
import { wall, button, escape, shareField, shareRoute } from './shared.js'

function starMap(ctx,visited,current,selected,complete) {
  const {words:w,copy,language}=ctx
  const links=starLinks(visited).map(({a,b,lit})=>`<path class="${lit?'lit':''}" d="M${a.join(',')} L${b.join(',')}"/>`).join('')
  const stars=rooms.map((room,i)=>{
    const [x,y]=coordinates(i)
    const label=room.code+' · '+room.name[language]+' · '+(room.id===current?copy.current:visited[room.id]?copy.visited:copy.unvisited)
    return `<a href="#/${room.id}" data-star="${room.id}" aria-label="${escape(label)}" ${room.id===selected?'aria-current="true"':''}
       data-visited="${Boolean(visited[room.id])}" data-current="${room.id===current}" style="--star:${room.accent}">
       <circle class="star-hit" cx="${x}" cy="${y}" r="22"/><circle class="star-ring" cx="${x}" cy="${y}" r="12"/>
       <circle class="star-light" cx="${x}" cy="${y}" r="6"/>
       <text x="${x+9}" y="${y-13}">${room.code}</text></a>`
  }).join('')
  return `<svg class="sky-chart" viewBox="0 0 980 575" aria-label="${w.constellation}" data-complete="${complete}">
    <path class="sky-outline" d="M40 495 C216 63 531 7 943 217 M69 548 C542 541 730 537 934 389" aria-hidden="true"/>
    <g class="sky-paths" aria-hidden="true">${links}</g>${stars}</svg>`
}

export function mount(host,route,ctx) {
  const token=route.split('/')[1]
  const number=token ? Number.parseInt(token,36) : null
  const valid=number!==null&&number<2**24
  const visited=valid?maskVisits(number):ctx.visited
  const complete=Object.keys(visited).length===24
  const {signal,anchor,words:w,copy,visit,language}=ctx
  const state=ctx.cache.get('sky:'+route) || {selected:visit.last||'s01',zoom:1}
  ctx.cache.set('sky:'+route,state)
  const studioToken=encodeShare({...defaultPoster,type:'constellation',work:null,stars:visitedMask(visited),template:'grid',paper:'graphite',format:'landscape'})
  const list=rooms.map(room=>`<li>${button('select',room.code+' · '+room.name[language],'text-link',`data-star="${room.id}"`)}
    <small>${room.id===visit.last&&!valid?copy.current:visited[room.id]?copy.visited:copy.unvisited}</small></li>`).join('')
  wall(host,ctx,'constellation',`<div class="sky-frame">
    <div class="sky-controls">${button('out',w.zoomOut)}${button('in',w.zoomIn)}${button('share',w.share)}</div>
    ${shareField(w)}
    <div class="sky-viewport" tabindex="0" role="region" aria-label="${w.constellation}">
      ${starMap(ctx,visited,valid?null:visit.last,state.selected,complete)}</div>
    <div class="sky-selection" aria-live="polite"></div>
  </div>
  <div class="museum-actions sky-next">${anchor('studio/view/'+studioToken,w.studio,'text-link')}
     ${ctx.visit.complete?anchor('room00',copy.roomZero,'text-link'):''}${complete?`<span>${w.finishedSky}</span>`:''}
  </div>
  <details class="sky-list"><summary>${w.roomList}</summary><ul>${list}</ul></details>`,{kicker:valid?w.sharedSky:'',intro:token&&!valid?w.invalid:w.skyNote})
  const viewport=host.querySelector('.sky-viewport'),chart=host.querySelector('.sky-chart'),selected=host.querySelector('.sky-selection')
  function select(id) {
    const room=byId[id]
    if (!room) return
    state.selected=id
    for (const node of chart.querySelectorAll('[data-star]')) {
      if (node.dataset.star===id) node.setAttribute('aria-current','true')
      else node.removeAttribute('aria-current')
    }
    selected.innerHTML=`${portraitPicture(id,ctx,'(max-width:700px) 96px, 125px')}
      <div><p class="eyebrow">${w.chosen} / ${room.code}</p><h2 lang="en">${room.title}</h2>
      <p class="copy-lines">${escape(room.note[language])}</p><div class="museum-actions">${anchor(id,w.enterRoom,'button button-entry')}
      ${portraitLink(ctx,id)}</div></div>`
  }
  function zoom(level) {
    state.zoom=Math.max(1,Math.min(2.5,level))
    chart.style.width=String(state.zoom*100)+'%'
    host.querySelector('[data-local=out]').disabled=state.zoom===1
    host.querySelector('[data-local=in]').disabled=state.zoom===2.5
  }
  select(state.selected);zoom(state.zoom)
  let drag=null, drawn=false
  viewport.addEventListener('pointerdown',event=>{
    drawn=false
    if (state.zoom===1 || event.button!==0) return
    drag={x:event.clientX,y:event.clientY,offset:viewport.scrollLeft,top:viewport.scrollTop,id:event.pointerId}
  },{signal})
  viewport.addEventListener('pointermove',event=>{
    if (!drag || drag.id!==event.pointerId) return
    if (!drawn && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8) return
    if (!drawn) {
      drawn=true
      viewport.setPointerCapture?.(event.pointerId)
    }
    viewport.scrollLeft=drag.offset+drag.x-event.clientX
    if (event.pointerType==='mouse') viewport.scrollTop=drag.top+drag.y-event.clientY
  },{signal})
  for (const name of ['pointerup','pointercancel','lostpointercapture']) viewport.addEventListener(name,()=>{drag=null},{signal})
  host.addEventListener('click',event=>{
    const star=event.target.closest('[data-star]')
    if (star) {
      event.preventDefault()
      if (!drawn || event.detail===0 || !chart.contains(star)) select(star.dataset.star)
      drawn=false
      return
    }
    const trigger=event.target.closest('[data-local]')?.dataset.local
    if (trigger==='in') zoom(state.zoom+.5)
    if (trigger==='out') zoom(state.zoom-.5)
    if (trigger==='share') return shareRoute('constellation/'+visitedMask(visited).toString(36),host,ctx)
  },{signal})
}
