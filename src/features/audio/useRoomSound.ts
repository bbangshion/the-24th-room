import { useEffect, useRef, useState } from 'react'
import { level, readMix, saveMix } from './mixState'
import type { MixChannel } from './mixState'
import type { Soundscape } from './soundscape'

type Session = {context:AudioContext; signal:AbortController; graph?:Soundscape; busy:boolean; pendingStamp?:number}
function activation(context:AudioContext, signal:AbortSignal) {
  return new Promise<void>((resolve,reject)=>{
    const dispose=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort)}
    const abort=()=>{dispose();reject(signal.reason)}
    const timer=setTimeout(()=>{dispose();reject(new Error('Audio activation timed out'))},2300)
    signal.addEventListener('abort',abort,{once:true})
    context.resume().then(()=>{dispose();resolve()},error=>{dispose();reject(error)})
  })
}
function release(session:Session) {
  session.signal.abort()
  if (session.graph) session.graph.dispose()
  else void session.context.close().catch(()=>undefined)
}
function newContext(){
  const Audio = window.AudioContext ?? (window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext
  if (!Audio) throw new Error('AudioContext unavailable')
  return new Audio()
}

export function useRoomSound(room:number) {
  const [mix,setLevels]=useState(readMix)
  const [volume,setLevel]=useState(.46)
  const [playing,setPlaying]=useState(false)
  const [pending,setPending]=useState(false)
  const [error,setError]=useState(false)
  const current=useRef<Session|null>(null)
  const latest=useRef({mix,volume,room})
  useEffect(()=>{
    latest.current.room=room
    current.current?.graph?.setRoom(room)
  },[room])
  useEffect(()=>()=>{
    const session=current.current
    current.current=null
    if(session) release(session)
  },[])
  useEffect(()=>{
    const timer=setTimeout(()=>saveMix(mix),140)
    return ()=>clearTimeout(timer)
  },[mix])
  function setMix(channel:MixChannel,value:number){
    if(!Number.isFinite(value)) return
    const next={...latest.current.mix,[channel]:level(value)}
    latest.current.mix=next
    current.current?.graph?.setMix(next)
    setLevels(next)
  }
  function setVolume(value:number){
    if(!Number.isFinite(value)) return
    const next=level(value)
    latest.current.volume=next
    current.current?.graph?.setVolume(next)
    setLevel(next)
  }
  function stop(){
    const session=current.current
    current.current=null
    if(session) release(session)
    setPlaying(false)
    setPending(false)
  }
  async function toggle(){
    if(current.current?.busy) return
    if(current.current?.graph?.enabled) {
      current.current.graph.pause()
      setPlaying(false)
      return
    }
    let session:Session
    try {
      session=current.current??={context:newContext(),signal:new AbortController(),busy:false}
    } catch {
      setError(true)
      return
    }
    session.busy=true
    setPending(true)
    setError(false)
    try {
      const request=activation(session.context,session.signal.signal)
      if(!session.graph){
        const [,module]=await Promise.all([request,import('./soundscape')])
        if (current.current!==session) return
        session.graph=module.createSoundscape(session.context)
        session.graph.setRoom(latest.current.room)
        session.graph.setMix(latest.current.mix)
        session.graph.setVolume(latest.current.volume)
      } else await request
      if (current.current===session) {
        const started=session.graph.play()
        if(started && session.pendingStamp!==undefined)session.graph.playStamp(session.pendingStamp)
        session.pendingStamp=undefined
        setPlaying(started)
      }
    } catch {
      if (current.current!==session) return
      stop()
      setError(true)
    } finally {
      if (current.current===session) { session.busy=false;setPending(false) }
    }
  }
  function playStamp(index:number){
    const session=current.current
    if(!session || document.hidden)return
    if(session.busy){session.pendingStamp=index;return}
    if(!session.graph?.enabled)return
    if(session.context.state==='running'){session.graph.playStamp(index);return}
    void session.context.resume().then(()=>{
      if(current.current!==session || !session.graph?.enabled || document.hidden)return
      if(session.graph.play())session.graph.playStamp(index)
    }).catch(()=>undefined)
  }
  return {mix,volume,playing,pending,error,analyser:current.current?.graph?.analyser,
    setMix,setVolume,toggle,stop,playStamp}
}
