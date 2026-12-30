import { useEffect, useState } from 'react'
import { currentPortrait } from '../../data/currentPortrait'
import { asset } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import installed from '../exhibition/installed.json'
import { shots } from './looks'
import { fileFor } from './model'

type Masters = ReadonlySet<string>
const empty: Masters = new Set()
const folder = 'media/wav-weekly/'
let index: Promise<Masters> | undefined
async function fetchIndex():Promise<Masters> {
  const abort=new AbortController()
  const timer=setTimeout(()=>abort.abort(),5500)
  try {
    const r=await fetch(asset(folder+'catalog.json'),{cache:'no-cache',signal:abort.signal})
    if(!r.ok) return empty
    const keys:unknown=await r.json()
    return Array.isArray(keys)&&keys.length<=140 ? new Set(keys.filter(k=>typeof k==='string')) : empty
  } catch { return empty }
  finally { clearTimeout(timer) }
}

export function useMasters(active=true) {
  const [ready, set]=useState<Masters>(empty)
  useEffect(()=>{
    if(!active)return
    let here=true
    if(!index) {
      index=fetchIndex()
      // A disconnected first visit should not pin a failed index for the session.
      void index.then(keys=>{if(!keys.size)index=undefined})
    }
    void index.then(keys=>{if(here)set(keys)})
    return ()=>{here=false}
  },[active])
  return ready
}

export function masterFor(key:string,available:Masters) {
  // Only known photo IDs from the edition itself can form a URL.
  if(available.has(key)&&/^(andless-s\d{2}-[1-3]|photo-[a-f0-9]+)$/.test(key)) return folder+key+'.jpg'
}

// Each fallback depicts the same frame, even when a master or derivative is missing.
export function pressShot(id:MemberId, pos:number, available:Masters=empty) {
  const local=shots.filter(p=>p.members[0]===id), shot=local[pos]
  if(shot) {
    const key=shot.id, master=masterFor(key,available), backup=shot.image!
    const src=shot.high?.startsWith('https://raw.githubusercontent.com/bbangshion/')
      ? 'media/wav-editions/'+key+'.webp' : master ? folder+key+'-m.webp' : backup
    return {key,src,full:master||src,backup}
  }
  if(pos===3&&!local.length) {
    const p=currentPortrait(id)
    const key=p.high.split('/').pop()!.replace('.webp','')
    const src=Object.hasOwn(installed,key)?'portraits/dec26/'+key+'-hd.webp':p.high
    return {key,src,full:src,backup:src===p.high?p.image:p.high}
  }
  const hd=fileFor(id).replace('-1-hd','-'+(pos%3+1)+'-hd')
  const key=hd.split('/').pop()!.replace('-hd.webp',''), full=masterFor(key,available)||hd
  const src=id==='S12'?full:hd
  return {key,src,full,backup:src===hd?hd.replace('-hd.webp','-m.webp'):hd}
}

