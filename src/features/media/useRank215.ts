import {useLayoutEffect,useRef} from 'react'

// Keep row identity through a rank exchange. Measure only when the order
// changes, not on clock or width ticks. A seek always settles immediately.
export function useRank215(order:string,now:number,playing:boolean){
 const ref=useRef<HTMLDivElement>(null)
 const top=useRef(new Map<string,number>())
 const before=useRef(0)
 const animation=useRef(new Map<HTMLElement,Animation>())
 const last=useRef('')
 useLayoutEffect(()=>{
  const list=ref.current
  const previous=before.current
  before.current=now
  const reset=!playing||now<previous||now-previous>600
  const running=animation.current
  if(reset&&running.size){
   running.forEach(anim=>anim.cancel());running.clear()
  }
  if(!list){last.current='';top.current.clear();return}
  if(last.current===order)return
  const allow=!reset&&last.current!==''&&typeof list.animate==='function'&&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.hidden
  last.current=order
  const positions=new Map<string,number>()
  const moves=Array.from(list.children).map(child=>{
   const node=child as HTMLElement,key=node.dataset.member!
   const y=node.offsetTop,old=top.current.get(key)
   positions.set(key,y)
   const offset=running.has(node)?new DOMMatrixReadOnly(getComputedStyle(node).transform==='none'?undefined:getComputedStyle(node).transform).m42:0
   return {node,dy:old===undefined?0:old-y+offset,enter:old===undefined}
  })
  top.current=positions
  running.forEach(anim=>anim.cancel());running.clear()
  if(!allow)return
  for(const {node,dy,enter} of moves){
   if(!enter&&Math.abs(dy)<1)continue
   const frames=enter?[{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}]:
    [{transform:'translateY('+dy+'px)'},{transform:'none'}]
   const anim=node.animate(frames,{duration:enter?145:240,easing:'cubic-bezier(.2,.68,.28,1)'})
   running.set(node,anim)
   anim.onfinish=()=>{if(running.get(node)===anim)running.delete(node)}
  }
 },[order,now,playing])
 useLayoutEffect(()=>()=>{animation.current.forEach(anim=>anim.cancel());animation.current.clear()},[])
 return ref
}
