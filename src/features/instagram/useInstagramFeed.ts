import { useEffect, useSyncExternalStore } from 'react'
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
const listeners=new Set<()=>void>()
const subscribe=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener)}}
const read=()=>value

function refresh(force=false) {
  if (document.hidden || pending || !force && Date.now()-requestedAt<90_000) return
  requestedAt=Date.now()
  const controller=new AbortController()
  const timer=window.setTimeout(()=>controller.abort(),8000)
  pending=fetch(base,{signal:controller.signal,cache:'no-cache'}).then(async response=>{
    if(!response.ok || Number(response.headers.get('content-length'))>1_600_000) throw new Error('Instagram snapshot request')
    const feed=parseInstagram(await response.json())
    if(!feed) throw new Error('Invalid Instagram snapshot')
    value={feed,status:'ready'}
  }).catch(()=>{value={feed:value.feed,status:'retained'}}).finally(()=>{
    clearTimeout(timer)
    pending=undefined
    listeners.forEach(listener=>listener())
  })
}

export function useInstagramFeed(enabled=true) {
  const current=useSyncExternalStore(subscribe,read,read)
  useEffect(()=>{
    if (!enabled) return
    const reopen=()=>refresh()
    const online=()=>refresh(true)
    reopen()
    const interval=window.setInterval(reopen,90_000)
    document.addEventListener('visibilitychange',reopen)
    window.addEventListener('online',online)
    return ()=>{
      clearInterval(interval)
      document.removeEventListener('visibilitychange',reopen)
      window.removeEventListener('online',online)
    }
  },[enabled])
  return current
}
