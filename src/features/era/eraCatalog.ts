import raw from '../../../content/era-replay.json'
import type { MemberId } from '../../data/model'
import type { Locale } from '../../i18n/locale'
import { dimensionIndex } from '../../data/catalog'
import { href } from '../../app/routes'
import { getLocale, uiCopy } from '../../i18n/locale'
import { matchWords, searchText } from '../../data/search'
import { memberNames } from '../../i18n/records'

type EditorialCopy=Record<Locale,string>
export type EraKind='signal'|'stage'|'gravity'|'release'|'event'
export type EraRecord={
  id:string;kind:EraKind;ref:string;date:string;title:EditorialCopy;note?:EditorialCopy
  members?:MemberId[];unit?:string;seconds?:number
}
export type EraEdition={
  id:string;title:string;kicker:string;cover:string;artwork:string;artworkSource:string;unit:string;intro:EditorialCopy
  columns?:string[];records:EraRecord[];shows?:{event:string;polls:string[]}[]
}
export const eras=raw as EraEdition[]
export const eraIndex=new Map(eras.map(edition=>[edition.id,edition]))
export const entryTitle=(copy:EditorialCopy)=>uiCopy(copy[getLocale()])
export const eraRoute=(edition:string,chapter?:string,view?:string)=>href('archive','era',{
  edition,...(chapter?{chapter}:{}),...(view?{view}:{}),
})
export const sceneMode=(entry:EraRecord)=>entry.kind==='signal' || entry.kind==='stage'
export const membersOf=(entry:EraRecord)=>entry.members ?? (entry.unit ? dimensionIndex.get(entry.unit)?.members ?? [] : [])
export const matchesScene=(entry:EraRecord,q:string)=>matchWords(searchText([
  ...Object.values(entry.title),entry.id,entry.unit,entry.date,
  membersOf(entry).join(' '),memberNames(membersOf(entry)),
].filter(Boolean).join(' ')),q)
export function videoTime(seconds:number) {
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
