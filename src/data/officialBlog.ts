export const blogRoot='https://www.triplescosmos.com/channels/L2NoYW5uZWxzLzIyODk2/B00001/posts'
export const blogSitemap='https://www.triplescosmos.com/sitemap/B00001-sitemap.xml'
export type BlogRef={id:string;slug:string;modified:string}
export type BlogPost=BlogRef & {title:string;published?:string;cover:string;photos:string[]}
export type BlogRelation={kind:'episode'|'shoot'|'cover'|'mv'|'signal'|'reaction'|'behind'|'concert'|'sameDay';id:string}
export type BlogCard=Omit<BlogPost,'photos'> & {count:number;revision:string;preview?:string;tags?:Record<string,number[]>;related?:BlogRelation[]}
export type BlogFeed={schema:1;posts:BlogCard[];lookup?:string}
export const postLink=(post:BlogRef)=>blogRoot+'/'+post.slug
export const postDay=(post:BlogCard|BlogPost)=>post.published||post.modified
export const validDay=(v:unknown):v is string=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v
export const blogImage=(s:unknown):s is string=>typeof s==='string' && s.length<=360 && !s.includes('..') &&
  /^https:\/\/cdn\.publishingkit\.net\/(?:upload\/[\w-]+\/)?[\w-][\w.-]+(?:\?consumerId=PUBL-22896-B00001-\d+)?$/.test(s)
export const validRef=(v:BlogRef)=>typeof v?.id==='string' && /^\d{1,16}$/.test(v.id) && typeof v.slug==='string' &&
  /^[\w-]{1,230}-\d+$/.test(v.slug) && v.slug.endsWith('-'+v.id) && validDay(v.modified)
function header(v:BlogPost|BlogCard){
  return validRef(v)&&typeof v.title==='string'&&v.title.trim().length>0&&v.title.length<=400&&
    (v.published===undefined||validDay(v.published))&&blogImage(v.cover)
}
export function validPhotos(rows:unknown):rows is string[]{
  return Array.isArray(rows)&&rows.length>0&&rows.length<=2000&&rows.every(blogImage)&&
    new Set(rows.map(s=>s.split('?')[0])).size===rows.length
}
export function validateCollection(v:{schema:number;posts:BlogPost[]}){
  if(v?.schema!==1||!Array.isArray(v.posts)||!v.posts.length||v.posts.length>5000||
    !v.posts.every(p=>header(p)&&validPhotos(p.photos))||new Set(v.posts.map(p=>p.id)).size!==v.posts.length)
    throw Error('Invalid blog snapshot')
  return v.posts
}
function validExtras(p:BlogCard){
  return (p.tags===undefined||!!p.tags&&typeof p.tags==='object'&&!Array.isArray(p.tags)&&Object.entries(p.tags).every(([k,ns])=>/^S(0[1-9]|1\d|2[0-4])$/.test(k)&&
    Array.isArray(ns)&&ns.length<=p.count&&ns.every(n=>Number.isInteger(n)&&n>=1&&n<=p.count)))&&
    (p.related===undefined||Array.isArray(p.related)&&p.related.length<=8&&p.related.every(v=>v?.kind==='concert'?validDay(v.id):
      ['episode','shoot','cover','signal','mv','behind','reaction','sameDay'].includes(v?.kind)&&/^[\w-]{11}$/.test(v.id)))
}
export function readBlogIndex(v:BlogFeed){
  if(v?.lookup!==undefined&&(typeof v.lookup!=='string'||!/^data\/blog\.find-[a-f0-9]{16}\.json$/.test(v.lookup)))throw Error('Invalid blog lookup')
  if(v?.schema!==1||!Array.isArray(v.posts)||!v.posts.length||v.posts.length>5000||
    !v.posts.every(p=>header(p)&&validExtras(p)&&Number.isSafeInteger(p.count)&&p.count>0&&p.count<=2000&&
    typeof p.revision==='string'&&/^[a-f0-9]{16}$/.test(p.revision)&&
    (p.preview===undefined||/^media\/blog\/[a-f0-9]{20}\.webp$/.test(p.preview)))||
    new Set(v.posts.map(p=>p.id)).size!==v.posts.length)throw Error('Invalid blog index')
  return v.posts
}
export const albumPath=(p:BlogCard)=>'data/blog/'+p.id+'-'+p.revision+'.json'
export const briefTitle=(s:string)=>s.replace(/^\[tripleS\]\s*(?:tripleS\s+)?/i,'').trim()||s
export const normalized=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\s_./·|<>-]+/gu,'')
export function filterPosts(rows:BlogCard[],query:string,date:string,order:string,titleFor:(post:BlogCard)=>string=p=>p.title,locale='ko') {
  const q=normalized(query)
  const list=rows.filter(p=>postDay(p).startsWith(date)&&(!q||normalized(p.title).includes(q)||normalized(titleFor(p)).includes(q)||
    normalized(p.slug).includes(q)||normalized(postDay(p)).includes(q)))
  return list.sort((a,b)=>{
    const byDate=postDay(b).localeCompare(postDay(a))||Number(b.id)-Number(a.id)
    if(order==='title')return briefTitle(titleFor(a)).localeCompare(briefTitle(titleFor(b)),locale,{numeric:true})||byDate
    return order==='old'?-byDate:byDate
  })
}
