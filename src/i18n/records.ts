import { memberIndex, members } from '../data/catalog'
import type { Activity, Member, MemberId } from '../data/model'
import { getLocale, t, translate, uiCopy } from './locale'
import type { Locale } from './locale'

export function memberName(member: Member, locale: Locale = getLocale()) { return uiCopy(member[locale]) }
export function memberFullName(member: Member, locale: Locale = getLocale()) {
  return locale==='ko' ? member.fullName : locale==='en' ? member.fullNameEn : uiCopy(member.ja)
}
export function nameFor(id: MemberId, locale: Locale = getLocale()) {
  const member=memberIndex.get(id)
  return member ? memberName(member,locale) : id
}
export function memberNames(ids: readonly MemberId[], locale: Locale = getLocale()) {
  return ids.length===24 ? translate(locale,'tripleS 24인') : ids.map(id=>nameFor(id,locale)).join(' ')
}
export function optionsForMembers(locale: Locale = getLocale()) {
  return members.map(member=>[member.id,`${member.id} ${memberName(member,locale)}`] as const)
}
const cities:Record<string,string>={Vancouver:'バンクーバー','Los Angeles':'ロサンゼルス','Fort Worth':'フォートワース',Chicago:'シカゴ','New York':'ニューヨーク',Toronto:'トロント',Tokyo:'東京',Macau:'マカオ',Taipei:'台北',Seoul:'ソウル'}
function gravityJapanese(text:string) {
  if (/Encore Gravity/.test(text)) {
    const city=Object.keys(cities).find(place=>text.includes(` in ${place} `))
    const day=text.match(/Day\s*(\d+)/i)?.[1]
    const show=text.match(/Show\s*(\d+)/i)?.[1]
    if(city)return `ANDLESS ${cities[city]}${day?` ${day}日目`:show?` 第${show}公演`:''} アンコール投票`
  }
  if (/Gravity|Awards/.test(text)) {
    const phrases:[RegExp,string][]=[
      [/Grand Gravity/g,'Grand Gravity'],[/Event Gravity/g,'Event Gravity'],[/Encore/g,'アンコール'],[/Winter Cover Unit Song/g,'冬のユニットカバー曲'],
      [/Winter Cover Unit/g,'冬のカバーユニット'],[/Visual Director/g,'ビジュアルディレクター'],[/Title Track/g,'タイトル曲'],[/Leader/g,'リーダー'],
      [/Ballad Dimension/g,'バラードディメンション'],[/Opening Outfit Concept/g,'オープニング衣装案'],[/Cover Stage/g,'カバーステージ'],
      [/Unit Stage/g,'ユニットステージ'],[/Performance(?: Video)?/g,'パフォーマンス'],[/Character Name/g,'キャラクター名'],
      [/Character/g,'キャラクター'],[/Stage Name/g,'活動名'],[/Special MD/g,'特別グッズ'],[/Song of the Year/g,'年間楽曲'],
      [/SIGNAL of the Year/g,'年間 SIGNAL'],[/\bsong\b/gi,'楽曲'],[/\bDay\s*(\d+)/g,'$1日目'],
      [/\bChapter\s*(\d+)/g,'第$1章'],[/Gravity Novel/g,'Gravity 小説'],[/\bFinals?\b/g,'決勝'],
      [/Best Couple/g,'ベストカップル'],[/Most Improved/g,'成長賞'],[/Japan Dimension/g,'日本ディメンション'],
    ]
    return phrases.reduce((value,[pattern,replacement])=>value.replace(pattern,replacement),text)
  }
  return text
}

const knownNames=new Map(members.map(member=>[member.ko,member]))
const namePattern=new RegExp(`(?<![\\p{L}\\p{N}])(${members.map(member=>member.ko).sort((a,b)=>b.length-a.length).join('|')})(?=$|[\\s·,()/|]|[은는이가을를의와과])`,'gu')
export function recordText(value?: string, locale: Locale = getLocale()) {
  if (!value) return ''
  const direct=translate(locale,value)
  if(locale==='ko' || direct!==uiCopy(value)) return direct
  const names=direct.replace(namePattern,(name)=>knownNames.get(name)?.[locale] || name)
  return locale==='ja' ? gravityJapanese(names) : names
}

export function activityTitle(item: Activity) {
  if (item.members.length===1) {
    if (item.id.startsWith('birthday-')) return t('{0} 생일',nameFor(item.members[0]))
    if (item.id.startsWith('anniversary-')) {
      const year=item.title.match(/(\d+)주년/)?.[1]
      if (year) return t('{0} 멤버 공개 {1}주년',nameFor(item.members[0]),year)
    }
  }
  return recordText(item.title)
}
