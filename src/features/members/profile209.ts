import type {Member} from '../../data/model'
import {searchText,matchWords} from '../../data/search'
import {L} from '../../i18n/inline183'
import official from './official209.json'
import first from './facts01.json'
import middle from './facts09.json'
import last from './facts17.json'

const notes={...first,...middle,...last}
export function profile209(m:Member) {
  const id=m.id as keyof typeof notes
  const entry=notes[id], bio=official[id]
  const [ko,en,ja]=entry.hobby
  const alias='alias' in entry ? entry.alias : ''
  const aliasSource='aliasSource' in entry ? entry.aliasSource : ''
  return {...entry,...bio,alias,aliasSource,interest:L(ko,en,ja)}
}
export function match209(m:Member,query:string) {
  const s=query.normalize('NFKC').trim()
  if(!s)return true
  const n=s.match(/^#?s?\s*(\d{1,2})$/i)
  if(n)return m.index===Number(n[1])
  const {nick,alias,hobby,mbti}=profile209(m)
  const index=searchText([m.id,'S'+m.index,m.ko,m.en,m.ja,m.fullName,m.fullNameEn,nick,alias,
    ...hobby,mbti,m.representative,m.colorName].join(' '))
  return matchWords(index,s)||index.replaceAll(' ','').includes(searchText(s).replaceAll(' ',''))
}
