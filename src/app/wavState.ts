import {record as log15} from './record15'
import { useSyncExternalStore } from 'react'
import { memberIndex } from '../data/catalog'
import { kstDay, validDay } from './dates'
import type { MemberId } from '../data/model'

export interface VisitorTicket { id: string; nickname: string; date: string; room?: MemberId; visits: number }
export interface EraProgress { last: string; updatedAt: string; seen: string[] }
export interface WavState {
  copies?: Record<string,number>
  changes?: Change[]
  version: 1
  theme: 'light' | 'dark'
  favorites: MemberId[]
  since: string
  owned: Record<string, string>
  wish: Record<string, string>
  watched: Record<string, string>
  saved: Record<string, string>
  stamps: Record<string, string>
  tickets: VisitorTicket[]
  lastRoom?: MemberId
  winners: { id: string; date: string }[]
  eras?: Record<string, EraProgress>
}
export const storageKey = 'the-24th-room:platform:1'
const legacyKey = 'the-24th-room:journey:1'
const limits = { owned:30000,wish:30000,watched:15000,saved:15000,stamps:24 }
type Collection = keyof typeof limits
const rowId = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9:_-]{3,145}$/.test(value)
const ytId = (value: string) => /^[a-zA-Z0-9_-]{11}$/.test(value)
const roomId = (value: unknown): value is MemberId => typeof value === 'string' && memberIndex.has(value as MemberId)
const record = (value: unknown): Record<string,unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string,unknown> : {}
export const simpleName = (value: string) => value.normalize('NFKC').replace(/[\u0000-\u001f\u007f★☆◆◇\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').trim().slice(0,32).replace(/[.。]+$/u,'')
const blank = (): WavState => ({version:1,theme:'dark',favorites:[],since:'',owned:{},wish:{},watched:{},saved:{},stamps:{},tickets:[],winners:[]})
function eraRecords(value:unknown):Record<string,EraProgress> {
  return Object.fromEntries(Object.entries(record(value)).flatMap(([id,entry])=>{
    const row=record(entry)
    if(!rowId(id)||!rowId(row.last)||typeof row.updatedAt!=='string'||!Number.isFinite(Date.parse(row.updatedAt))||!Array.isArray(row.seen)) return []
    return [[id,{last:row.last,updatedAt:new Date(row.updatedAt).toISOString(),seen:[...new Set(row.seen.filter(rowId))].slice(0,200)}]]
  }).slice(0,80))
}
function datesFor(value: unknown, kind: Collection): Record<string,string> {
  return Object.fromEntries(Object.entries(record(value)).filter(([key,day]) => rowId(key) && validDay(day) &&
    (kind !== 'stamps' || roomId(key)) && (!['watched','saved'].includes(kind) || ytId(key))).slice(0,limits[kind]) as [string,string][])
}
type Change={id:string;at:number;before:number;after:number}
function validChange(x:any):x is Change{
 return x&&rowId(x.id)&&Number.isSafeInteger(x.at)&&x.at>0&&x.at<8640000000000000&&[x.before,x.after].every(n=>Number.isInteger(n)&&n>=0&&n<=999)
}
export function quantity(w:WavState,id:string){
 return Object.hasOwn(w.owned,id)?w.copies?.[id]??1:0
}
function adjust(w:WavState,id:string,delta:number){
 const before=quantity(w,id),after=before+delta
 if(after<0||after>999||after===before)return w
 const owned={...w.owned},copies={...w.copies}
 if(after===0)delete owned[id]
 else if(!before)owned[id]=kstDay()
 if(after>1)copies[id]=after
 else delete copies[id]
 return {...w,owned,copies,changes:[{id,at:Date.now(),before,after},...w.changes||[]].slice(0,300)}
}
export function adjustQuantity(id:string,delta:1|-1){
 if(rowId(id))update(w=>adjust(w,id,delta))
}
function sanitize(value: unknown): WavState {
  const input = record(value)
  if (input.version !== 1) return blank()
  const favorites = Array.isArray(input.favorites)?[...new Set(input.favorites.filter(roomId))]:[]
  const tickets = Array.isArray(input.tickets)?input.tickets.flatMap(item => {
    const v = record(item)
    const nickname = typeof v.nickname === 'string'?simpleName(v.nickname):''
    if (!rowId(v.id) || !validDay(v.date) || !nickname || typeof v.visits !== 'number' || !Number.isInteger(v.visits) || v.visits < 0 || v.visits > 24) return []
    return [{ id:v.id, nickname, date:v.date, visits:v.visits, room:roomId(v.room)?v.room:undefined }]
  }).slice(0,50):[]
  const winners = Array.isArray(input.winners)?input.winners.flatMap(item => {
    const v=record(item)
    return rowId(v.id)&&validDay(v.date)?[{id:v.id,date:v.date}]:[]
  }).slice(0,50):[]
  const owned=datesFor(input.owned,'owned')
  const copies=Object.fromEntries(Object.entries(record(input.copies)).filter(([id,n])=>Object.hasOwn(owned,id)&&typeof n==='number'&&Number.isInteger(n)&&n>1&&n<=999)) as Record<string,number>
  const changes=Array.isArray(input.changes)?input.changes.filter(validChange).slice(0,300):[]
  return {copies,changes,version:1,theme:input.theme==='light'?'light':'dark',favorites,
    since:validDay(input.since) && input.since <= kstDay()?input.since:'',
    owned,wish:datesFor(input.wish,'wish'),watched:datesFor(input.watched,'watched'),
    saved:datesFor(input.saved,'saved'),stamps:datesFor(input.stamps,'stamps'),tickets,winners,
    lastRoom:roomId(input.lastRoom)?input.lastRoom:undefined,eras:eraRecords(input.eras)}
}
function legacy() {
  const stored=localStorage.getItem(legacyKey)
  let data: Record<string,unknown> = {}
  try { if (stored) data=record(JSON.parse(stored)) } catch { /* A damaged legacy record must not block current preferences. */ }
  const stamps=Object.fromEntries(Object.entries(record(data.visited)).flatMap(([id,day]) =>
    roomId(id.toUpperCase()) && validDay(day)?[[id.toUpperCase(),day]]:[])) as Record<string,string>
  const last=typeof data.last==='string'?data.last.toUpperCase():''
  return { stamps, last:roomId(last)?last:undefined, raw:data }
}
function loadState(defaultValue: WavState): WavState {
  try {
    const stored=localStorage.getItem(storageKey)
    const valid=stored?sanitize(JSON.parse(stored)):defaultValue
    const old=legacy()
    return {...valid,stamps:{...old.stamps,...valid.stamps},lastRoom:valid.lastRoom || old.last}
  } catch { return defaultValue }
}
let current = loadState(blank())
let storageError = false
let modified = false
const subscribers = new Set<() => void>()
const notify = () => subscribers.forEach(fn => fn())
const bind = (fn: () => void) => { subscribers.add(fn); return () => { subscribers.delete(fn) } }
window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== legacyKey && event.key !== null) return
  if (!modified) {current=loadState(blank());notify()}
})
function persist(value: WavState, mirror = false) {
  current=value
  try {
    if (mirror) {
      const old=legacy()
      localStorage.setItem(legacyKey,JSON.stringify({...old.raw,last:value.lastRoom?.toLowerCase() || null,
        visited:Object.fromEntries(Object.entries(value.stamps).map(([id,day]) => [id.toLowerCase(),day]))}))
    }
    localStorage.setItem(storageKey,JSON.stringify(value))
    storageError=false;modified=false
  } catch { storageError=true;modified=true }
  notify()
}
export function wavWriteFailed(){return storageError}
export function rereadWav(){current=loadState(blank());storageError=false;modified=false;notify()}
function update(fn: (value: WavState) => WavState, mirror = false) {
  persist(fn(modified?current:loadState(current)),mirror)
}
export const useWav = () => useSyncExternalStore(bind, () => current)
export const useStorageError = () => useSyncExternalStore(bind, () => storageError)
export function toggleItem(field: Collection, id: string, aliases?:string[]) {
  if (!rowId(id)) return
  update(state => {
    if(field==='owned')return adjust(state,id,quantity(state,id)?-1:1)
    const next={...state[field]}
    const group=[id,...(aliases||[]).filter(rowId)]
    if (group.some(key=>next[key])) {for(const key of group) delete next[key]}
    else next[id]=kstDay()
    return {...state,[field]:next}
  },field==='stamps')
  if((field==='watched'||field==='saved')&&ytId(id))
    void log15(field==='watched'?(current.watched[id]?'watch':'unwatch'):(current.saved[id]?'save':'unsave'),'youtube:'+id)
}
export function flagRoom(id: MemberId, stamp = false) {
  if (!roomId(id)) return
  update(state=>({...state,lastRoom:id,stamps:stamp?{...state.stamps,[id]:state.stamps[id] || kstDay()}:state.stamps}),stamp)
}
export function setTheme(theme: WavState['theme']) { update(state=>({...state,theme})) }
export function setSince(since: string) { if (since==='' || (validDay(since) && since<=kstDay())) update(state=>({...state,since})) }
export function toggleFavorite(id: MemberId) {
  if(roomId(id))void log15(current.favorites.includes(id)?"unfavorite":"favorite",id)
  if (roomId(id)) update(state=>({...state,favorites:state.favorites.includes(id)?state.favorites.filter(x=>x!==id):[...state.favorites,id]}))
}
export function issueTicket(name: string, room?: MemberId) {
  const nickname=simpleName(name)
  if (!nickname) return undefined
  const random=Array.from(crypto.getRandomValues(new Uint8Array(8)), x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
  const ticket: VisitorTicket={id:`24R-${random}`,nickname,date:kstDay(),room,visits:Object.keys(current.stamps).length}
  update(state=>({...state,tickets:[ticket,...state.tickets].slice(0,50)}))
  return ticket
}
export function recordWinner(id: string) {
  if (rowId(id)) update(state=>({...state,winners:[{id,date:kstDay()},...state.winners].slice(0,50)}))
}
export function markEra(edition:string,chapter:string,toggle=false){
  if(!rowId(edition) || !rowId(chapter) || !toggle && current.eras?.[edition]?.last===chapter) return
  update(state=>{
    const old=state.eras?.[edition]?.seen ?? []
    const seen=toggle?(old.includes(chapter)?old.filter(id=>id!==chapter):[chapter,...old].slice(0,200)):old
    return {...state,eras:{...state.eras,[edition]:{last:chapter,updatedAt:new Date().toISOString(),seen}}}
  })
}
export function exportWav() {
  return JSON.stringify({app:'the-24th-room',exportedAt:kstDay(),data:current},null,2)
}
export function validateBackup(bytes: string): WavState {
  const envelope=record(JSON.parse(bytes))
  const raw=record(envelope.data)
  if (envelope.app !== 'the-24th-room' || raw.version !== 1 || !['light','dark'].includes(String(raw.theme)) ||
    !Array.isArray(raw.favorites) || !Array.isArray(raw.tickets) || !Array.isArray(raw.winners) || typeof raw.since !== 'string' ||
    Object.keys(limits).some(key=>raw[key]===null || typeof raw[key]!=='object' || Array.isArray(raw[key]))) throw new Error('Invalid backup format')
  const checked=sanitize(raw)
  if(raw.copies!==undefined&&(!raw.copies||typeof raw.copies!=='object'||Array.isArray(raw.copies)||Object.keys(checked.copies||{}).length!==Object.keys(raw.copies).length))throw Error('Invalid quantities')
  if(raw.changes!==undefined&&(!Array.isArray(raw.changes)||checked.changes?.length!==raw.changes.length))throw Error('Invalid quantities log')
  for (const key of Object.keys(limits) as Collection[]) if (Object.keys(checked[key]).length!==Object.keys(record(raw[key])).length) throw new Error('Invalid backup entry')
  if(raw.eras!==undefined && (!raw.eras || typeof raw.eras!=='object' || Array.isArray(raw.eras) ||
    Object.keys(checked.eras ?? {}).length!==Object.keys(record(raw.eras)).length || Object.entries(checked.eras ?? {}).some(([id,row])=>row.seen.length!==(record(record(raw.eras)[id]).seen as unknown[]).length))) throw new Error('Invalid era journal')
  if (checked.favorites.length!==raw.favorites.length || checked.tickets.length!==raw.tickets.length || checked.winners.length!==raw.winners.length || checked.since!==raw.since) throw new Error('Invalid backup record')
  return checked
}
export function restoreWav(archive: WavState, mode: 'merge' | 'replace') {
  if (mode==='replace') { persist(archive,true); return }
  update(state=>({...state,since:state.since||archive.since,favorites:[...new Set([...state.favorites,...archive.favorites])],
    copies:Object.fromEntries(Object.keys({...state.copies,...archive.copies}).map(id=>[id,Math.max(quantity(state,id),quantity(archive,id))])),
    changes:[...new Map([...(state.changes||[]),...(archive.changes||[])].map(x=>[JSON.stringify(x),x])).values()].sort((a,b)=>b.at-a.at).slice(0,300),
    owned:{...archive.owned,...state.owned},wish:{...archive.wish,...state.wish},watched:{...archive.watched,...state.watched},
    saved:{...archive.saved,...state.saved},stamps:{...archive.stamps,...state.stamps},lastRoom:state.lastRoom || archive.lastRoom,
    tickets:[...new Map([...archive.tickets,...state.tickets].map(ticket=>[ticket.id,ticket])).values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,50),
    winners:[...new Map([...state.winners,...archive.winners].map(winner=>[`${winner.id}:${winner.date}`,winner])).values()].slice(0,50),
    eras:mergeEraRecords(state.eras,archive.eras)}),true)
}

function mergeEraRecords(current:WavState['eras'], backup:WavState['eras']) {
  const merged={...backup,...current}
  for(const [id,saved] of Object.entries(backup ?? {})) {
    const present=current?.[id]
    if(!present) continue
    const recent=present.updatedAt>=saved.updatedAt?present:saved
    merged[id]={...recent,seen:[...new Set([...present.seen,...saved.seen])].slice(0,200)}
  }
  return Object.fromEntries(Object.entries(merged).sort((a,b)=>b[1].updatedAt.localeCompare(a[1].updatedAt)).slice(0,80))
}
