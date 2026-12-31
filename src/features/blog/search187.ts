import {normalized,postDay} from '../../data/officialBlog.ts'
import type {BlogCard} from '../../data/officialBlog'
import type {Member} from '../../data/model'

const compact=(s:string)=>s.normalize('NFKC').trim().toLowerCase().replace(/[\s・]/gu,'')
export function aliases(m:Member){
  const forms=[m.ko,m.en,m.fullName,m.fullNameEn,m.ja,m.id]
  if(m.ko.length===3&&m.ko===m.fullName)forms.push(m.ko.slice(1),m.ja.split('・').at(-1)!)
  if(m.index<10)forms.push('S'+Number(m.id.slice(1)))
  if(m.id==='S20')forms.push('Sion','Park Sion')
  if(m.id==='S23')forms.push('해린')
  return [...new Set(forms.filter(Boolean))]
}
export function byName(members:Member[],q:string){
  const name=compact(q.replace(/^#/,''))
  return name?members.find(m=>aliases(m).some(a=>compact(a)===name)):undefined
}
export function mention(m:Member){
  const patterns=aliases(m).map(a=>{
    const s=a.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&').replace(/[ ・]/g,'[ ・]*')
    if(/[가-힣]/.test(a))return '(?:^|[^가-힣])'+s+(a.length===1?'(?=$|[^가-힣]|[이가은는을를과와의도에만한])':'')
    if(/[ァ-ヶ]/.test(a))return '(?:^|[^ァ-ヶ])'+s+'(?![ァ-ヶ])'
    return '(?:^|[^a-z0-9])'+s+'(?![a-z0-9])'
  })
  return new RegExp(patterns.join('|'),'iu')
}
// A title such as "From S19 ~ S24" includes all members in that interval.
// Ranges describe an article and never create individual photo tags.
function inTitleRange(text:string,m:Member){
  for(const [,first,last] of text.matchAll(/(?:^|[^a-z0-9])S(0?[1-9]|1\d|2[0-4])\s*[~–—-]\s*S(0?[1-9]|1\d|2[0-4])(?![a-z0-9])/giu)){
    if(+first<=m.index&&m.index<=+last)return true
  }
  return false
}
export function findArticles(sorted:BlogCard[],query:string,member:Member|undefined,bodies:Record<string,string>,
                             title:(p:BlogCard)=>string,only:boolean){
  const q=normalized(query),match=member&&mention(member)
  return sorted.flatMap(post=>{
    const positions=member?post.tags?.[member.id]||[]:[]
    if(only&&member&&!positions.length)return []
    if(!member&&!q)return [{post,positions,body:false}]
    const heading=match&&member?match.test(post.title.normalize('NFKC'))||inTitleRange(post.title.normalize('NFKC'),member):
      [post.title,title(post),post.slug,postDay(post)].some(s=>normalized(s).includes(q))
    const text=bodies[post.id]||''
    const body=match?match.test(text.normalize('NFKC')):normalized(text).includes(q)
    return positions.length||heading||body?[{post,positions,body}]:[]
  })
}
