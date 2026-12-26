import { useEffect } from 'react'
import type { RefObject } from 'react'

const selector = [
  '[data-reveal]', '.section-heading', '.page-heading', '.activity-line', '.media-card',
  '.member-card', '.plan-wing', '.stat-panel', '.count-card', '.search-results .result-row',
  '.dimension-list article', '.release-row', '.schedule-list .activity-line',
].join(',')

export function useScrollReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const content = root.current
    if (!content || typeof window.IntersectionObserver !== 'function') return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let mutations: MutationObserver | undefined
    let intersections: IntersectionObserver | undefined
    const pending = new Set<HTMLElement>()

    function show(node: HTMLElement, delay = 0) {
      intersections?.unobserve(node)
      pending.delete(node)
      node.style.setProperty('--reveal-delay',`${delay}ms`)
      node.dataset.revealState = 'shown'
    }
    function scan(roots:Element[]) {
      // Read all positions before changing any reveal attributes. Otherwise each
      // new card can force layout for every following sibling in a large grid.
      const targets=new Set<HTMLElement>()
      for(const node of roots){
        if (!node.isConnected) continue
        if (node instanceof HTMLElement && node.matches(selector)) targets.add(node)
        node.querySelectorAll<HTMLElement>(selector).forEach(item=>targets.add(item))
      }
      const below=window.innerHeight+12
      const next=Array.from(targets).filter(node=>!node.dataset.revealState &&
        !node.closest('dialog') && node.getBoundingClientRect().top>=below)
      for(const node of next){
        pending.add(node)
        node.dataset.revealState='armed'
        intersections?.observe(node)
      }
    }
    const onFocus = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return
      let node = event.target.closest<HTMLElement>('[data-reveal-state="armed"]')
      while (node) {
        show(node)
        node = node.parentElement?.closest<HTMLElement>('[data-reveal-state="armed"]') ?? null
      }
    }
    function stop() {
      intersections?.disconnect()
      mutations?.disconnect()
      content!.removeEventListener('focusin',onFocus)
      pending.forEach(node => { delete node.dataset.revealState })
      pending.clear()
    }
    function start() {
      stop()
      if (preference.matches) return
      intersections = new IntersectionObserver(entries => {
        let step = 0
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target instanceof HTMLElement) show(entry.target, Math.min(step++ * 38,152))
        }
      }, { rootMargin:'0px 0px -12px 0px', threshold:0 })
      scan([content!])
      mutations = new MutationObserver(records => {
        const added:Element[]=[]
        for (const record of records) {
          record.addedNodes.forEach(node => { if (node instanceof Element) added.push(node) })
        }
        if(added.length)scan(added)
        pending.forEach(node => {
          if (!node.isConnected) {
            intersections?.unobserve(node)
            pending.delete(node)
          }
        })
      })
      mutations.observe(content!,{childList:true,subtree:true})
      content!.addEventListener('focusin',onFocus)
    }
    preference.addEventListener?.('change',start)
    start()
    return () => {
      stop()
      preference.removeEventListener?.('change',start)
    }
  },[root])
}
