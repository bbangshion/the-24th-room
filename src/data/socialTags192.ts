import type {Member,MemberId} from './model'
import {availableInstagramAsset,type InstagramPost} from './instagramSchema.mjs'

// Shared by the build and the fresh Instagram feed. Never infer a name from a substring.
export function makeTagReader192(members:readonly Member[]){
 const aliases=new Map<string,MemberId>()
 const numbers=new Map(members.map(m=>[m.id,m]))
 for(const m of members){
  const short=m.ko.length===3&&!['카에데','코토네'].includes(m.ko)?m.ko.slice(1):null
  for(const name of [m.ko,m.en,m.ja,short])if(name)aliases.set(name.normalize('NFKC').toLowerCase(),m.id)
 }
 return (caption:string)=>{
  const text=caption.normalize('NFKC').toLowerCase(),ids=new Set<MemberId>()
  for(const match of text.matchAll(/#([\p{L}\p{N}_]+)/gu)){
   const id=aliases.get(match[1])
   if(id)ids.add(id)
  }
  for(const tag of text.matchAll(/(?:^|\s)s(0?[1-9]|1\d|2[0-4])\s+([a-z]+)(?![\p{L}\p{N}_])/gu)){
   const m=numbers.get(('S'+tag[1].padStart(2,'0')) as MemberId)
   if(m?.en.toLowerCase()===tag[2])ids.add(m.id)
  }
  return [...ids]
 }
}

export function memberKind192(p:InstagramPost){
 if(p.kind==='video')return p.permalink.startsWith('https://www.instagram.com/reel/')?'reel':null
 return p.assets[0]?.kind==='image'&&p.permalink.startsWith('https://www.instagram.com/p/')?'photo':null
}

export function instagramOrder192(a:InstagramPost,b:InstagramPost){
 return (b.timestamp??b.day).localeCompare(a.timestamp??a.day)||a.id.localeCompare(b.id)
}

export function keepInstagramAssets(existing:InstagramPost|undefined,post:InstagramPost,now:Date|number):InstagramPost {
  if (!existing || existing.source!==post.source || existing.kind!==post.kind) return post
  if (!post.assets.length) return {...post,assets:existing.assets}
  if (post.kind==='carousel' && post.assets.length<existing.assets.length && post.assets.length!==1) return {...post,assets:existing.assets}
  const assets=post.assets.map((next,i)=>{
    const old=existing.assets[i]
    if (!old || old.kind!==next.kind) return next
    const prefer=(fresh?:string,last?:string)=>availableInstagramAsset(fresh,+now) ?? availableInstagramAsset(last,+now) ?? fresh ?? last
    return {kind:next.kind,preview:prefer(next.preview,old.preview),original:prefer(next.original,old.original)}
  })
  if (post.kind==='carousel' && assets.length===1) assets.push(...existing.assets.slice(1))
  return {...post,assets}
}

// A short overlay never removes unrelated posts, a complete album, or a higher quality frame.
export function mergeInstagram192(history:InstagramPost[],updates:InstagramPost[],now=Date.now()){
 const rows=new Map(history.map(p=>[p.id,p]))
 for(const p of updates){
  const old=rows.get(p.id)
  if(old&&(old.day!==p.day||old.permalink!==p.permalink||old.kind!==p.kind||p.source!=='meta'))continue
  rows.set(p.id,old===p?p:keepInstagramAssets(old,p,now))
 }
 return [...rows.values()].sort(instagramOrder192)
}
