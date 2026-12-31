import {useEffect, useState} from 'react'
import type {Activity, Video} from '../../data/model'
import {validDay} from '../../app/dates'

// A published item without a clock is different from a date-only appearance.
export const kstMinute = (now = Date.now()) => new Date(now + 9 * 3600_000).toISOString().slice(0,16)
export function useKstMinute() {
  const [stamp, setStamp] = useState(() => kstMinute())
  useEffect(() => {
    let timer = 0
    const resume = () => {
      window.clearTimeout(timer)
      if (document.hidden) return
      setStamp(kstMinute())
      timer = window.setTimeout(resume, 60_000 - Date.now() % 60_000 + 20)
    }
    resume()
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pageshow', resume)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', resume)
    }
  }, [])
  return stamp
}
const clock = (e: Activity) => !e.localDate && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(e.time || '') ? e.time : undefined
const active = (e: Activity) => !['cancelled','postponed'].includes(e.status)
const start = (e: Activity) => e.date + 'T' + (clock(e) || '24:00')
export function started(e: Activity, stamp: string) {
  if (e.date !== stamp.slice(0,10)) return e.date < stamp.slice(0,10)
  if (clock(e)) return start(e) <= stamp
  return !e.localDate && e.status === 'confirmed' && ['photo','notice','release','objekt','milestone'].includes(e.type)
}
export const upcoming186 = (events: Activity[], stamp: string) =>
  events.filter(e=>active(e) && !started(e,stamp)).sort((a,b)=>start(a).localeCompare(start(b)))
// Do not turn a date-only record into a fictitious 09:00 KST publication.
const instantOf = (v:Video) => v.published && /T\d{2}:\d{2}/.test(v.published) ? Date.parse(v.published) : NaN
export const visibleVideo = (v: Video, stamp: string) => {
  if (!v.official || v.unavailable || !v.date || v.date > stamp.slice(0,10)) return false
  const published = instantOf(v)
  return !Number.isFinite(published) || kstMinute(published) <= stamp
}
export const fromChannel = (v: Video) => v.channel === 'tripleS official' || (v.kind === 'signal' && !v.channel)
export type ClipDay = {id:string;date:string;video:Video;time?:string}
export type RecentRow = Activity | ClipDay
const rank = (v:Video) => v.kind === 'signal' ? 2 : v.shortForm ? 0 : 1
function dayClips(videos: Video[], stamp: string, anniversary = false) {
  const days = new Map<string,ClipDay>()
  for (const v of videos) {
    const date = v.date
    if (!date || anniversary && (date >= stamp.slice(0,10) || date.slice(5) !== stamp.slice(5,10))) continue
    if (!fromChannel(v) || !visibleVideo(v,stamp) || !validDay(date)) continue
    const prior = days.get(date)?.video
    if (prior && (rank(prior) > rank(v) || rank(prior) === rank(v) && (prior.published || '') >= (v.published || ''))) continue
    const instant = instantOf(v)
    const published = Number.isFinite(instant) ? kstMinute(instant) : ''
    days.set(date,{id:'clips-'+date,date,video:v,time:published.startsWith(date) ? published.slice(11) : undefined})
  }
  return [...days.values()]
}
const newest = (a:RecentRow,b:RecentRow) =>
  b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || '')
function dedupe(events: Activity[]) {
  const ids = new Set<string>(), keys = new Set<string>()
  // A withdrawn record takes precedence over a duplicate in a secondary feed.
  const withdrawn = new Set(events.filter(e=>!active(e)).map(e=>e.id))
  return events.filter(e=>{
    const key = [e.date,clock(e),e.title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')].join('|')
    if (withdrawn.has(e.id) || ids.has(e.id) || keys.has(key)) return false
    ids.add(e.id)
    keys.add(key)
    return true
  })
}
export function recent186(events:Activity[], videos:Video[], stamp:string) {
  const past = dedupe(events).filter(e=>started(e,stamp) && !e.id.startsWith('fs-film-'))
  const sources = new Set(past.map(e=>e.source))
  // Represent each official upload day once, even on a broadcast day.
  const clips = dayClips(videos,stamp).filter(row=>
    !sources.has('https://www.youtube.com/watch?v='+row.video.id))
  return [...past,...clips].sort(newest)
}
export function onThisDay186(events:Activity[], videos:Video[], stamp:string) {
  const past = dedupe(events).filter(e=>e.date<stamp.slice(0,10) && e.date.slice(5)===stamp.slice(5,10))
  const sources = new Set(past.map(e=>e.source))
  return [...past,...dayClips(videos,stamp,true).filter(row=>
    !sources.has('https://www.youtube.com/watch?v='+row.video.id))].sort(newest).slice(0,8)
}
