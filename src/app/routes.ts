import { useSyncExternalStore } from 'react'

export const sections = ['home','exhibition','members','archive','objekt','media','lab','my'] as const
export type Section = typeof sections[number]
export interface IntranetRoute { section: Section; part?: string; detail?: string; query: URLSearchParams; missing: boolean; legacy?: string }
const isSection = (value: string): value is Section => (sections as readonly string[]).includes(value)
export function readRoute(hash: string): IntranetRoute {
  const [path, query=''] = hash.replace(/^#\/?/, '').split('?')
  const [segment = 'home', part, detail] = path.replace(/\/$/, '').split('/').filter(Boolean).map(part => {
    try { return decodeURIComponent(part) } catch { return part }
  })
  const params = new URLSearchParams(query)
  if (/^s(?:0[1-9]|1\d|2[0-4])$/i.test(segment)) return {section:'exhibition',part:segment.toUpperCase(),query:params,missing:false}
  if (['map','entrance','ending','exhibitions'].includes(segment) || (segment==='room' && part)) {
    return {section:'exhibition',part:segment==='room'?part?.toUpperCase():undefined,query:params,missing:false}
  }
  const original = ['atrium','constellation','dual','personal','collector','studio','cinema','time-gallery','live-museum','finale','room00','s00','tours','book']
  if (original.includes(segment) || (segment==='exhibition' && part && !/^s(?:0[1-9]|1\d|2[0-4])$/i.test(part)) ||
      (segment==='objekt' && !!part && !['catalog','owned','binder','wish','worldcup','live'].includes(part))) {
    return {section:'exhibition',query:params,missing:false,legacy:path}
  }
  const aliases: Record<string, string> = {signal:'media',gravity:'archive',schedule:'archive','badge-war':'media',portraits:'exhibition'}
  const candidate = aliases[segment] || segment
  return { section: isSection(candidate)?candidate:'home', part: part || (['gravity','schedule','badge-war'].includes(segment)?segment:undefined), detail, query:params, missing:!isSection(candidate) }
}
export function href(section: Section, part?: string, query?: Record<string,string>, detail?: string) {
  const parts=[section,part,detail].filter(Boolean).map(path => encodeURIComponent(path!))
  const search=query?new URLSearchParams(query).toString():''
  return `#/${parts.join('/')}${search?'?'+search:''}`
}
const subscribe = (callback: () => void) => {
  window.addEventListener('hashchange',callback)
  window.addEventListener('popstate',callback)
  return () => {
    window.removeEventListener('hashchange',callback)
    window.removeEventListener('popstate',callback)
  }
}
const readLocation = () => window.location.href
export function useRoute() {
  const url = new URL(useSyncExternalStore(subscribe,readLocation))
  const share = url.searchParams.get('share')
  return readRoute(!url.hash && share!==null ? href('my','shared',{share}) : url.hash)
}
