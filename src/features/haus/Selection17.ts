import {useMemo,useSyncExternalStore,useEffect} from 'react'
import {read} from '../os/common'
import {useRoll} from '../records/roll'
import {DataSyncService,media} from '../../data/DataSyncService'
import {records,recordCover} from './collection'
import type {Photo} from '../../data/model'

// Keep the WebGL layer stable as the user edits. Commit the display when the sheet closes.
export function useSelection17(room:string,editing:boolean){
 const {archive}=DataSyncService
 const {photos}=useSyncExternalStore(archive.subscribe,archive.get).value
 const {local}=useRoll()
 const ids=useMemo(()=>{
  const raw=room==='atelier'?read<string[]>('prints17',[]):room==='storage'?read<string[]>('sleeves17',[]):[]
  return Array.isArray(raw)?raw.filter((v):v is string=>typeof v==='string').slice(0,6):[]
 },[room,editing])
 useEffect(()=>{if(room==='atelier'&&ids.length)void archive.refresh()},[room,ids,archive])
 return useMemo(()=>{
  if(room==='storage'&&ids.length){
   const albums=records.slice().reverse()
   return [...new Set([...ids.filter(id=>albums.some(r=>r.id===id)),...albums.map(r=>r.id)])].slice(0,6).map(id=>recordCover(id))
  }
  if(room==='atelier')return ids.slice(0,3).map(id=>{
   const p=local.find(r=>r.id===id)||photos.find(r=>r.id===id)
   return p&&!p.unavailable?media(p.image):undefined
  })
  return []
 },[room,ids,local,photos])
}
export function uniquePhotos(local:Photo[],archive:Photo[]){
 const items=new Map<string,Photo>()
 for(const photo of [...local,...archive])if(photo.image&&!photo.unavailable&&!items.has(photo.id))items.set(photo.id,photo)
 return items
}
