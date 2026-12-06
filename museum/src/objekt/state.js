import { parseRef, cleanGallery, qualityModes, axes } from './model.js'
import { cleanText } from '../museum/model.js'

export const storageKey = 'the-24th-room:objekt-museum:1'
const galleryRE = /^[0-9a-f]{16}$/
const date = value => typeof value==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value))
const limited = (value, n, verify) => Array.isArray(value) ? value.filter(verify).slice(0,n) : []

function cursor(value) {
  if (!axes.includes(value?.axis) || (value?.sector!==null && !/^[a-z0-9_-]{1,34}$/.test(value?.sector)) ||
    ![value.x,value.y,value.zoom].every(Number.isFinite)) return null
  return {axis:value.axis,sector:value.sector,part:Number.isInteger(value.part)&&value.part>=0&&value.part<=300?value.part:0,x:Math.max(-40000,Math.min(value.x,40000)),
    y:Math.max(-40000,Math.min(value.y,40000)),zoom:Math.max(.5,Math.min(value.zoom,24))}
}
function limitedLog(value,limit,validate) {
  const refs = new Set()
  return limited(value,limit, item=>{
    if (!(item && validate(item[0]) && date(item[1])) || refs.has(item[0])) return false
    refs.add(item[0])
    return true
  })
}
export function readState(value) {
  const candidates = value?.v===1 ? value : {}
  return {
    v:1,quality:qualityModes.includes(candidates.quality)?candidates.quality:'standard',
    pins:[...new Set(limited(candidates.pins,144,parseRef))],
    galleries:limited(candidates.galleries,32,item=>galleryRE.test(item?.id) && cleanGallery(item.data,true))
      .map((item)=>({id:item.id,data:cleanGallery(item.data,true)})),
    history:limitedLog(candidates.history,700,parseRef),
    exhibitions:limitedLog(candidates.exhibitions,120,x=>typeof x==='string' && /^[a-z0-9/-]{1,90}$/.test(x)),
    cursor:cursor(candidates.cursor),
    notes:limited(candidates.notes,50,item=>Array.isArray(item) && parseRef(item[0]) && typeof item[1]==='string')
      .map(([ref,note])=>[ref,cleanText(note,180)]),
  }
}
function stored(storage) {
  try { return readState(JSON.parse(storage?.getItem(storageKey) || 'null')) }
  catch { return readState(null) }
}
function identifier() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('')
}
export function cabinet(storage) {
  let data=stored(storage)
  let persistent=Boolean(storage)
  function change(update) {
    if (persistent) data=stored(storage)
    update(data)
    try { if (persistent) storage.setItem(storageKey,JSON.stringify(data)) }
    catch { persistent=false }
    return persistent
  }
  const log=(key,ref,size)=>change(state=>{
    state[key]=[[ref,new Date().toISOString()],...state[key].filter(([id])=>id!==ref)].slice(0,size)
  })
  return {
    get data() { return data },
    get persistent() { return persistent },
    selectQuality:quality=>change(state=>{ if (qualityModes.includes(quality)) state.quality=quality }),
    putCursor:value=>change(state=>{ state.cursor=cursor(value) }),
    visit:ref=>parseRef(ref)&&log('history',ref,700),
    exhibition:route=>/^[a-z0-9/-]{1,90}$/.test(route)&&log('exhibitions',route,120),
    pin(ref) {
      if (!parseRef(ref)) return 'missing'
      if (data.pins.includes(ref)) return 'already'
      if (data.pins.length>=144) return 'full'
      change(state=>{ state.pins=[...new Set([...state.pins,ref])].slice(0,144) })
      return 'saved'
    },
    remove:ref=>change(state=>{state.pins=state.pins.filter(x=>x!==ref)}),
    note: (ref,text)=>parseRef(ref)&&change(state=>{
      const clean=cleanText(text,180)
      state.notes=state.notes.filter(([id])=>id!==ref)
      if (clean) state.notes=[[ref,clean],...state.notes].slice(0,50)
    }),
    save(gallery,id) {
      const valid=cleanGallery(gallery,true)
      if (!valid || (data.galleries.length>=32 && !data.galleries.some(x=>x.id===id))) return ''
      const key=galleryRE.test(id)?id:identifier()
      change(state=>{state.galleries=[{id:key,data:valid},...state.galleries.filter(x=>x.id!==key)].slice(0,32)})
      return key
    },
    erase:id=>change(state=>{state.galleries=state.galleries.filter(x=>x.id!==id)}),
  }
}
