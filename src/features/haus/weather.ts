import {seoulSun} from './solar176'
import { useEffect, useState } from 'react'
import { forecast,parseSky,type Sky } from './seoulSky'
import { rainBed } from './foley'

export const times = { auto: '서울 현재', dawn: '아침', day: '낮', dusk: '노을', night: '밤' }
export type Light = Exclude<keyof typeof times, 'auto'>
function seoulTime(){return seoulSun(Date.now())}
// Manual scenes last for this visit only. Never override the calendar or daily claims.
export function useWeather(sound: boolean, panel: string, room: string) {
  const [sunlight, tick] = useState(seoulTime)
  const clock=sunlight.light
  const [mode, choose] = useState<keyof typeof times>('auto')
  const [manual,setManual]=useState(false)
  const [linked,toggle]=useState(()=>{try{return localStorage.getItem('wav16.weather')==='seoul'}catch{return false}})
  const [sky,setSky]=useState<Sky>()
  const [failed,fail]=useState(false)
  function follow(on:boolean){
    toggle(on);fail(false);if(!on)setSky(undefined)
    if(on)choose('auto')
    try{if(on)localStorage.setItem('wav16.weather','seoul');else localStorage.removeItem('wav16.weather')}catch{/* session only */}
  }
  const setRain=(on:boolean)=>{follow(false);setManual(on)}
  useEffect(()=>{
    if(!linked)return
    const ctrl=new AbortController()
    let next=0,working=false
    const update=async()=>{
      if(document.hidden||working||Date.now()<next)return
      working=true
      const deadline=window.setTimeout(()=>stop.abort(),6800)
      const stop=new AbortController()
      const abort=()=>stop.abort()
      ctrl.signal.addEventListener('abort',abort)
      try{
        const response=await fetch(forecast,{signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
        const sky=response.ok?parseSky(await response.json()):undefined
        if(!sky)throw Error('Forecast')
        if(!ctrl.signal.aborted){setSky(sky);fail(false)}
      }catch{if(!ctrl.signal.aborted){setSky(undefined);fail(true)}}
      finally{window.clearTimeout(deadline);ctrl.signal.removeEventListener('abort',abort);working=false;next=Date.now()+900000}
    }
    void update()
    const id=window.setInterval(update,60000)
    document.addEventListener('visibilitychange',update)
    return ()=>{ctrl.abort();window.clearInterval(id);document.removeEventListener('visibilitychange',update)}
  },[linked])
  const rain=linked&&sky?sky.wet:manual
  const local=linked&&sky&&!sky.day&&clock==='day'?'dusk':linked&&sky&&sky.day&&clock==='night'?'dawn':clock
  const light = mode === 'auto' ? local : mode
  const day = light === 'dawn' || light === 'day'
  useEffect(() => {
    const refresh = () => {
      if(document.hidden)return
      const next=seoulTime()
      tick(before=>before.minute===next.minute&&before.rise===next.rise&&before.set===next.set?before:next)
    }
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
  return { sunlight,mode, choose, rain, setRain, light, day,linked,follow,sky,failed }
}
