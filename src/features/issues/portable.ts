import {current18,parse18,keys18,restore18,merge18} from './keeps18'
import { exportWav, validateBackup, restoreWav, storageKey, wavWriteFailed, rereadWav, type WavState } from '../../app/wavState'
import { validDay } from '../../app/dates'
import { pressKey,decodeBooks,type Leaf } from '../haus/press'
import { commit, loadHome, resetHome,homeKey } from '../haus/store'
import { momentId, slips, validSpot,findSpot,sight,type Moment } from '../haus/moments'
import { logKey,readVolume,validateVolume,mergeVolumes,type Volume } from './personalLog'

import {readCabinet,cabinet,shelfKey,mergeShelf,type Cabinet} from './cabinet164'

type Extras={version:1;keeps?:ReturnType<typeof current18>;shelf?:Cabinet;books:Record<number,Leaf>;volume:Volume;moments:Moment[];bookmarks:string[]}
export type Draft={data:WavState;extras?:Extras}
const serial=(v:unknown):string=>JSON.stringify(v)
function parseExtra(x:Extras):Extras {
  if(!x||x.version!==1||!x.books||typeof x.books!=='object'||Array.isArray(x.books)||Object.keys(x.books).length>1000||
     !Array.isArray(x.moments)||x.moments.length>2000||!Array.isArray(x.bookmarks)||
     x.bookmarks.length>2000||!x.bookmarks.every(k=>typeof k==='string'&&k.length<=200))throw Error('HAUS')
  const books=decodeBooks(serial(x.books))
  if(Object.keys(books).length!==Object.keys(x.books).length)throw Error('Books')
  for(const [key,row] of Object.entries(x.books)){
    const b=books[+key]
    if(!b||row.page!==b.page||row.bound!==b.bound||row.opened!==b.opened||serial(row.marks)!==serial(b.marks)||
      !row.notes||Array.isArray(row.notes)||typeof row.notes!=='object'||Object.keys(row.notes).length!==Object.keys(b.notes).length||
      Object.keys(row.notes).some(n=>row.notes[+n]!==b.notes[+n]))throw Error('Book data')
  }
  const moments=x.moments.map(m=>{
    if(!validSpot(m)||!findSpot(m)||typeof m.title!=='string'||m.title.length>500||!validDay(m.date))throw Error('Moment')
    return {list:m.list,video:m.video,seconds:m.seconds,seat:m.seat,title:m.title,date:m.date,pinned:m.pinned===true,
      when:Number.isSafeInteger(m.when)?m.when:undefined,sight:sight(m.sight)}
  })
  return {version:1,keeps:x.keeps===undefined?undefined:parse18(x.keeps),books,shelf:x.shelf===undefined?undefined:readCabinet(x.shelf),volume:validateVolume(x.volume),moments,bookmarks:[...new Set(x.bookmarks)]}
}
function extras():Extras{
  const d=loadHome()
  const x=localStorage.getItem(pressKey)
  return parseExtra({version:1,keeps:current18(d.decor),shelf:cabinet(),books:x?JSON.parse(x):{},volume:readVolume(),moments:slips(d).filter(findSpot),bookmarks:d.bookmarks||[]})
}
// Keep private notes out of account snapshots and shared links. Only the explicit file export includes them.
export function makeLocalCopy(){
  if(typeof window!=='undefined'&&window.dispatchEvent)window.dispatchEvent(new Event('wav:flush'))
  const text=serial({...JSON.parse(exportWav()),personal:extras()})
  if(new Blob([text]).size>6_000_000)throw Error('Size')
  return text
}
export function readLocalCopy(text:string):Draft{
  const data=validateBackup(text)
  const {personal}=JSON.parse(text)
  return {data,extras:personal===undefined?undefined:parseExtra(personal)}
}
export function mergeExtras(existing:Extras,incoming:Extras):Extras{
  const books={...incoming.books}
  for(const [key,local] of Object.entries(existing.books)){
    const remote=books[+key]
    books[+key]=remote?{page:local.opened?local.page:remote.page,opened:local.opened||remote.opened,
      bound:local.bound||remote.bound,marks:[...new Set([...local.marks,...remote.marks])],notes:{...remote.notes,...local.notes}}:local
  }
  const moments=[...new Map([...incoming.moments,...existing.moments].map(m=>[momentId(m),m])).values()].sort((a,b)=>b.date.localeCompare(a.date))
  return parseExtra({version:1,keeps:merge18(existing.keeps||{},incoming.keeps||{}),books,moments,shelf:mergeShelf(existing.shelf||{},incoming.shelf||{}),volume:mergeVolumes(existing.volume,incoming.volume),
    bookmarks:[...new Set([...existing.bookmarks,...incoming.bookmarks])]})
}
export function applyLocalCopy(draft:Draft,mode:'merge'|'replace'){
  const data=draft.extras&&mode==='merge'?mergeExtras(extras(),draft.extras):draft.extras
  const keys=[storageKey,'the-24th-room:journey:1',...(data?[homeKey,pressKey,logKey,shelfKey,...Object.values(keys18)]:[])]
  const before=keys.map(k=>localStorage.getItem(k))
  try {
    if(data){
      localStorage.setItem(pressKey,serial(data.books))
      localStorage.setItem(logKey,serial(data.volume))
      if(data.shelf)localStorage.setItem(shelfKey,serial(data.shelf))
      if(data.keeps)restore18(data.keeps)
      if(!commit(()=>({...(data.keeps?.decor?{decor:data.keeps.decor}:{}),moments:data.moments,bookmarks:data.bookmarks})))throw Error('HAUS')
    }
    restoreWav(draft.data,mode)
    if(wavWriteFailed())throw Error('Storage')
  } catch(error) {
    keys.forEach((k,i)=>{if(before[i]!==localStorage.getItem(k))localStorage.removeItem(k)})
    keys.forEach((k,i)=>{if(before[i]!==null&&localStorage.getItem(k)!==before[i])localStorage.setItem(k,before[i]!)})
    resetHome();rereadWav()
    throw error
  }
  if(data)for(const key of [pressKey,logKey,shelfKey,...Object.values(keys18)])window.dispatchEvent(new StorageEvent('storage',{key}))
}
