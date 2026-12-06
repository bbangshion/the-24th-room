import { byId, languages, rooms } from './registry.js'
import { museumRoute } from './museum-entry.js'

const key = 'the-24th-room:journey:1'
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

export function localDay(date = new Date()) {
  const digits = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${digits(date.getMonth() + 1)}-${digits(date.getDate())}`
}

export function cleanJourney(raw) {
  const value = raw && typeof raw === 'object' ? raw : {}
  const visited = Object.fromEntries(rooms
    .filter(room => Object.hasOwn(value.visited || {}, room.id) && validDate(value.visited[room.id]))
    .map(room => [room.id, value.visited[room.id]]))
  return {
    visited,
    last: typeof value.last === 'string' && Object.hasOwn(byId, value.last) ? value.last : null,
    language: languages.includes(value.language) ? value.language : null,
    endingSeen: value.endingSeen === true && Object.keys(visited).length === rooms.length,
  }
}

export function createJourney(storage) {
  let state = cleanJourney(null)
  let persistent = Boolean(storage)

  function refresh() {
    if (!persistent) return
    try {
      const raw = storage.getItem(key)
      let parsed
      try { parsed = JSON.parse(raw ?? 'null') } catch { /* A later visit repairs the record. */ }
      const stored = cleanJourney(parsed)
      state = {...stored, visited:{...state.visited, ...stored.visited}}
    } catch {
      persistent = false
    }
  }

  function update(changes) {
    refresh()
    state = {...state, ...changes(state)}
    if (persistent) {
      try {
        storage.setItem(key, JSON.stringify(state))
      } catch {
        persistent = false
      }
    }
  }

  refresh()
  return {
    get data() { return state },
    get persistent() { return persistent },
    get count() { return Object.keys(state.visited).length },
    get complete() { return this.count === rooms.length },
    visit(id) {
      if (!Object.hasOwn(byId, id)) return
      update(state => ({last:id, visited:{...state.visited, [id]:localDay()}}))
    },
    setLanguage(language) { update(() => ({language})) },
    showEnding() { update(() => ({endingSeen:true})) },
  }
}

export function readRoute(hash, last) {
  if (!hash || hash === '#') return last || 'entrance'
  const extension = museumRoute(hash.replace(/^#\/?/,'').replace(/\/$/,''))
  if (extension) return extension
  const value = hash.toLowerCase().replace(/^#\/?(?:room\/)?/, '').replace(/\/$/, '')
  if (value === '00' || value === 's00') return 'room00'
  if (Object.hasOwn(byId, value) || ['entrance','map','ending','room00','exhibitions'].includes(value)) return value
  if (/^(?:exhibition|tours)\/[a-z0-9-]{1,32}$/.test(value) ||
      /^book\/[a-z0-9-]{1,32}(?:\/[1-9][0-9]?|\/colophon)?$/.test(value)) return value
  return 'missing'
}

export function roomHash(id) {
  return `#/${id}`
}
