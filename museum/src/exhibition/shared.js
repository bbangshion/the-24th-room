import { languages } from '../registry.js'

// Static edition content can be fetched again after a temporary network failure.
export async function readData(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Exhibition data: ${response.status}`)
  return response.json()
}

export const pick = (text,language) => Array.isArray(text) ? text[languages.indexOf(language)] : text
export const escape = value => String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
export function external(url,label) {
  return `<a class="text-link" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`
}

export function dateLabel(date, language) {
  return new Intl.DateTimeFormat({ko:'ko-KR',en:'en-GB',ja:'ja-JP'}[language],{
    timeZone:'UTC',year:'numeric',month:'short',day:'numeric'
  }).format(new Date(date + 'T00:00:00Z'))
}

export function dateMarkup(date,language) {
  return `<time datetime="${escape(date)}">${dateLabel(date,language)}</time>`
}

let styles
export function loadPrintStyles() {
  if (styles) return styles
  const link = document.createElement('link')
  link.href = new URL('print.css',import.meta.url)
  link.rel = 'stylesheet'
  styles = new Promise(resolve=>{
    link.addEventListener('load',resolve,{once:true})
    link.addEventListener('error',()=>{
      link.remove()
      styles = null
      resolve()
    },{once:true})
  })
  document.head.append(link)
  return styles
}
