import { relatedNodes, tick } from './physics'
import type { Graph, Node, Point } from './physics'

export interface MapView {
  focus(id:string, label:string):void
  zoom(factor:number):void
  reset():void
  colors(light:boolean):void
  destroy():void
}
const clamp = (value:number,min:number,max:number) => Math.min(max,Math.max(min,value))
const radial = (ctx:CanvasRenderingContext2D, radius:number) => {ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill()}

export function bindNetwork(canvas:HTMLCanvasElement,graph:Graph,pick:(id:string)=>void,labelOf:(node:Node)=>string):MapView|null {
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  let width=0,height=0,pixelRatio=1,frame=0,cooldown=0
  const camera={x:0,y:0,scale:1}
  let fit=1
  let focused='',focusLabel='',light=false
  let visible=new Set<string>()
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)')
  const fingers=new Map<number,Point>()
  let grip:{id:number;node?:Node;start:Point;last:Point;travel:number}|undefined
  let pinch:{center:Point;span:number}|undefined
  const scale=()=>camera.scale*fit
  const world=(p:Point)=>({x:(p.x-width/2-camera.x)/scale(),y:(p.y-height/2-camera.y)/scale()})
  function zoom(factor:number,point:Point={x:width/2,y:height/2}) {
    const target=world(point)
    camera.scale=clamp(camera.scale*factor,.55,4.2)
    camera.x=point.x-width/2-target.x*scale()
    camera.y=point.y-height/2-target.y*scale()
    drawNext()
  }
  function reset() {camera.x=0;camera.y=0;camera.scale=1;drawNext()}
  function size() {
    const box=canvas.getBoundingClientRect()
    width=box.width;height=box.height;pixelRatio=Math.min(2,window.devicePixelRatio||1)
    fit=Math.max(.35,Math.min(width/850,height/570))
    canvas.width=Math.round(width*pixelRatio)
    canvas.height=Math.round(height*pixelRatio)
    drawNext()
  }
  function render() {
    if(!ctx || !width || !height)return
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0)
    ctx.fillStyle=light?'#eee7db':'#171719'
    ctx.fillRect(0,0,width,height)
    ctx.strokeStyle=light?'#d9d0c3':'#2c292a'
    ctx.lineWidth=.5
    ctx.beginPath()
    for(let x=18;x<width;x+=38){ctx.moveTo(x,0);ctx.lineTo(x,height)}
    for(let y=18;y<height;y+=38){ctx.moveTo(0,y);ctx.lineTo(width,y)}
    ctx.stroke()
    ctx.translate(width/2+camera.x,height/2+camera.y)
    const zoomScale=scale()
    ctx.scale(zoomScale,zoomScale)
    for(const edge of graph.edges) {
      const primary=focused===edge.a.id || focused===edge.b.id
      const active=primary || (visible.has(edge.a.id) && visible.has(edge.b.id))
      if (focused && !active) continue
      ctx.globalAlpha=primary ? .82 : focused ? .45 : .35
      ctx.strokeStyle=primary?edge.a.color:light?'#735e51':'#69554a'
      ctx.lineWidth=(primary?1.5:.64)/zoomScale
      ctx.beginPath();ctx.moveTo(edge.a.x,edge.a.y);ctx.lineTo(edge.b.x,edge.b.y);ctx.stroke()
    }
    for(const node of graph.nodes) {
      const active=!focused || visible.has(node.id)
      ctx.save()
      ctx.translate(node.x,node.y)
      ctx.globalAlpha=active?1:.34
      ctx.fillStyle=node.kind==='member'?node.color:light?'#6c5140':'#dfbda0'
      const radius=Math.max(node.radius,3/zoomScale)
      if(node.kind==='member') radial(ctx,radius)
      else ctx.fillRect(-radius*.74,-radius*.74,radius*1.48,radius*1.48)
      if(node.id===focused) {
        ctx.strokeStyle=light?'#241910':'#f5f2eb'
        ctx.lineWidth=1.2/zoomScale
        ctx.beginPath();ctx.arc(0,0,radius+4/zoomScale,0,Math.PI*2);ctx.stroke()
      }
      if(node.kind==='member' || camera.scale>1.5 || (focused&&active)) {
        const value=node.id===focused ? focusLabel : node.kind==='member' && camera.scale<1.3 ? node.id : labelOf(node)
        const fontSize=(node.id===focused?13:10)/zoomScale
        ctx.font=`600 ${fontSize}px ArchiveSansJP, ArchiveSans, sans-serif`
        ctx.textBaseline='middle'
        const x=radius+5/zoomScale
        ctx.lineWidth=3/zoomScale
        ctx.strokeStyle=light?'#eee7db':'#171719'
        ctx.strokeText(value,x,0)
        ctx.fillStyle=light?'#2c2521':'#f4eee8'
        ctx.fillText(value,x,0)
      }
      ctx.restore()
    }
    ctx.globalAlpha=1
  }
  function step() {
    frame=0
    if(cooldown>0 && !preference.matches) {
      const energy=tick(graph,grip?.node)
      if(energy<.7)cooldown=0
      else cooldown--
    }
    render()
    if(cooldown>0 && !preference.matches) drawNext()
  }
  function drawNext(){if(!frame)frame=requestAnimationFrame(step)}
  const absolute=(event:PointerEvent|WheelEvent)=>{
    const rect=canvas.getBoundingClientRect()
    return {x:event.clientX-rect.left,y:event.clientY-rect.top}
  }
  const hit=(point:Point) => {
    const p=world(point)
    return graph.nodes.map(node=>({node,distance:Math.hypot(p.x-node.x,p.y-node.y)}))
      .filter(({node,distance})=>distance<Math.max(node.radius+2,13/scale()))
      .sort((a,b)=>a.distance-b.distance)[0]?.node
  }
  function sharedPoint() {
    const [first,second]=fingers.values()
    return {center:{x:(first.x+second.x)/2,y:(first.y+second.y)/2},span:Math.hypot(first.x-second.x,first.y-second.y)}
  }
  function down(event:PointerEvent) {
    if(event.button!==0 && event.pointerType==='mouse')return
    const p=absolute(event)
    fingers.set(event.pointerId,p)
    canvas.setPointerCapture(event.pointerId)
    if(fingers.size===1)grip={id:event.pointerId,node:hit(p),start:p,last:p,travel:0}
    if(fingers.size===2){pinch=sharedPoint();grip=undefined}
    canvas.dataset.dragging='true'
  }
  function move(event:PointerEvent) {
    const p=absolute(event)
    if(!fingers.has(event.pointerId)) {
      canvas.style.cursor=hit(p)?'pointer':'grab'
      return
    }
    fingers.set(event.pointerId,p)
    if(pinch&&fingers.size>=2) {
      const next=sharedPoint()
      const shift=world(pinch.center)
      camera.scale=clamp(camera.scale*next.span/Math.max(1,pinch.span),.55,4.2)
      camera.x=next.center.x-width/2-shift.x*scale()
      camera.y=next.center.y-height/2-shift.y*scale()
      pinch=next
    } else if(grip?.id===event.pointerId) {
      const travel=Math.hypot(p.x-grip.start.x,p.y-grip.start.y)
      grip.travel=Math.max(grip.travel,travel)
      if (grip.travel>4) {
        if(grip.node) {Object.assign(grip.node,world(p));grip.node.vx=grip.node.vy=0;cooldown=48}
        else {camera.x+=p.x-grip.last.x;camera.y+=p.y-grip.last.y}
      }
      grip.last=p
    }
    drawNext()
  }
  function up(event:PointerEvent) {
    if(event.type==='pointerup' && grip?.node && grip.id===event.pointerId && grip.travel<=4)pick(grip.node.id)
    fingers.delete(event.pointerId)
    if(fingers.size<2)pinch=undefined
    if(grip?.id===event.pointerId)grip=undefined
    if(!fingers.size)delete canvas.dataset.dragging
    drawNext()
  }
  const wheel=(event:WheelEvent)=>{
    event.preventDefault()
    zoom(Math.exp(-clamp(event.deltaY,-150,150)*.006),absolute(event))
  }
  for(let i=0;i<92;i++)tick(graph)
  const resize=new ResizeObserver(size)
  resize.observe(canvas)
  canvas.addEventListener('pointerdown',down)
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerup',up)
  canvas.addEventListener('pointercancel',up)
  canvas.addEventListener('wheel',wheel,{passive:false})
  size()
  return {
    focus(id,label){focused=id;focusLabel=label;visible=id?relatedNodes(graph,id):new Set();drawNext()},
    zoom,reset,colors(value){light=value;drawNext()},
    destroy(){
      if(frame)cancelAnimationFrame(frame)
      resize.disconnect()
      canvas.removeEventListener('pointerdown',down)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerup',up)
      canvas.removeEventListener('pointercancel',up)
      canvas.removeEventListener('wheel',wheel)
    },
  }
}
