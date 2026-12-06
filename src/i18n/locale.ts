import { useSyncExternalStore } from 'react'
import messages from './messages.json'
import recordCopy from './record-copy.json'
import v5Copy from './v5-copy.json'

export const locales = ['ko', 'en', 'ja'] as const
export type Locale = typeof locales[number]
const key = 'the-24th-archive.locale'
type Copy = Record<string, [string, string, string?]>
const dictionary: Copy = {...messages as unknown as Copy, ...recordCopy as unknown as Copy, ...v5Copy as unknown as Copy}
export function registerCopy(copy: Record<string,string[]>) {
  for(const [key,[en,ja,ko]] of Object.entries(copy)) {
    if (en && ja) dictionary[key] ??= [en,ja,ko]
  }
}
function normalizeLocale(value: unknown): Locale | undefined {
  return locales.find(lang=>lang===value)
}
function initialLocale(): Locale {
  if (typeof window === 'undefined') return 'ko'
  try {
    return normalizeLocale(new URLSearchParams(window.location.search).get('lang'))
      ?? normalizeLocale(window.localStorage.getItem(key)) ?? 'ko'
  } catch { return 'ko' }
}
let current = initialLocale()
const listeners = new Set<()=>void>()
const notify = (next: Locale) => {
  if (next===current) return
  current=next
  listeners.forEach(listener=>listener())
}
if (typeof window!=='undefined') {
  window.addEventListener('storage',event=>{
    if (event.key===key) notify(normalizeLocale(event.newValue) ?? 'ko')
  })
}
export function setLocale(locale: Locale) {
  try { window.localStorage.setItem(key,locale) } catch { /* The language still changes for this tab. */ }
  if (new URLSearchParams(window.location.search).has('lang')) {
    const url=new URL(window.location.href)
    url.searchParams.delete('lang')
    history.replaceState(history.state,'',url)
  }
  notify(locale)
}
const subscribe = (listener:()=>void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
export const getLocale = () => current
export const useLocale = () => useSyncExternalStore(subscribe,getLocale,getLocale)

export function uiCopy(value: string) {
  return value.replace(/[◆◇★☆✦✧\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F]/gu,'')
    .replace(/[.。…]+(?=\s*$)/u,'').trim()
}
export function translate(locale: Locale, value: string, ...values: (string|number)[]) {
  const normalized=uiCopy(value)
  const row=dictionary[value] || dictionary[normalized]
  const template=row?.[locale==='ko'?2:locale==='en'?0:1] || normalized
  return uiCopy(template.replace(/\{(\d+)\}/g,(match,index:string) => values[Number(index)] === undefined ? match : String(values[Number(index)])))
}
export function t(value: string, ...values: (string|number)[]) {
  return translate(current,value,...values)
}
