import { useEffect, useState } from 'react'
import type { Activity } from '../data/model'

const dayMs = 86_400_000
export const kstDay = (now = new Date()) => new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10)
export function validDay(day: unknown): day is string {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const stamp = Date.parse(day + 'T00:00:00Z')
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === day
}
export const dayDistance = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / dayMs)
export const dayCount = (from: string, to: string) => Math.max(0, dayDistance(from, to) + 1)
export const ddi = (from: string, to: string) => {
  const delta = dayDistance(from, to)
  return delta === 0 ? 'D-DAY' : `D${delta > 0 ? '−' : '+'}${Math.abs(delta)}`
}
export function kstTimestamp(value?: string) {
  if (!value) return
  const epoch = Date.parse(value)
  if (!Number.isFinite(epoch)) return
  const local = new Date(epoch + 9 * 3_600_000).toISOString()
  return `${local.slice(0,10).replaceAll('-','.')} ${local.slice(11,16)} KST`
}
export const dateText = (value?: string) => value ? value.replaceAll('-', '.') : '날짜 미상'
export const upcomingOn = (events: Activity[], today: string) => events.filter(event => event.date >= today && !['cancelled','postponed'].includes(event.status)).sort((a,b) => a.date.localeCompare(b.date))
export function useToday() {
  const [now, setNow] = useState(kstDay)
  useEffect(() => {
    const update = () => setNow(kstDay())
    const timer = window.setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', update) }
  }, [])
  return now
}
export function calendarMonth(year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1))
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const offset = first.getUTCDay()
  return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => {
    const day = index - offset + 1
    return day < 1 || day > count ? null : `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  })
}
export function shiftMonth(year: number, month: number, shift: number) {
  const next = new Date(Date.UTC(year, month - 1 + shift, 1))
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 }
}
