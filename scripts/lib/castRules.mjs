// Only read evidence that identifies this record. Never promote a whole channel,
// unit roster, uploader name or album heading into per-frame appearances.
const idPattern = /^S(?:0[1-9]|1\d|2[0-4])$/
export const validRoster = list => Array.isArray(list) && list.length <= 24 &&
  new Set(list).size === list.length && list.every(id => typeof id==='string' && idPattern.test(id))
export const blocked = /instagram|instagr\.am|인스타|인별|cdninstagram|(?:^|[^a-z])(?:ig|igr|insta|igpost|igstory|ins)(?![a-z])|objekt|오브젝트|fromm|private|cosmo[ _-]*(live|chat|talk)/i
const group = /트리플\s*에스|트에스|triple\s*s(?![a-z])|トリプルエス|トリプルS|トエス/i
const ambiguous = /르세라핌|le\s*sserafim|아이즈원|iz\s*\*?\s*one|스테이씨|stayc|엔믹스|nmixx|뉴진스|newjeans|이달의\s*소녀|loona|케플러|kep1er|fromis|프로미스나인|wooah|우아!|class:y|클라씨|스페셜\s*mc/i
const context = /직[캠켐]|팬캠|세로캠|가로캠|fan[ -]?cam|focus|チッケム|인터뷰|interview|라디오|radio|직접캠|초대석|초대손님|게스트|출연|with\s|\bw\/|#|신인\s*김채연|secret[ _-]?base|concert|world tour|andless|kcon|축제|공연|페스티벌|music ?bank|showcase|쇼케이스|콘서트|live stage/i
const unsuitable = /리액션|reaction|재업|re-?upload|fan[ -]?edit|교차편집|cover dance|dance cover|커버댄스|mashup|가사|lyrics|모음집|매시업|언박싱|unboxing|\bremix\b|\bAI\s*cover/i
export function eligibleClip(title){
  return typeof title==='string' && title.length>1 && title.length<=300 &&
    !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(title) &&
    group.test(title) && !blocked.test(title) && !unsuitable.test(title) &&
    /직[캠켐]|팬캠|세로캠|포커스|fan[ -]?cam|face[ -]?cam|focus|チッケム|stage|무대|콘서트|concert|kcon|festival|축제|인터뷰|interview|라디오|radio|라이브|공연|페스티벌|world tour|showcase|show champion|엠카운트다운|music ?bank|인기가요|music show/i.test(title)
}
const normalize = t => t.normalize('NFKC').toLowerCase().trim()
const indexCache = new WeakMap()
function aliases(members){
  if(indexCache.has(members))return indexCache.get(members)
  const byName = new Map()
  for(const m of members){
    const names = [m.ko,m.en,m.ja,m.fullNameEn?.replace(/\s+/g,''),m.ja?.replace(/・/g,'')]
    if(m.ko?.length===3&&!['S09','S11'].includes(m.id))names.push(m.ko.slice(1))
    if(m.ja?.includes('・')&&m.id!=='S18')names.push(m.ja.split('・').at(-1))
    for(const name of names)if(name){
      const k=normalize(name)
      byName.set(k,byName.has(k)&&byName.get(k)!==m.id ? null : m.id)
    }
  }
  indexCache.set(members,byName)
  return byName
}
export function titleMembers(text,members,day,official=false){
  if(typeof text!=='string'||text.length>360||blocked.test(text)||ambiguous.test(text)||unsuitable.test(text))return []
  if(!official&&(!group.test(text)||!context.test(text)))return []
  const tokens=normalize(text)
    .replace(/트리플\s*에스|트에스|トリプルエス|트리플s|triple\s*s(?![a-z])|직[캠켐]|팬캠|세로캠|가로캠|fan[ -]?cam|チッケム|포커스|focus(ed)?\b/giu,' ')
    .replace(/・/gu,'').replace(/\bjoo\s+bin\b/g,'joobin').split(/[^\p{L}\p{N}]+/u)
  const lookup=aliases(members), names=new Set(), codes=new Set()
  for(const token of tokens){
    const id=lookup.get(token)
    // Do not match 린 inside 혜린, 설린, 어린이 or 챌린지.
    if(id)names.add(id)
    if(/^s(?:0[1-9]|1\d|2[0-4])$/.test(token))codes.add(token.toUpperCase())
  }
  if(codes.size&&names.size&&[...codes].some(id=>!names.has(id)))return []
  // S01 may also be season 01. Never use a season or episode number alone.
  if(!names.size&&codes.size&&/season|시즌|episode|\bep\b|[Ss]\d{2}[Ee]\d/i.test(text))return []
  if(!names.size&&codes.size&&!context.test(text))return []
  const found=names.size?names:codes
  const ids=members.filter(m=>found.has(m.id)&&(!day||!m.reveal||m.reveal<=day)).map(m=>m.id)
  return ids.length===found.size&&ids.length<=6?ids:[]
}
