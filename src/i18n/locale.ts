import { wording } from './wording.js'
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
const subscribe = (listener:()=>void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
const packs:Partial<Record<Locale,Record<string,string>>>={}
export const activeTranslations=()=>packs[current]
const requests=new Map<Locale,Promise<void>>()
let selected=current
let failed=false
let change=0
export const getLocale = () => current
export const useLocale = () => useSyncExternalStore(subscribe,getLocale,getLocale)
export const useLanguageError = () => useSyncExternalStore(subscribe,()=>failed,()=>false)
export function sourceCopy(value:string,lang:Locale=current):string|undefined{
  const table=packs[lang]
  if(!table||!Object.prototype.hasOwnProperty.call(table,value))return undefined
  return table[value]
}
function prepare(lang:Locale){
  if(lang==='ko'||packs[lang])return Promise.resolve()
  const pending=requests.get(lang)
  if(pending)return pending
  const url=lang==='en'?new URL('./packs/en.json',import.meta.url):new URL('./packs/ja.json',import.meta.url)
  const request=(async()=>{
    const c=new AbortController()
    const timeout=setTimeout(()=>c.abort(),10000)
    try{
      const r=await fetch(url,{signal:c.signal})
      if(!r.ok)throw Error('Translation data unavailable')
      const table=await r.json()
      if(!table||Array.isArray(table)||typeof table!=='object'||!Object.keys(table).length||
        !Object.values(table).every(s=>typeof s==='string'&&s.length))throw Error('Invalid translation data')
      packs[lang]=table
    }finally{clearTimeout(timeout);requests.delete(lang)}
  })()
  requests.set(lang,request)
  return request
}
async function activate(lang:Locale,persist=false){
  selected=lang
  const token=++change
  let error=false
  try{await prepare(lang)}catch{error=true}
  if(token!==change)return
  if(persist){
    try{window.localStorage.setItem(key,lang)}catch{ /* Memory-only session */ }
    if(new URLSearchParams(window.location.search).has('lang')){
      const url=new URL(window.location.href)
      url.searchParams.delete('lang')
      history.replaceState(history.state,'',url)
    }
  }
  current=lang
  failed=error
  listeners.forEach(listener=>listener())
}
if(typeof window!=='undefined'){
  window.addEventListener('storage',event=>{
    if(event.key===key)void activate(normalizeLocale(event.newValue)??'ko')
  })
  window.addEventListener('online',()=>{if(failed)void activate(selected)})
}
export function setLocale(locale:Locale){return activate(locale,true)}
export const initLanguage=()=>activate(current)

export function uiCopy(value: string) {
  return wording(value).replace(/[◆◇★☆✦✧\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F]/gu,'')
    .replace(/(?:\.{2,}|…)+(?=\s*$)/u,'')
    .replace(/ *[•○◯●◦◎↗↖←‹›] */gu,' ').replace(/ *→ */gu,' – ').trim()
}
export function translate(locale: Locale, value: string, ...values: (string|number)[]) {
  const normalized=uiCopy(value)
  const row=Object.prototype.hasOwnProperty.call(dictionary,value)?dictionary[value]:Object.prototype.hasOwnProperty.call(dictionary,normalized)?dictionary[normalized]:undefined
  const template=row?.[locale==='ko'?2:locale==='en'?0:1] || sourceCopy(value,locale) || sourceCopy(normalized,locale) || normalized
  const line=uiCopy(template.replace(/\{(\d+)\}/g,(match,index:string) => values[Number(index)] === undefined ? match : String(values[Number(index)])))
  // A number or another React child may precede/follow a translated fragment.
  if (!line) return value.includes('·') ? ' ' : ''
  return (/^\s*·/u.test(value)?' ':'') + line + (/·\s*$/u.test(value)?' ':'')
}
export function t(value: string, ...values: (string|number)[]) {
  return translate(current,value,...values)
}
