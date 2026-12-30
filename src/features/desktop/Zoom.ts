import {useEffect,useRef,useState} from 'react'
export function useZoom(id:string){
 const frame=useRef<HTMLDivElement>(null)
 const [zoom,set]=useState(1)
 useEffect(()=>{
  const el=frame.current
  set(1)
  if(!el)return
  let z=1, x=0, y=0, drag: {id:number;x:number;y:number}|undefined
  const paint=()=>{
   const clip=(n:number,w:number)=>Math.max(-w*(z-1)/2,Math.min(w*(z-1)/2,n))
   x=clip(x,el.clientWidth);y=clip(y,el.clientHeight)
   el.style.setProperty('--zoom17','translate('+x+'px,'+y+'px) scale('+z+')')
   el.style.cursor=z>1?'grab':'zoom-in'
   set(z)
  }
  function go(next:number,e:MouseEvent){
   const r=el!.getBoundingClientRect(),n=Math.min(5,Math.max(1,next))
   x=x*n/z+(e.clientX-r.left-r.width/2)*(1-n/z)
   y=y*n/z+(e.clientY-r.top-r.height/2)*(1-n/z)
   z=n;paint()
  }
  const controller=new AbortController(),opt={signal:controller.signal}
  el.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.metaKey||!matchMedia('(pointer:fine)').matches||(z===1&&e.deltaY>0))return
   e.preventDefault();go(z*(e.deltaY>0?1/1.2:1.2),e)
  },{...opt,passive:false})
  el.addEventListener('dblclick',e=>go(z>1?1:2,e),opt)
  el.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button===0&&z>1){e.preventDefault();drag={id:e.pointerId,x:e.clientX-x,y:e.clientY-y};el.setPointerCapture(e.pointerId)}
  },opt)
  el.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){x=e.clientX-drag.x;y=e.clientY-drag.y;paint()}},opt)
  el.addEventListener('lostpointercapture',()=>{drag=undefined},opt)
  el.addEventListener('wav:reset',()=>{z=1;paint()},opt)
  paint()
  return ()=>controller.abort()
 },[id])
 return {frame,zoom,reset:()=>frame.current?.dispatchEvent(new Event('wav:reset'))}
}
