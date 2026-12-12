import { dimensionIndex, memberIndex, namesOf } from './catalog'
import type { MemberId } from './model'

export const searchText = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim()
export function matchWords(index: string, input: string) {
  return searchText(input).split(' ').filter(Boolean).every(token=>index.includes(token))
}
export function recordIndex(record: { title?:string;broadcast?:{show:string;song:string};members?:MemberId[];era?:string;dimension?:string;channel?:string;detail?:string;serial?:string;season?:string;klass?:string;date?:string;year?:string }) {
  const dimension=record.dimension?dimensionIndex.get(record.dimension):undefined
  return searchText([record.title,record.broadcast?.show,record.broadcast?.song,record.era,dimension?.title,dimension?.highlight,record.channel,record.detail,record.season,record.klass,record.serial,record.date,record.year,
    record.members?.join(' '),record.members?.map(id=>memberIndex.get(id)?.en).join(' '),record.members?namesOf(record.members):''].filter(Boolean).join(' '))
}
export function sortedOptions(values:(string|undefined)[],order:'asc'|'desc'='asc'): [string,string][] {
  return [...new Set(values.filter((item):item is string=>!!item))].sort((a,b)=>(order==='asc'?1:-1)*a.localeCompare(b,'ko',{numeric:true})).map(value=>[value,value])
}
