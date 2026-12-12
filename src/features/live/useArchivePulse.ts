import { useEffect, useState } from 'react'
import { pulseLimit, pulsePath, validPulse } from '../../data/archivePulse'
import type { PulseSnapshot } from '../../data/archivePulse'
import { supabaseOrigin } from '../../data/archiveLive'
import { pulseJson } from '../../data/pulseSources'

interface Reading {
  readonly origin: string
  readonly snapshot: PulseSnapshot
}

export function useArchivePulse(origin: string | undefined) {
  const [reading,setReading] = useState<Reading|null>(null)
  useEffect(()=>{
    if (!origin) return
    const url = new URL(supabaseOrigin(origin) ? '/functions/v1/archive-pulse' : pulsePath, origin)
    let request: AbortController|undefined
    let stopped = false
    async function refresh() {
      if (stopped || request || document.hidden) return
      const controller = new AbortController()
      request = controller
      const timeout = setTimeout(()=>controller.abort(),6000)
      try {
        const response = await fetch(url,{signal:controller.signal,credentials:'omit',redirect:'error'})
        const next = await pulseJson(response,pulseLimit)
        if (!validPulse(next) || stopped || controller.signal.aborted) return
        setReading({origin:origin!,snapshot:next})
      } catch { /* Keep the last observed snapshot through a brief outage. */ }
      finally {
        clearTimeout(timeout)
        if (request===controller) request=undefined
      }
    }
    function visibility() {
      if (document.hidden) request?.abort()
      else void refresh()
    }
    void refresh()
    const timer = window.setInterval(()=>void refresh(),30_000)
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('online',visibility)
    return ()=>{
      stopped=true
      window.clearInterval(timer)
      request?.abort()
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('online',visibility)
    }
  },[origin])
  return reading?.origin===origin?reading?.snapshot??null:null
}
