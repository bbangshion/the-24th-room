import { isOriginalReference } from './media-url.js'
import { escape } from '../exhibition/shared.js'

export function artworkImage(url,side,alt,fallback,message='') {
  if (!isOriginalReference(url,side)) return fallback
  const status=message?`<span class="ob-image-status" role="status" hidden>${escape(message)}</span>`:''
  return `<span class="ob-image-view">
    ${fallback}
    <img data-ob-image="${escape(url)}" decoding="async" alt="${escape(alt)}">
    ${status}</span>`
}

export function observeArtworkImages(host, signal, limit=2) {
  if (signal.aborted) return
  const images=new Set()
  const queue=new Set()
  const active=new Map()

  function load(img) {
    const view=img.parentElement
    const controller=new AbortController()
    const {signal:events}=controller
    const timeout=setTimeout(()=>finish(false),12_000)
    function release() {
      clearTimeout(timeout)
      controller.abort()
      active.delete(img)
    }
    function finish(ready) {
      release()
      if (ready) view.dataset.imageState='ready'
      else {
        img.hidden=true
        img.removeAttribute('src')
        view.dataset.imageState='unavailable'
        const status=view.querySelector('.ob-image-status')
        if (status) status.hidden=false
      }
      drain()
    }
    img.addEventListener('load',()=>finish(img.naturalWidth>0),{once:true,signal:events})
    img.addEventListener('error',()=>finish(false),{once:true,signal:events})
    active.set(img,()=>{
      release()
      img.removeAttribute('src')
    })
    img.src=img.dataset.obImage
  }

  function drain() {
    for (const img of queue) {
      if (signal.aborted || active.size>=limit) return
      queue.delete(img)
      if (!host.contains(img) || img.closest('[hidden]')) continue
      load(img)
    }
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!images.has(target)) continue
      if (isIntersecting) {
        if (!target.hasAttribute('src') && !target.hidden) queue.add(target)
      } else {
        queue.delete(target)
        // A framed detail keeps its loaded faces for immediate switching.
        if (target.closest('[data-ob-panel]')) continue
        active.get(target)?.()
        if (target.hasAttribute('src')) {
          target.removeAttribute('src')
          delete target.parentElement.dataset.imageState
        }
      }
    }
    drain()
  },{rootMargin:'100px 0px'}):null

  function scan() {
    for (const img of images) {
      if (host.contains(img)) continue
      observer?.unobserve(img)
      queue.delete(img)
      active.get(img)?.()
      images.delete(img)
    }
    for (const img of host.querySelectorAll('img[data-ob-image]')) {
      if (images.has(img)) {
        // Older browsers without IntersectionObserver can still open an initially hidden face.
        if (!observer && !img.closest('[hidden]') && !img.hasAttribute('src') && !img.hidden) queue.add(img)
        continue
      }
      images.add(img)
      if (observer) observer.observe(img)
      else if (!img.closest('[hidden]')) queue.add(img)
    }
    drain()
  }
  const mutations=new MutationObserver(scan)
  mutations.observe(host,{childList:true,subtree:true,...(!observer?{attributes:true,attributeFilter:['hidden']}:{})})
  signal.addEventListener('abort',()=>{
    mutations.disconnect()
    observer?.disconnect()
    queue.clear()
    for(const cancel of active.values()) cancel()
    images.clear()
  },{once:true})
  scan()
}
