import { useEffect, useState } from 'react'
import { rainBed } from './foley'

export const times = { auto: '서울 현재', dawn: '아침', day: '낮', dusk: '노을', night: '밤' }
export type Light = Exclude<keyof typeof times, 'auto'>
function seoulTime(): Light {
  const hour = new Date(Date.now() + 9 * 3600000).getUTCHours()
  return hour < 6 || hour >= 19 ? 'night' : hour < 9 ? 'dawn' : hour < 17 ? 'day' : 'dusk'
}
// Manual scenes last for this visit only. Never override the calendar or daily claims.
export function useWeather(sound: boolean, panel: string, room: string) {
  const [clock, tick] = useState(seoulTime)
  const [mode, choose] = useState<keyof typeof times>('auto')
  const [rain, setRain] = useState(false)
  const light = mode === 'auto' ? clock : mode
  const day = light === 'dawn' || light === 'day'
  useEffect(() => {
    const refresh = () => tick(seoulTime())
    const id = window.setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  useEffect(() => {
    if (!rain || !sound || panel === 'tv' || panel === 'arena') return
    const adjust = () => rainBed(document.hidden ? 0 : panel === 'seoul' ? 1 : room === 'hall' ? 0.14 : 0.36)
    adjust()
    document.addEventListener('visibilitychange', adjust)
    return () => {
      document.removeEventListener('visibilitychange', adjust)
      rainBed(0)
    }
  }, [sound, panel, room, rain])
  return { mode, choose, rain, setRain, light, day }
}
