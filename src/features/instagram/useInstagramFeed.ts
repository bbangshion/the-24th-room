import { useEffect, useSyncExternalStore } from 'react'
import { liveRoot, supabaseOrigin, validManifest } from '../../data/archiveLive'
import { pulseJson } from '../../data/pulseSources'
import { asset } from '../../data/DataSyncService'
import { instagramAccount, parseInstagram } from '../../data/instagramSchema.mjs'
import type { InstagramSnapshot } from '../../data/instagramSchema.mjs'
import archived from '../../../content/instagram-posts.json'

const base=asset('data/instagram.json')
type Status='idle'|'ready'|'retained'
const fallback:InstagramSnapshot=parseInstagram(archived) ?? {schema:1,account:instagramAccount,syncedAt:null,items:[]}
// Keep the archive projection apart from the Meta snapshot, even for a known shortcode.
export function alternateFrames(post:InstagramSnapshot['items'][number]){
  if(post.kind!=='carousel'||post.assets.length>1)return
  return fallback.items.find(p=>p.kind==='carousel' && p.id===post.id && p.day===post.day &&
    p.permalink===post.permalink && p.assets.length>post.assets.length)
}
let value:{feed:InstagramSnapshot;status:Status}={feed:fallback,status:'idle'}
let pending:Promise<void>|undefined
let requestedAt=0
let pages188:InstagramSnapshot|undefined, recent188:InstagramSnapshot|undefined
const listeners=new Set<()=>void>()
const subscribe=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener)}}
const read=()=>value

async function recentSocial188(signal:AbortSignal) {
  const read=(url:string,max:number)=>fetch(url,{signal,cache:'no-store',credentials:'omit',redirect:'error'})
    .then(r=>r.status===204?null:pulseJson(r,max))
  const info=await read(asset(liveRoot+'current.json'),96000)
  if (!validManifest(info)||!supabaseOrigin(info.pulseBase))return null
  const live=parseInstagram(await read(info.pulseBase+'/functions/v1/archive-pulse?view=instagram',420000),6)
  if (!live?.syncedAt||!live.items.length||!live.items.every(p=>p.source==='meta')||
      Date.parse(live.syncedAt)>Date.now()+60000||Date.now()-Date.parse(live.syncedAt)>1800000)return null
  return live
}

function refresh(force=false) {
  if (document.hidden || navigator.onLine===false || pending || !force && Date.now()-requestedAt<55000) return
  requestedAt=Date.now()
  const controller=new AbortController()
  const timer=window.setTimeout(()=>controller.abort(),8000)
  const signal=controller.signal
  const disk=fetch(base,{signal,cache:'no-cache',credentials:'omit',redirect:'error'})
    .then(r=>pulseJson(r,1600000)).then(r=>parseInstagram(r)).catch(()=>null)
  // Render each valid source as it arrives. Never replace a richer carousel
  // with an empty or preview-only reading during a Meta delay.
  let received=false
  function publish(feed:InstagramSnapshot|null,overlay:boolean){
    if(!feed)return
    const source=overlay?recent188:pages188
    if((source?.syncedAt??'')>(feed.syncedAt??''))return
    if(overlay)recent188=feed
    else pages188=feed
    const main=recent188&&(recent188.syncedAt??'')>(pages188?.syncedAt??'')?recent188:pages188
    if(!main)return
    const rows=new Map(pages188?.items.map(row=>[row.id,row]))
    for(const row of main.items){
      const before=rows.get(row.id)
      rows.set(row.id,before&&row.kind===before.kind&&before.assets.length>row.assets.length?{...row,assets:before.assets}:row)
    }
    const items=Array.from(rows.values()).sort((a,b)=>(b.timestamp??b.day).localeCompare(a.timestamp??a.day)).slice(0,48)
    received=received||feed===main
    value={feed:{...main,items},status:received?'ready':'retained'}
    listeners.forEach(listener=>listener())
  }
  pending=Promise.allSettled([
    disk.then(data=>publish(data,false)),
    recentSocial188(signal).then(data=>publish(data,true))
  ]).then(()=>{
    if(!received){value={feed:value.feed,status:'retained'};listeners.forEach(listener=>listener())}
  }).finally(()=>{clearTimeout(timer);pending=undefined})
}

export function useInstagramFeed(enabled=true) {
  const current=useSyncExternalStore(subscribe,read,read)
  useEffect(()=>{
    if (!enabled) return
    const reopen=()=>refresh()
    const online=()=>refresh(true)
    reopen()
    const interval=window.setInterval(reopen,60_000)
    document.addEventListener('visibilitychange',online)
    window.addEventListener('online',online)
    return ()=>{
      clearInterval(interval)
      document.removeEventListener('visibilitychange',online)
      window.removeEventListener('online',online)
    }
  },[enabled])
  return current
}
