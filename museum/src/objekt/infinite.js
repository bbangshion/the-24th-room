import { countLabel, colourFor, getWallIndex, getTile, ownerLabel } from './catalog.js'
import { axes } from './model.js'
import { colourNames, lokal } from './copy.js'
import { command, el, escape, frameLink, link, select, shell } from './shared.js'

const panel={width:128,height:133,stepX:149,stepY:159,columns:16,cellX:7,cellY:8,left:8,top:23}
const zoomLimit=28
const listingSize=12
const clamp = (value,min,max)=>Math.max(min,Math.min(max,value))
const groupName = (section,axis,ctx)=>axis==='member'?ownerLabel(section.id,ctx):
  axis==='colour'?lokal(colourNames[section.id],ctx):section.label
const allowedQualities={standard:1.5,high:2,performance:1,battery:1,reduced:1.25}

function sheet(ctx,index,axis,selected) {
  const entries=index.axes[axis].map(group=>[group.id,groupName(group,axis,ctx)+' · '+countLabel(group.count,ctx)])
  return select('sector',ctx.o.approach,entries,selected)
}

export async function mount(host,ctx,mode,parts) {
  const index=await getWallIndex(ctx)
  if (ctx.signal.aborted) return
  const {o,signal,objekt}=ctx
  const saved=objekt.data.cursor
  const direct=axes.includes(parts[0])
  let axis=direct?parts[0]:saved?.axis || 'member'
  let groups=index.axes[axis]
  let panels=index.panels[axis]
  let group=groups.find(x=>x.id===(direct?parts[1]:saved?.sector)) || null
  let zoom=direct?1:saved?.zoom || 1
  let offset={x:direct?0:saved?.x || 0,y:direct?0:saved?.y || 0}
  let focusIndex=group ? Math.min(group.start+(direct?0:saved?.part || 0),group.end) : 0
  let listPage=0
  let animation=0
  let box={width:0,height:0}
  let base=1
  let pointerStart=null, pinch=null
  const pointer=new Map()
  const cache=new Map(), pending=new Set(), blocked=new Set()
  const disabled=['battery','performance'].includes(objekt.data.quality)
  let desired=[]
  let workKey=''
    let focusVersion=0
  let onScreen=true
  const placeholders = new Map()
  const marked=group ? groupName(group,axis,ctx) : o.whole
  const defaultText=o.pan
  shell(host,ctx,'infinite',`<div class="ob-wall-bar">
    ${select('axis',o.sort,axes.map(x=>[x,o[x]]),axis)}<div data-ob-sector>${sheet(ctx,index,axis,group?.id)}</div>
    ${command('approach',o.approach)}
  </div>
  <div class="ob-wall-canvas"><canvas aria-hidden="true"></canvas><p class="ob-wall-hint" aria-hidden="true">${o.pan}</p></div>
  <div class="ob-wall-actions" aria-label="${o.position}">
    ${command('in','+',`aria-label="${o.closer}"`)}${command('out','−',`aria-label="${o.farther}"`)}
    ${command('left','←',`aria-label="${o.left}"`)}${command('right','→',`aria-label="${o.right}"`)}
    ${command('up','↑',`aria-label="${o.up}"`)}${command('down','↓',`aria-label="${o.down}"`)}${command('reset',o.reset)}
  </div>
  <form class="ob-jump">
    <label>${o.code}<input name="code" maxlength="100" type="search"></label><button class="ob-control" type="submit">${o.jump}</button>
  </form>
  <div data-ob-found aria-live="polite"></div>
  <section class="ob-wall-label"><h2>${o.sectionList}</h2><p class="ob-mark" data-ob-position aria-live="polite">${escape(marked)}</p>
    <nav class="ob-wall-actions" aria-label="${o.approach}">${command('panel-prev',o.previous)}${command('panel-next',o.next)}</nav>
    <div data-ob-tile aria-busy="true"><p>${o.loading}</p></div>
    <div class="ob-wall-actions" aria-label="${o.sectionList}">${command('list-prev',o.previous)}<span data-ob-list-page></span>${command('list-next',o.next)}</div>
  </section>${link(ctx,'vault',o.vault)}`,{lead:o.wallGuide})
  const canvas=el(host,'canvas')
  const area=el(host,'.ob-wall-canvas')
  const scene=canvas.getContext('2d',{alpha:false})
  if (!scene) { area.hidden=true; el(host,'.ob-wall-actions').hidden=true }
  const sectorSelect=el(host,'[data-ob-sector]')
  const position=el(host,'[data-ob-position]')
  const list=el(host,'[data-ob-tile]')
  const lists=el(host,'[data-ob-list-page]')
  const stateOut=el(host,'[data-ob-found]')
  const locationFor=i=>({x:i%index.columns*panel.stepX,y:Math.floor(i/index.columns)*panel.stepY})
  const wallHeight=()=>Math.ceil(panels.length/index.columns)*panel.stepY
  const wallWidth=index.columns*panel.stepX
  const getScale=()=>base*zoom
  function screenToWall(point) {
    const scale=getScale()
    return {x:(point.x-box.width/2-offset.x)/scale+wallWidth/2,y:(point.y-box.height/2-offset.y)/scale+wallHeight()/2}
  }
  function centre(index) {
    const pos=locationFor(index)
    const scale=getScale()
    offset={x:(wallWidth/2-pos.x-panel.width/2)*scale,y:(wallHeight()/2-pos.y-panel.height/2)*scale}
  }
  function bound() {
    const scale=getScale()
    const x=wallWidth*scale/2 + box.width/3
    const y=wallHeight()*scale/2 + box.height/3
    offset.x=clamp(offset.x,-x,x)
    offset.y=clamp(offset.y,-y,y)
  }
  function persist() {
    objekt.putCursor({axis,sector:group?.id || null,part:group?focusIndex-group.start:0,x:offset.x,y:offset.y,zoom})
  }
  function requestPaint() {
    if (!scene || animation || signal.aborted || document.hidden || !onScreen || !box.width) return
    animation=requestAnimationFrame(paint)
  }
  function labelPanel(i) {
    return groups.find(g=>g.id===panels[i][0])
  }
  function refreshLayout(newAxis) {
    axis=newAxis
    groups=index.axes[axis]
    panels=index.panels[axis]
    group=null;focusIndex=0;zoom=1;offset={x:0,y:0};listPage=0
    sectorSelect.innerHTML=sheet(ctx,index,axis)
    fit()
    loadFocus()
    persist()
  }
  function setZoom(next,point) {
    const previous = point && screenToWall(point)
    zoom=clamp(next,1,zoomLimit)
    if (previous) {
      const scale=getScale()
      offset.x=point.x-box.width/2-(previous.x-wallWidth/2)*scale
      offset.y=point.y-box.height/2-(previous.y-wallHeight()/2)*scale
    }
    bound()
    requestPaint()
  }
  function focus(i,{move=false}={}) {
    focusIndex=clamp(i,0,panels.length-1)
    group=labelPanel(focusIndex)
    el(sectorSelect,'select').value=group.id
    listPage=0
    if (move && scene) {
      zoom=clamp(Math.min(box.width*.78/panel.width,box.height*.76/panel.height)/base,1,zoomLimit)
      centre(focusIndex)
    }
    loadFocus();requestPaint();persist()
  }
  function readTiles() {
    if (signal.aborted) return
    const targets=[...new Set([panels[focusIndex][2],...desired])]
    for(const key of targets) {
      if (pending.size>=(disabled?1:2)) break
      if (cache.has(key) || pending.has(key) || blocked.has(key)) continue
      pending.add(key)
      getTile(ctx,key).then(rows=>{
        if (signal.aborted) return
        cache.set(key,rows)
        while (cache.size>6) {
          const first=[...cache.keys()].find(x=>x!==panels[focusIndex][2])
          cache.delete(first)
        }
      }).catch(()=>{ blocked.add(key) }).finally(()=>{
        pending.delete(key)
        if (signal.aborted) return
        if (key===panels[focusIndex][2]) drawList()
        requestPaint()
        readTiles()
      })
    }
  }
  function loadFocus() {
    focusVersion++
    position.textContent=groupName(labelPanel(focusIndex),axis,ctx)+' · '+(focusIndex-labelPanel(focusIndex).start+1)+' / '+(labelPanel(focusIndex).end-labelPanel(focusIndex).start+1)
    drawList()
    readTiles()
  }
  function drawList() {
    const key=panels[focusIndex][2]
    const rows=cache.get(key)
    list.ariaBusy=String(!rows&&!blocked.has(key))
    list.innerHTML=rows ? `<ol class="ob-wall-items" start="${listPage*listingSize+1}">${rows.slice(listPage*listingSize,(listPage+1)*listingSize).map(item=>
      `<li>${frameLink(ctx,item[0]+'/'+item[1],item[2])}</li>`).join('')}</ol>` :
      blocked.has(key)?command('tile-retry',o.retry):`<p>${o.loading}</p>`
    lists.textContent=rows?`${listPage+1} / ${Math.ceil(rows.length/listingSize)}`:''
    el(host,'[data-ob=list-prev]').disabled=!rows||listPage===0
    el(host,'[data-ob=list-next]').disabled=!rows||(listPage+1)*listingSize>=rows.length
    el(host,'[data-ob=panel-prev]').disabled=focusIndex===0
    el(host,'[data-ob=panel-next]').disabled=focusIndex===panels.length-1
  }
  function paint() {
    animation=0
    if (!scene || document.hidden || !onScreen || signal.aborted) return
    const now=performance.now()
    const dpr=canvas.width/box.width
    const scale=getScale()
    scene.setTransform(dpr,0,0,dpr,0,0)
    scene.fillStyle='#191713'
    scene.fillRect(0,0,box.width,box.height)
    scene.translate(box.width/2+offset.x,box.height/2+offset.y)
    scene.scale(scale,scale)
    scene.translate(-wallWidth/2,-wallHeight()/2)
    const a=screenToWall({x:0,y:0}), b=screenToWall({x:box.width,y:box.height})
    const sizes=Object.fromEntries(groups.map(x=>[x.id,x]))
    const visible=[]
    const close=scale>=1.10
    for(let i=0;i<panels.length;i++){
      const {x,y}=locationFor(i)
      if(x+panel.width<a.x||x>b.x||y+panel.height<a.y||y>b.y)continue
      const [id,count,key]=panels[i]
      const focus=i===focusIndex
      const tint=sizes[id].colour
      scene.fillStyle=focus?'#c7ad7e':'#504333'
      scene.fillRect(x,y,panel.width,panel.height)
      scene.fillStyle=focus?'#272116':'#27211b'
      scene.fillRect(x+1,y+1,panel.width-2,panel.height-2)
      const cacheRows=cache.get(key)
      if (close&&visible.length<4) visible.push(key)
      if (scale>.48) {
        scene.font='7px system-ui'
        scene.fillStyle=focus?'#ffe8be':'#cfb891'
        scene.fillText(groupName(sizes[id],axis,ctx),x+7,y+14,panel.width-12)
      }
      if (cacheRows&&(close||focus)) {
        for(let j=0;j<count;j++){
          scene.fillStyle=colourFor(cacheRows[j])
          scene.fillRect(x+panel.left+j%panel.columns*panel.cellX,y+panel.top+Math.floor(j/panel.columns)*panel.cellY,5,6)
        }
      } else {
        scene.fillStyle=tint
        if (typeof Path2D==='function') {
          if (!placeholders.has(count)) {
            const path=new Path2D()
            for(let j=0;j<count;j++) path.rect(panel.left+j%panel.columns*panel.cellX,panel.top+Math.floor(j/panel.columns)*panel.cellY,5,6)
            placeholders.set(count,path)
          }
          scene.save();scene.translate(x,y);scene.fill(placeholders.get(count));scene.restore()
        } else {
          scene.beginPath()
          for(let j=0;j<count;j++)scene.rect(x+panel.left+j%panel.columns*panel.cellX,y+panel.top+Math.floor(j/panel.columns)*panel.cellY,5,6)
          scene.fill()
        }
      }
    }
    const newKey=visible.join(',')
    if (newKey!==workKey) {workKey=newKey;desired=visible;readTiles()}
    canvas.dataset.drawMs=(performance.now()-now).toFixed(2)
  }
  function fit() {
    if (!scene) return
    const rect=area.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    box={width:rect.width,height:rect.height}
    base=Math.min((box.width-18)/wallWidth,(box.height-18)/wallHeight())
    const density=Math.min(devicePixelRatio || 1,allowedQualities[objekt.data.quality] || 1.5)
    canvas.width=Math.round(box.width*density)
    canvas.height=Math.round(box.height*density)
    bound();requestPaint()
  }
  function hit(point) {
    const p=screenToWall(point)
    if(p.x<0 || p.y<0) return
    const column=Math.floor(p.x/panel.stepX), row=Math.floor(p.y/panel.stepY)
    const i=row*index.columns+column
    if(column>=index.columns||i>=panels.length)return
    const {x,y}=locationFor(i)
    if(p.x-x>panel.width||p.y-y>panel.height)return
    const cellX=Math.floor((p.x-x-panel.left)/panel.cellX),cellY=Math.floor((p.y-y-panel.top)/panel.cellY)
    const at=cellY*panel.columns+cellX
    const item=cache.get(panels[i][2])?.[at]
    if (i===focusIndex && getScale()>=1.10 && item && cellX>=0 && cellX<panel.columns && cellY>=0) ctx.go('objekt/frame/'+item[0]+'/'+item[1])
    else focus(i,{move:true})
  }
  if(scene) {
    const resizer=typeof ResizeObserver==='function'?new ResizeObserver(fit):null
    if(resizer)resizer.observe(area)
    else window.addEventListener('resize',fit,{signal})
    const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{
      onScreen=entry.isIntersecting
      if(onScreen)requestPaint()
      else {cancelAnimationFrame(animation);animation=0}
    }):null
    visibility?.observe(area)
    signal.addEventListener('abort',()=>{resizer?.disconnect();visibility?.disconnect();cancelAnimationFrame(animation)}, {once:true})
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){cancelAnimationFrame(animation);animation=0}
      else requestPaint()
    },{signal})
    function point(e) { return {x:e.clientX-canvas.getBoundingClientRect().left,y:e.clientY-canvas.getBoundingClientRect().top} }
    function pinchPair() {
      const [a,b]=[...pointer.values()]
      return {distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),at:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
    }
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0 || pointer.size>=2)return
      const pt=point(e)
      pointer.set(e.pointerId,pt)
      canvas.setPointerCapture(e.pointerId)
      if(pointer.size===2){pinch=pinchPair();pointerStart=null}
      else pointerStart=pt
    },{signal})
    canvas.addEventListener('pointermove',e=>{
      if(!pointer.has(e.pointerId)) return
      const old=pointer.get(e.pointerId),pt=point(e)
      pointer.set(e.pointerId,pt)
      if(pointer.size===2) {
        const now=pinchPair()
        if(pinch) setZoom(zoom*now.distance/pinch.distance,now.at)
        pinch=now
      } else {
        offset.x+=pt.x-old.x;offset.y+=pt.y-old.y
        bound();requestPaint()
      }
    },{signal})
    function end(e) {
      if(!pointer.has(e.pointerId))return
      const pt=point(e)
      if(e.type==='pointerup' && pointer.size===1 && pointerStart && Math.hypot(pt.x-pointerStart.x,pt.y-pointerStart.y)<7) hit(pt)
      pointer.delete(e.pointerId)
      if(!pointer.size){pointerStart=null;pinch=null;persist()}
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,end,{signal})
    canvas.addEventListener('wheel',e=>{
      if(!e.ctrlKey&&!e.metaKey) return
      e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY/260),point(e));persist()
    },{signal,passive:false})
    fit()
    if(direct&&group)focus(focusIndex,{move:true})
  }
  el(host,'select[name=axis]').addEventListener('change',e=>refreshLayout(e.target.value),{signal})
  host.addEventListener('click',e=>{
    const action=e.target.closest('[data-ob]')?.dataset.ob
    if(!action)return
    if(action==='approach') {
      const chosen=groups.find(x=>x.id===el(sectorSelect,'select').value)
      if(chosen)focus(chosen.start,{move:true})
    } else if(action==='reset') {
      zoom=1;offset={x:0,y:0};requestPaint();persist()
    } else if(action==='in'||action==='out') {
      setZoom(zoom*(action==='in'?1.4:1/1.4));persist()
    } else if(['up','down','left','right'].includes(action)) {
      const movement={left:[1,0],right:[-1,0],up:[0,1],down:[0,-1]}[action]
      offset.x+=movement[0]*box.width*.23;offset.y+=movement[1]*box.height*.23
      bound();requestPaint();persist()
    } else if(action==='panel-prev'||action==='panel-next')focus(focusIndex+(action==='panel-next'?1:-1),{move:true})
    else if(action==='list-prev'||action==='list-next'){ listPage+=action==='list-next'?1:-1;drawList() }
    else if(action==='tile-retry'){blocked.delete(panels[focusIndex][2]);readTiles();drawList()}
  },{signal})
  let jumpRun=0
  el(host,'form').addEventListener('submit',async e=>{
    e.preventDefault()
    const needle=e.target.elements.code.value.trim().toLowerCase().replace(/\s+/g,'-')
    if(!needle) return
    const run=++jumpRun
    const place=focusVersion
    try {
      const {jumpLocation}=await import('./jump.js')
      const match=await jumpLocation(ctx,axis,needle)
      if (signal.aborted || run!==jumpRun || place!==focusVersion) return
      if(!match){stateOut.textContent=o.missing;return}
      focus(match.index,{move:true})
      stateOut.innerHTML=frameLink(ctx,match.ref,o.open+' · '+match.code)
    } catch {
      if (!signal.aborted && run===jumpRun) stateOut.textContent=o.failed
    }
  },{signal})
  loadFocus()
  if (!scene) requestPaint()
}
