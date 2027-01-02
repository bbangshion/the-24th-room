import {useLayoutEffect} from 'react'
import './folio210.css'

// Align only this rail. Using scrollIntoView here would also jump the whole page.
export function useSectionRail210(active?:string){
 useLayoutEffect(()=>{
  const rail=document.querySelector<HTMLElement>('main .wrap.page>.tabs')
  if(!rail)return
  const edges=()=>{
   rail.toggleAttribute('data-more-left',rail.scrollLeft>2)
   rail.toggleAttribute('data-more-right',rail.scrollWidth-rail.clientWidth-rail.scrollLeft>2)
  }
  const reveal=()=>{
   const item=rail.querySelector<HTMLElement>('[aria-current="page"],[aria-pressed="true"]')
   if(item&&rail.scrollWidth>rail.clientWidth){
    const r=rail.getBoundingClientRect(),b=item.getBoundingClientRect()
    if(b.left<r.left+12||b.right>r.right-12)rail.scrollLeft+=b.left-r.left-(r.width-b.width)/2
   }
   edges()
  }
  const frame=requestAnimationFrame(reveal)
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(reveal):undefined
  resize?.observe(rail)
  rail.addEventListener('scroll',edges,{passive:true})
  return ()=>{cancelAnimationFrame(frame);resize?.disconnect();rail.removeEventListener('scroll',edges)}
 },[active])
}
