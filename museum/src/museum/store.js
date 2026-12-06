import { byId } from '../registry.js'
import { cleanPersonal, cleanPoster, cleanText, resolveWork } from './model.js'

const key='the-24th-room:museum:1'
const idPattern=/^[a-f0-9]{24}$/
const itemTypes=['room','curator','dual','personal','poster','season','ticket','note']

export function cabinetId() {
  const bytes=crypto.getRandomValues(new Uint8Array(12))
  return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')
}

export function cleanItem(input) {
  if (!input || !itemTypes.includes(input.type)) return null
  const {type}=input
  let ref
  if (type==='personal') ref=cleanPersonal(input.ref,true)
  else if (type==='poster') ref=cleanPoster(input.ref)
  else if (type==='dual') ref=resolveWork(input.ref)?.includes('-') ? resolveWork(input.ref) : null
  else if (type==='season') ref=typeof input.ref==='string' && /^[a-z0-9-]{1,32}$/.test(input.ref) ? input.ref : null
  else if (type==='ticket' && input.ref==='room00') ref='room00'
  else if (type==='note') ref='note'
  else ref=typeof input.ref==='string' && Object.hasOwn(byId,input.ref) ? input.ref : null
  const note=cleanText(input.note,200)
  if (!ref || (type==='note' && !note)) return null
  return {id:idPattern.test(input.id || '')?input.id:cabinetId(),type,ref,note}
}

function list(raw,limit,cleaner) {
  if (!Array.isArray(raw)) return []
  return raw.slice(0,limit).map(cleaner).filter(Boolean)
}

export function cleanCabinet(raw) {
  if (!raw || raw.v!==1) return {v:1,title:'',works:[],shows:[],editions:[]}
  const works=list(raw.works,120,cleanItem)
  const shows=list(raw.shows,28,value=>{
    if (!value || !idPattern.test(value.id || '')) return null
    const show=cleanPersonal(value.show,true)
    return show ? {id:value.id,show} : null
  })
  const editions=[...new Set(list(raw.editions,24,value=>typeof value==='string'&&/^[a-z0-9-]{1,32}$/.test(value)?value:null))]
  return {v:1,title:cleanText(raw.title,60),works:[...new Map(works.map(value=>[value.id,value])).values()],
    shows:[...new Map(shows.map(value=>[value.id,value])).values()],editions}
}

const stores=new WeakMap()
let ephemeral
export function cabinet(storage) {
  if (storage && stores.has(storage)) return stores.get(storage)
  if (!storage && ephemeral) return ephemeral
  let state=cleanCabinet(null), persistence=Boolean(storage)
  function read() {
    if (!persistence) return state
    try {
      const disk=storage.getItem(key)
      if (disk) state=cleanCabinet(JSON.parse(disk))
    } catch (error) {
      if (error.name!=='SyntaxError') persistence=false
    }
    return state
  }
  function update(change) {
    state=cleanCabinet(change(read()))
    if (persistence) {
      try { storage.setItem(key,JSON.stringify(state)) }
      catch { persistence=false }
    }
    return state
  }
  const api={
    read, update, get persistent(){return persistence},
    keep(input) {
      const item=cleanItem(input)
      if (!item) return 'invalid'
      const current=read()
      if (current.works.some(saved=>saved.type===item.type && JSON.stringify(saved.ref)===JSON.stringify(item.ref) && saved.note===item.note)) return 'already'
      if (current.works.length>=120) return 'full'
      update(data=>({...data,works:[...data.works,item]}))
      return 'saved'
    },
    saveShow(show,id) {
      const clean=cleanPersonal(show,true)
      if (!clean) return null
      const current=read()
      const prior=current.shows.find(item=>item.id===id)
      if (!prior && current.shows.length>=28) return null
      const record={id:prior?prior.id:cabinetId(),show:clean}
      update(data=>({...data,shows:prior?data.shows.map(item=>item.id===id?record:item):[...data.shows,record]}))
      return record.id
    },
    recordEdition(id) {
      if (!read().editions.includes(id)) update(data=>({...data,editions:[...data.editions,id]}))
    },
    merge(raw) {
      if (!raw || raw.v!==1 || !Array.isArray(raw.works) || !Array.isArray(raw.shows) ||
        raw.works.length>120 || raw.shows.length>28) return false
      const next=cleanCabinet(raw)
      if (next.works.length!==raw.works.length || next.shows.length!==raw.shows.length) return false
      const current=read()
      const works=[...new Map([...next.works,...current.works].map(item=>[item.id,item])).values()]
      const shows=[...new Map([...next.shows,...current.shows].map(item=>[item.id,item])).values()]
      if (works.length>120 || shows.length>28) return false
      update(data=>({...data,title:data.title||next.title,works,shows}))
      return true
    },
  }
  if (storage) stores.set(storage,api)
  else ephemeral=api
  return api
}
