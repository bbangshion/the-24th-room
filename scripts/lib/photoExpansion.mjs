import seed from '../../content/member-photos/expanded.json' with {type:'json'}
import commons from '../../content/member-photos/commons.json' with {type:'json'}
import {createHash} from 'node:crypto'
import {validDay,blogImage,postLink,validRef} from '../../src/data/officialBlog.ts'
import {sortNewest} from './records.mjs'
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,24)
const solo={'785419':'S23','767809':'S13','762993':'S17','762894':'S19','756495':'S14','756493':'S23','756492':'S01','756459':'S17','756457':'S14','756456':'S22','756452':'S05','756450':'S01','756447':'S04','756390':'S01'}
export function isExtension(p){return p.id.startsWith('gallery7-')}
function file(p){
 for(const path of [p.original,p.image,p.source])try{
  const url=new URL(path)
  if(url.hostname==='static.wikia.nocookie.net')return decodeURIComponent(url.pathname.split('/revision/')[0].split('/').pop()).replaceAll(' ','_')
  if(url.hostname==='triples.fandom.com'&&url.pathname.startsWith('/wiki/File:'))return decodeURIComponent(url.pathname.slice(11)).replaceAll(' ','_')
 }catch{}
 return ''
}
export function stamped(s){
 const m=s.match(/(?:^|[_-])(?:20)?(2[2-9])([01]\d)([0-3]\d)(?:[_ .-]|$)/)
 if(!m)return
 const d='20'+m.slice(1).join('-')
 return validDay(d)?d:undefined
}
function category(n){
 if(/polaroid/i.test(n))return 'polaroid'
 if(/sns|instagram|twitter|twt|[-_]TSO[-_]|ootd/i.test(n))return 'sns'
 if(/performance|showcase|concert|music_show|stage|mcountdown|inkigayo|[-_]MBC[-_]/i.test(n))return 'stage'
 if(/magazine|pictorial|editorial|photobook/i.test(n))return 'editorial'
 if(/concept|profile|teaser|reveal|promotional/i.test(n))return 'concept'
 if(/behind|jacket|shoot|snap|_bts|_mv_|fanmeet|fansign/i.test(n))return 'behind'
 return 'archive'
}
export function expandPhotos(previous,core,blog,day){
 const roster=new Map(core.members.map(m=>[m.id,m]))
 const media=new Set(),hashes=new Set(),names=new Set()
 const out=previous.filter(p=>!isExtension(p)).map(p=>{
  const n=file(p)
  if(n)names.add(n.toLowerCase())
  for(const url of [p.image,p.original])if(url)media.add(url.split('?')[0])
  const d=stamped(n)
  const updated={...p}
  if(!p.date&&d&&d<=day&&p.members.every(id=>roster.get(id)?.reveal<=d))Object.assign(updated,{date:d,year:d.slice(0,4)})
  if(n&&category(n)==='sns'&&(!p.collection||['behind','archive'].includes(p.collection))&&p.origin==='wiki-portraits')updated.collection='sns'
  return updated
 })
 function add(url,source,ids,stamp,origin,title,collection,credit,key,thumb){
  if(media.has(url.split('?')[0])||hashes.has(key)||stamp&&(!validDay(stamp)||stamp>day)||ids.some(id=>!roster.has(id)||stamp&&stamp<roster.get(id).reveal))return
  hashes.add(key);media.add(url.split('?')[0])
  out.push({id:'gallery7-'+hash(key),kind:'photo',members:ids,title:title.slice(0,180),source,origin,reference:true,credit,collection,...(stamp?{date:stamp,year:stamp.slice(0,4)}:{}),original:url,...(thumb?{image:thumb}:{image:url})})
 }
 for(const [n,ids,d,url,src,sha] of seed){
  if(names.has(n.toLowerCase())||!url.startsWith('https://static.wikia.nocookie.net/triples/images/')||!src.startsWith('https://triples.fandom.com/wiki/File:'))continue
  add(url,src,ids,d,'wiki-portraits',n.replace(/\.[^.]+$/,'').replaceAll('_',' '),category(n),'tripleS Wiki',sha,url.replace('/revision/latest?','/revision/latest/scale-to-width-down/420?'))
 }
 for(const [id,title,d,url,src,sha,thumb,author] of commons){
  if(url.startsWith('https://upload.wikimedia.org/')&&src.startsWith('https://commons.wikimedia.org/'))add(url,src,[id],d,'commons',title,'fan',author+' · Wikimedia Commons · https://creativecommons.org/licenses/by/3.0/',sha,thumb)
 }
 for(const post of blog.posts){
  if(!validRef(post)||!validDay(post.published)||post.published>day||/^<The univerS>/i.test(post.title))continue
  const subject=solo[post.id]
  post.photos.forEach((url,i)=>{
   if(blogImage(url))add(url,postLink(post),subject?[subject]:[],post.published,'official-blog',post.title.replace(/^\[tripleS\]\s*/i,'')+' · '+String(i+1).padStart(3,'0'),'behind','tripleS · Official Blog',url.split('?')[0])
  })
 }
 return out.sort(sortNewest)
}
