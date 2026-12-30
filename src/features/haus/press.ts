import { useSyncExternalStore } from 'react'
import type { MemberId } from '../../data/model'
import { issueDate, issueMember, issueWeek, order } from '../issues/model'

export const lastPage = 7
export type Leaf = { touched?:number; page: number; opened: boolean; bound: boolean; marks: number[]; notes: Record<number, string> }
type File = Record<number, Leaf>
export const pressKey = 'wav15.haus.press.v1.device'
const blank = (): Leaf => ({ page: 0, opened: false, bound: false, marks: [], notes: {} })
const validPage = (n: unknown): n is number => Number.isInteger(n) && Number(n) >= 0 && Number(n) <= lastPage

export function decodeBooks(json: string | null) {
  const file: File = {}
  try {
    const input = JSON.parse(json || '{}')
    for (const [key, item] of Object.entries(input)) {
      if (!/^(0|[1-9]\d{0,4})$/.test(key) || !item || typeof item !== 'object') continue
      const v = item as Partial<Leaf>, row = blank()
      if(typeof v.touched==='number'&&Number.isSafeInteger(v.touched)&&v.touched>0)row.touched=v.touched
      row.opened = v.opened === true
      row.bound = row.opened && v.bound === true
      if (validPage(v.page)) row.page = v.page
      if (Array.isArray(v.marks)) row.marks = [...new Set(v.marks.filter(validPage))]
      for (let j=0; j<=lastPage; j++) {
        const text = v.notes?.[j]
        if (typeof text === 'string' && text.trim()) row.notes[j] = text.slice(0,400)
      }
      file[Number(key)] = row
    }
  } catch { /* A broken local entry must never block HAUS. */ }
  return file
}

export function weekFor(today: number, member?: MemberId, requested?: string | null) {
  if (!member || !order.includes(member)) return today
  if (requested && /^\d{1,5}$/.test(requested) && Number(requested) <= today && issueMember(Number(requested)) === member)
    return Number(requested)
  const first = order.indexOf(member)
  return first + 24 * Math.max(0, Math.floor((today - first) / 24))
}
export function shelfMask(file: File, today: number) {
  let mask = 0
  for (const [no, book] of Object.entries(file))
    if (book.bound && Number(no) <= today) mask |= 1 << (Number(no) % 24)
  return mask
}
export function schedule(date: string) {
  return date < issueDate(0) ? -1 : issueWeek(date)
}
export function record(book: Leaf | undefined, changes: Partial<Leaf>, available: boolean): Leaf {
  const row = { ...(book || blank()), ...changes }
  if (!available) return { ...row, page: 0, opened: false, bound: false }
  row.bound = !!book?.bound || (row.opened && row.page === lastPage && !!changes.bound)
  return row
}
type Library = { file: File; temporary: boolean }
let state: Library | undefined, raw: string | null = null
function load(): Library {
  if (!state || !state.temporary) {
    try {
      const value = localStorage.getItem(pressKey)
      if (!state || value !== raw) {
        raw = value
        state = { file: decodeBooks(raw), temporary: false }
      }
    } catch { state ??= { file:{}, temporary:true } }
  }
  return state
}
const changes = new Set<() => void>()
function subscribe(refresh: () => void) {
  changes.add(refresh)
  function external(e: StorageEvent) { if (e.key === pressKey || !e.key) refresh() }
  window.addEventListener('storage', external)
  return () => { changes.delete(refresh); window.removeEventListener('storage', external) }
}
export const useBooks = () => useSyncExternalStore(subscribe, load, load)
export function useBindings(date: string) {
  const now = schedule(date)
  const value = () => shelfMask(load().file, now) + (load().file[now]?.opened ? 1 << 24 : 0)
  return useSyncExternalStore(subscribe, value, value)
}
export function deskNumber(file:Record<number,Leaf>,today:string){
  const issued=schedule(today)
  return Object.keys(file).map(Number).filter(i=>i<=issued&&file[i].opened&&!file[i].bound)
    .sort((a,b)=>(file[b].touched||0)-(file[a].touched||0)||b-a)[0]??Math.max(0,issued)
}
export function useDeskNumber(today:string) {
  const value=()=>deskNumber(load().file,today)
  return useSyncExternalStore(subscribe,value,value)
}
export function annotate(no: number, day: string, edit: Partial<Leaf>) {
  const { file } = load()
  const next = { ...file, [no]:record(file[no], {...edit,touched:Date.now()}, no <= schedule(day)) }
  try {
    const json = JSON.stringify(next)
    localStorage.setItem(pressKey,json)
    raw = json
    state = {file:next,temporary:false}
  } catch { state = {file:next,temporary:true} }
  changes.forEach(fn => fn())
}
