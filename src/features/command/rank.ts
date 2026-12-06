import type { Archive, Core, Latest, MemberId, Videos } from '../../data/model'
import type { BadgeIndex, GravityIndex } from '../../data/competitions'
import { searchText } from '../../data/search'
import copy from '../../i18n/record-copy.json'

export type SearchKind = 'member'|'dimension'|'photo'|'objekt'|'video'|'release'|'activity'|'gravity'|'episode'
export type Reason = 'title'|'member'|'year'|'ballad'|'live'|'badge'|'full'|'first'|'catalogue'
export interface SearchMatch {
  id:string; type:SearchKind; title:string; date?:string; members:MemberId[]
  dimension?:string; season?:string; reasons:Reason[]
}
interface SearchDoc extends Omit<SearchMatch,'reasons'> {
  titleKey:string; index:string; body:string; sortDate:string; tags:string[]
}
interface Inputs { core:Core; archive:Archive; videos:Videos; latest:Latest; gravity:GravityIndex; badges:BadgeIndex }

const editions=copy as Record<string,string[]>
const localized=(value:string)=>[value,...(editions[value] ?? [])].join(' ')
const expressions = {
  ballad:/ballad|バラード|발라드|\baria\b|\baura\b|아리아|아우라|アリア|オーラ/i,
  live:/\bstages?\b|\blive\b|\bperformances?\b|무대|공연|라이브|ステージ|ライブ|公演/i,
  badge:/badge\s*war|배지\s*전쟁|뱃지\s*전쟁|バッジ\s*戦争|バッジ\s*ウォー/i,
  full:/\bot\s*24\b|full[-\s]*(?:lineup|group)|all\s*24|완전체|24\s*인|完全体|24\s*人|assemble\s*24/i,
  first:/\bfirst\b|\bdebut\b|earliest|첫\s*(?:활동|무대|공연|앨범)|첫|데뷔|初(?:活動|舞台|公演|披露)?|デビュー/i,
} satisfies Partial<Record<Reason,RegExp>>
const taskWords = /\b(?:episode|episodes|unit|units|group|activity|activities|moments|look|looking|find|which|show|me|the|for|where|did|appear|of|in|please)\b|유닛|에피소드|활약|찾아(?:줘|주세요)?|찾고\s*싶어|활동|기록|에서|했던|보고\s*싶어|ユニット|エピソード|活躍|活動|見たい|探して/giu
const yearPattern = /(?:19\d{2}|20\d{2})(?!\d)|(?<!\d)(?:2[2-9]|3[0-9])\s*[년年]/g
const liveVideo = /stage|performance|concert|live|무대|공연|콘서트|춤|ライブ|公演/i
const termWeight = (word:string) => word.length < 2 ? 0 : /[가-힣\u3040-\u30ff]/.test(word) ? 1.6 : 1
const compact = (value:string) => searchText(value).replaceAll(' ','')
const tags = (text:string, flags:string[] = []) => [...new Set([
  ...flags,
  ...Object.entries(expressions).filter(([key,pattern])=>key!=='first' && pattern.test(text)).map(([key])=>key),
])]

export function makeSearchIndex({core,archive,videos,latest,gravity,badges}: Inputs) {
  const people = new Map(core.members.map(member=>[member.id,[member.ko,member.en,member.ja,member.fullName,member.fullNameEn,member.id].join(' ')]))
  const groups = new Map(core.dimensions.map(dim=>[dim.id,[dim.title,dim.highlight].filter(Boolean).join(' ')]))
  const docs: SearchDoc[] = []
  const add=(item:Omit<SearchMatch,'reasons'>, description:string, marks:string[]=[], sortDate?:string)=>{
    const titleKey=searchText(item.title)
    const context=[item.dimension, item.dimension && groups.get(item.dimension),description].filter(Boolean).join(' ')
    const subject = item.members.map(id=>people.get(id)).filter(Boolean).join(' ')
    docs.push({id:item.id,type:item.type,title:item.title,date:item.date,members:item.members,dimension:item.dimension,season:item.season,titleKey,body:searchText(context),index:searchText(`${localized(item.title)} ${context} ${subject} ${item.date ?? ''}`),
      tags:tags(`${item.title} ${context}`,marks),sortDate:sortDate || item.date || ''})
  }
  for(const member of core.members) add({id:member.id,type:'member',title:member.ko,date:member.reveal,members:[member.id],dimension:member.representative},
    `${member.en} ${member.ja} ${member.fullNameEn} ${member.room.title}`)
  for(const dim of core.dimensions) add({...dim,type:'dimension'},`${dim.highlight ?? ''} ${dim.kind}`, dim.members.length===24?['full']:[])
  for(const row of archive.photos) add({...row,type:'photo',date:row.date || row.year},`${row.era ?? ''} ${row.origin ?? ''} photo 사진 写真`)
  for(const row of archive.objekts) add({...row,type:'objekt'},`${row.era ?? ''} ${row.season} ${row.klass} ${row.serial} 포토카드 トレカ`)
  for(const row of videos.items) add({...row,type:'video'},`${row.era ?? ''} ${row.kind} ${row.channel ?? ''} ${row.signalKind ?? ''} ${row.official?'official 공식 公式':''}`,
    [...(row.kind==='stage'||row.kind==='fancam'||liveVideo.test(row.title)?['live']:[]),...(row.members.length===24?['full']:[]),...(row.kind==='stage'?['stage']:[])])
  for(const row of core.releases) add({...row,type:'release'},`${row.artist} ${row.tracks.map(track=>track.title).join(' ')}`,row.members.length===24?['full']:[])
  for(const row of latest.events) add({...row,type:'activity'},`${row.era ?? ''} ${row.detail ?? ''} ${row.type}`,
    [...(row.members.length===24?['full']:[]),...(['tour','broadcast'].includes(row.type)?['live']:[])])
  for(const row of gravity.items) add({id:row.id,type:'gravity',title:row.title,date:row.start.slice(0,10),members:row.members,dimension:row.targets.find(x=>x.type==='dimension')?.id},
    `${localized(row.topic ?? '')} ${localized(row.result ?? '')} ${row.category} ${row.polls.flatMap(poll=>poll.choices.map(choice=>choice.title)).join(' ')}`)
  for(const season of badges.seasons) for(const episode of season.episodes) add({
    id:episode.id,type:'episode',title:episode.title, date:episode.date, members:season.members,season:season.id,
  },`${season.title} ${season.number ?? ''} ${season.theme} ${localized(episode.rule ?? '')} ${localized(episode.place ?? '')} ${episode.rounds?.map(round=>round.label).join(' ') ?? ''}`,
  ['badge',...(episode.rounds?.length ? ['results'] : []),...(episode.steps?.length ? ['timeline'] : [])])
  return {docs, members:core.members}
}

export function rankSearch(input:string, index:ReturnType<typeof makeSearchIndex>, semantic:boolean) {
  const query=searchText(input)
  if (!query) return []
  const requested=semantic ? (Object.keys(expressions) as (keyof typeof expressions)[]).filter(key=>expressions[key].test(query)) : []
  const years=semantic ? [...query.matchAll(yearPattern)].map(m=>m[0].length===4 && !/[년年]/.test(m[0])?m[0]:`20${m[0].slice(0,2)}`) : []
  const named = index.members.filter(member=>{
    const text=` ${query} `
    return [member.id,member.en,member.fullNameEn].some(name=>text.includes(` ${searchText(name)} `)) ||
      [member.fullName,member.ko,member.ja].some(name=>name.length>1 && (name.length===2 ? text.includes(` ${searchText(name)} `) || text.includes(` ${searchText(name)}의 `) : compact(query).includes(compact(name))))
  })
  let residual = semantic ? query.replace(yearPattern,' ') : query
  if (semantic) for (const key of requested) residual = residual.replace(new RegExp(expressions[key].source,'giu'),' ')
  if (semantic) {
    // Strip complete intent phrases before short particles to keep artist and track names intact.
    residual = residual.replace(taskWords,' ').replace(/(?:의|에서|을|를|가|은|는|の|を)(?=\s|$)/gu,' ')
  }
  for (const member of semantic ? named : []) {
    for (const alias of [member.ko,member.en,member.ja,member.fullName,member.fullNameEn,member.id]) {
      const value=searchText(alias)
      const at=residual.indexOf(value)
      if (value && at>=0) residual=residual.slice(0,at)+' '+residual.slice(at+value.length)
    }
  }
  const words=[...new Set(searchText(residual).split(' ').filter(Boolean))]
  const exactPeople=new Set(named.filter(member=>[member.id,member.en,member.fullNameEn,member.fullName,member.ko,member.ja].some(alias=>searchText(alias)===query)).map(member=>member.id))
  const rows: {doc:SearchDoc;rank:number;reasons:Reason[]}[]=[]
  const singleIntent = requested.some(key=>key!=='first') || named.length || years.length
  for (const doc of index.docs) {
    const reasons:Reason[]=[]
    let rank=0
    if (semantic && years.length) {
      if (!doc.date || !years.includes(doc.date.slice(0,4))) continue
      rank+=5; reasons.push('year')
    }
    if (semantic && named.length) {
      const matched=named.filter(person=>doc.members.includes(person.id)).length
      if (!matched) continue
      rank+=9+matched*2
      if (doc.type==='member') rank+=8
      reasons.push('member')
    }
    if (doc.type==='member' && exactPeople.has(doc.members[0])) {
      rank+=42
      if (!reasons.includes('member'))reasons.push('member')
    }
    if (doc.titleKey===query) {rank+=26;reasons.push('title')}
    else if (doc.titleKey.includes(query)) {rank+=12;reasons.push('title')}
    const matchedWords=words.filter(word=>doc.index.includes(word))
    if (!semantic && matchedWords.length!==words.length) continue
    if (words.length && !singleIntent && !matchedWords.length) continue
    if (words.length && named.length===0 && !matchedWords.length && !requested.some(value=>value==='ballad'||value==='badge'||value==='full')) continue
    for (const word of matchedWords) {
      rank+=termWeight(word) * (doc.titleKey.includes(word)?5:doc.body.includes(word)?3:1.55)
    }
    if (matchedWords.length && !reasons.includes('title')) reasons.push(matchedWords.some(w=>doc.titleKey.includes(w))?'title':'catalogue')
    if (semantic) {
      for (const key of requested.filter(value=>value!=='first')) {
        if (doc.tags.includes(key)) { rank+=key==='badge' || key==='ballad' || key==='full' ? 13 : 8; reasons.push(key) }
        else if (key==='ballad' || key==='badge' || key==='full') { rank=-1; break }
        else rank-=4
      }
      if (rank<0 || requested.length && !reasons.length) continue
      if (requested.includes('live') && doc.type==='video') rank+=doc.tags.includes('stage')?10:3
      if (requested.includes('badge') && doc.type==='episode') rank+=15+(doc.tags.includes('results')?4:0)+(doc.tags.includes('timeline')?3:0)
      if (requested.includes('first')) {
        if (['activity','release','dimension'].includes(doc.type)) {
          rank+=12; reasons.push('first')
          if (doc.type==='activity' && !doc.sortDate) rank-=14
        } else rank-=7
      }
    }
    if (rank>0) rows.push({doc,rank,reasons:[...new Set(reasons)]})
  }
  rows.sort((a,b)=>b.rank-a.rank || (requested.includes('first')?a.doc.sortDate.localeCompare(b.doc.sortDate):b.doc.sortDate.localeCompare(a.doc.sortDate)) || a.doc.id.localeCompare(b.doc.id))
  return rows.slice(0,12).map(({doc,reasons}):SearchMatch=>({
    id:doc.id,type:doc.type,title:doc.title,date:doc.date,members:doc.members,dimension:doc.dimension,season:doc.season,reasons,
  }))
}
