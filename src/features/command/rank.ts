import { facets, outfit, sceneKey } from './scenes'
import type { Photo, Objekt, Video, Archive, Core, Latest, MemberId, Videos } from '../../data/model'
import type { BadgeIndex, GravityIndex } from '../../data/competitions'
import { searchText } from '../../data/search'
import copy from '../../i18n/record-copy.json'

export type SearchKind = 'member'|'dimension'|'photo'|'objekt'|'video'|'release'|'activity'|'gravity'|'episode'
export type Reason = 'title'|'member'|'year'|'ballad'|'live'|'badge'|'full'|'first'|'catalogue'|'outfit'|'period'|'near'
export interface SearchMatch {
  id:string; type:SearchKind; title:string; date?:string; members:MemberId[]
  dimension?:string; season?:string; reasons:Reason[]; era?:string; preview?:Photo|Objekt|Video
}
interface SearchDoc extends Omit<SearchMatch,'reasons'> {
  scene:string; stamp:number; titleKey:string; index:string; body:string; sortDate:string; tags:string[]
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
    const context=[item.era,item.dimension, item.dimension && groups.get(item.dimension),description].filter(Boolean).join(' ')
    const subject = item.members.map(id=>people.get(id)).filter(Boolean).join(' ')
    const scene=sceneKey([item.title,item.era,item.dimension,item.type==='video'?description:''].filter(Boolean).join(' '))
    docs.push({scene,era:item.era,preview:item.preview,stamp:item.date?.length===10?Date.parse(item.date):NaN,id:item.id,type:item.type,title:item.title,date:item.date,members:item.members,dimension:item.dimension,season:item.season,titleKey,body:searchText(context),index:searchText(`${localized(item.title)} ${context} ${subject} ${item.date ?? ''}`),
      tags:tags(`${item.title} ${context}`,marks),sortDate:sortDate || item.date || ''})
  }
  for(const member of core.members) add({id:member.id,type:'member',title:member.ko,date:member.reveal,members:[member.id],dimension:member.representative},
    `${member.en} ${member.ja} ${member.fullNameEn} ${member.room.title}`)
  for(const dim of core.dimensions) add({...dim,type:'dimension',dimension:dim.id},`${dim.highlight ?? ''} ${dim.kind}`, dim.members.length===24?['full']:[])
  for(const row of archive.photos) add({...row,type:'photo',date:row.date || row.year,preview:row},`${row.collection??''} ${row.origin ?? ''} photo 사진 写真`,
    ['photo',...outfit(row.id),...(row.collection?[row.collection]:[]),...(/콘셉트|concept/i.test(row.title)?['concept']:[]),...(/프로필|profile/i.test(row.title)?['profile']:[])])
  for(const row of archive.objekts) add({...row,type:'objekt',preview:row},`${row.era ?? ''} ${row.season} ${row.klass} ${row.serial} 포토카드 トレカ`)
  for(const row of videos.items) add({...row,type:'video',preview:row},`${row.broadcast?.show??''} ${row.broadcast?.song??''} ${row.era ?? ''} ${row.kind} ${row.channel ?? ''} ${row.signalKind ?? ''} ${row.official?'official 공식 公式':''}`,
    ['video',row.kind,...(row.fanFocus?['fanFocus']:[]),...(row.broadcast?['broadcast']:[]),...(/교복|制服|school uniform/i.test(row.title)?['uniform']:[]),...(row.kind==='stage'||row.kind==='fancam'||liveVideo.test(row.title)?['live']:[]),...(row.members.length===24?['full']:[]),...(row.kind==='stage'?['stage']:[])])
  for(const row of core.releases) add({...row,type:'release'},`${row.artist} ${row.tracks.map(track=>track.title).join(' ')}`,row.members.length===24?['full']:[])
  for(const row of latest.events) add({...row,type:'activity'},`${row.era ?? ''} ${row.detail ?? ''} ${row.type}`,
    [...(row.members.length===24?['full']:[]),...(['tour','broadcast'].includes(row.type)?['live']:[])])
  for(const row of gravity.items) add({id:row.id,type:'gravity',title:row.title,date:row.start.slice(0,10),members:row.members,dimension:row.targets.find(x=>x.type==='dimension')?.id},
    `${localized(row.topic ?? '')} ${localized(row.result ?? '')} ${row.category} ${row.polls.flatMap(poll=>poll.choices.map(choice=>choice.title)).join(' ')}`)
  for(const season of badges.seasons) for(const episode of season.episodes) add({
    id:episode.id,type:'episode',title:episode.title, date:episode.date, members:season.members,season:season.id,
  },`${season.title} ${season.number ?? ''} ${season.theme} ${localized(episode.rule ?? '')} ${localized(episode.place ?? '')} ${episode.rounds?.map(round=>round.label).join(' ') ?? ''}`,
  ['badge',...(episode.rounds?.length ? ['results'] : []),...(episode.steps?.length ? ['timeline'] : [])])
  const years=[...new Set(docs.map(row=>row.date?.slice(0,4)).filter((x):x is string=>!!x))].sort().reverse()
  const eras=[...new Set(docs.map(row=>row.era).filter((x):x is string=>!!x))].sort()
  return {docs,members:core.members,years,eras,groups:core.dimensions}
}

export interface SearchFilters {kind:string;member:string;dimension:string;era:string;year:string;record:string;page:number}
export type SearchRequest={id:number;base:string;query:string;semantic:boolean;filters?:SearchFilters}
export interface SearchReply {id:number;partial?:boolean;results?:SearchMatch[];failed?:boolean;total?:number;years?:string[];eras?:string[]}
export function searchPage(input:string,index:ReturnType<typeof makeSearchIndex>,semantic:boolean,f?:SearchFilters,translations?:ReadonlyMap<string,string>) {
  const query=searchText(input)
  const plan=facets(semantic?input:'',index.members)
  const {ids,terms,tags:needs,date,days,onlyPair}=plan
  const today=onlyPair?new Date(Date.now()+32400000).toISOString().slice(0,10):''
  let residual=semantic?plan.text:query
  const requested=semantic?(Object.keys(expressions) as (keyof typeof expressions)[]).filter(k=>expressions[k].test(residual)):[]
  const years=semantic?[...residual.matchAll(yearPattern)].map(m=>m[0].length===4&&!/[년年]/.test(m[0])?m[0]:'20'+m[0].slice(0,2)):[]
  if(semantic){
    for(const k of requested)residual=residual.replace(new RegExp(expressions[k].source,'giu'),' ')
    residual=residual.replace(yearPattern,' ').replace(taskWords,' ').replace(/(?:의|에서|을|를|가|은|는|の|を|년)(?=\s|$)/gu,' ')
  }
  const words=searchText(residual).split(' ').filter(Boolean)
  const first=requested.includes('first')
  const dim=f&&f.dimension!=='all'?index.groups.find(g=>g.id===f.dimension):undefined
  const rows:{doc:SearchDoc;rank:number;reasons:Reason[]}[]=[]
  const start=f?Math.max(0,f.page-1)*20:0,limit=f?20:12
  const exact=semantic?undefined:index.members.find(m=>[m.id,m.ko,m.en,m.ja,m.fullName,m.fullNameEn].some(a=>a&&searchText(a)===query))?.id
  let total=0
  if(!plan.invalid&&(!query||onlyPair||words.length||ids.length||terms.length||needs.length||date!==undefined||years.length||requested.length)){
    for(const doc of index.docs){
      if(f&&(f.kind!=='all'&&doc.type!==f.kind||f.record&&doc.id!==f.record||
        f.member!=='all'&&!doc.members.includes(f.member as MemberId)||
        f.era!=='all'&&doc.era!==f.era||f.year!=='all'&&doc.date?.slice(0,4)!==f.year||
        f.dimension!=='all'&&doc.dimension!==f.dimension&&!(doc.type==='member'&&dim?.members.includes(doc.members[0]))))continue
      if(!query){
        if(total>=start&&total<start+limit)rows.push({doc,rank:0,reasons:[]})
        total++
        continue
      }
      if(onlyPair&&(doc.type!=='video'||doc.members.length!==2||doc.members[0]===doc.members[1]||doc.date&&doc.date>today||(doc.preview as Video|undefined)?.unavailable))continue
      if(ids.length&&!ids.every(id=>doc.members.includes(id)))continue
      if(needs.length&&!needs.every(k=>doc.tags.includes(k)))continue
      if(terms.length&&!terms.every(key=>doc.scene.includes(' '+key+' ')))continue
      if(years.length&&!years.includes(doc.date?.slice(0,4)??''))continue
      const distance=date===undefined?0:Math.abs(doc.stamp-date)/86400000
      if(!Number.isFinite(distance)||distance>days)continue
      const translated=translations?.get(doc.title)
      if(words.length&&!words.every(word=>doc.index.includes(word)||translated?.includes(word)))continue
      if(!requested.every(key=>key==='first'||doc.tags.includes(key)))continue
      total++
      const reasons:Reason[]=[]
      let rank=doc.type==='member'&&doc.id===exact?51:1
      if(ids.length){
        reasons.push('member')
        rank+=doc.type==='member'?45:doc.members.length===ids.length?9:2
      }
      if(needs.length) reasons.push('outfit')
      if(terms.length) reasons.push('period')
      if(years.length) reasons.push('year')
      if(date!==undefined){reasons.push('near');rank-=distance*150;if(doc.tags.includes('broadcast'))rank+=18}
      if(doc.titleKey===query||translated===query){rank+=26;reasons.push('title')}
      else if(doc.titleKey.includes(query)||translated?.includes(query)){rank+=12;reasons.push('title')}
      for(const word of words)rank+=termWeight(word)*(doc.titleKey.includes(word)||translated?.includes(word)?5:doc.body.includes(word)?3:1.55)
      if(words.length&&!reasons.includes('title'))reasons.push(words.some(w=>doc.titleKey.includes(w)||translated?.includes(w))?'title':'catalogue')
      for(const key of requested){
        if(key==='first'){
          if(['activity','release','dimension'].includes(doc.type)&&doc.sortDate){rank+=20;reasons.push(key)}
          else rank-=7
        }else{
          reasons.push(key)
          if(key==='live'&&doc.type==='video')rank+=doc.tags.includes('stage')?10:3
          if(key==='badge'&&doc.type==='episode')rank+=15+(doc.tags.includes('results')?4:0)+(doc.tags.includes('timeline')?3:0)
        }
      }
      rows.push({doc,rank,reasons})
    }
  }
  if(query)rows.sort((a,b)=>b.rank-a.rank||(first?a.doc.sortDate.localeCompare(b.doc.sortDate):b.doc.sortDate.localeCompare(a.doc.sortDate))||a.doc.id.localeCompare(b.doc.id))
  const results=(query?rows.slice(start,start+limit):rows).map(({doc,reasons}):SearchMatch=>({
    id:doc.id,type:doc.type,title:doc.title,date:doc.date,members:doc.members,dimension:doc.dimension,
    season:doc.season,reasons,era:doc.era,preview:f?doc.preview:undefined
  }))
  return {results,total,eras:f?index.eras:undefined,years:f?index.years:undefined}
}
export function rankSearch(input:string,index:ReturnType<typeof makeSearchIndex>,semantic:boolean){
  return searchText(input)?searchPage(input,index,semantic).results:[]
}
