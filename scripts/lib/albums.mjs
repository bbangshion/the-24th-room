import {listIds,sortNewest} from './records.mjs'

function fileName(p){
 try{
   const u=new URL(p.source)
   const name=u.pathname.startsWith('/wiki/File:')?u.pathname.slice(11):(u.searchParams.get('image')??'').replace(/^File:/,'')
   return u.hostname==='triples.fandom.com'?decodeURIComponent(name).normalize('NFC').replaceAll(' ','_'):''
 }catch{return ''}
}
function unmark(s){
 return s.replace(/\[\[([^\[\]|]+\|)?([^\[\]]+)\]\]/g,'$2').replace(/\{\{(?:small|smaller)\s*\|/gi,'').replace(/\}\}/g,'')
 .replace(/\{\{[a-z]*$/i,'').replace(/''+/g,'').replace(/<\/?(?:small|center|b|i|br)\s*\/?>/gi,' ').replace(/\[(https?:\/\/\S+)\s+([^\]]+)\]/g,'$2')
 .replace(/\s+/g,' ').trim()
}
export function reconcilePhotos(photos,members,links={}){
 const found=new Map()
 for(const raw of photos){
   const name=fileName(raw),key=name?'wiki:'+name:raw.id
   let title=unmark(raw.title)||raw.title
   const ids=[...raw.members,...(links[raw.id]??[])]
   const codes=name.replace(/^(?:SGBW|BadgeWar)-S\d+_BTS-\d+_/i,'').match(/^(?:S(?:0?[1-9]|1\d|2[0-4])(?:_|(?=\.))){2,}/i)?.[0]?.split('_').filter(Boolean)
   if(codes&&listIds(codes).some(id=>raw.members.includes(id)))ids.push(...codes)
   const caption=title.match(/\(with\s+([^)]{1,180})\)/i)
   if(name&&caption){
     const names=caption[1].toLowerCase().split(/[^a-z]+/)
     for(const m of members)if(names.includes(m.en.toLowerCase()))ids.push(m.id)
   }
   let year=raw.year
   if(name&&raw.origin==='yeonji-archive'&&year==='2023'&&!raw.date){
     const rest=title.replace(/^2023\s*·\s*/,'')
     const stamped=name.match(/(?:^|[_-])2([2-6])\d{4}(?:[_-]|\.)/)
     const explicit=rest.match(/\b(202[2-6])\b/)?.[1]||name.match(/(?:^|[_-])(202[2-6])(?:[_-]|\.)/)?.[1]||
       (stamped?'202'+stamped[1]:name.match(/(?:^|_)A2([45])(?:_|-)/i)?.[1]?'202'+name.match(/(?:^|_)A2([45])(?:_|-)/i)[1]:undefined)
     if(explicit&&explicit!==year){year=explicit;title=rest}
     else if(!explicit&&!/reveal/i.test(title)&&!/teaser_drop/i.test(name)){year=undefined;title=rest}
   }
   const row={...raw,title:title||raw.title,year,members:listIds(ids)}
   if(row.id.startsWith('andless-reference-')){
     const m=members.find(x=>x.id===row.members[0])
     if(m){row.title=m.ko+' · LOVE&POP pt.2 · Andless';row.reference=true}
   }
   const prev=found.get(key)
   if(!prev){found.set(key,row);continue}
   const [a,b]=[prev,row].sort((x,y)=>Number(!!x.unavailable)-Number(!!y.unavailable)||
    Number(!x.image)-Number(!y.image)||Number(!x.collection)-Number(!y.collection)||x.id.localeCompare(y.id))
   found.set(key,{...a,date:a.date??b.date,year:a.year??b.year,members:listIds([...a.members,...b.members])})
 }
 return [...found.values()].sort(sortNewest)
}
export function taggedPosts(posts,members){
 const aliases=new Map()
 for(const m of members)for(const n of [m.ko,m.en,m.ja,m.ko.length===3&&!['카에데','코토네'].includes(m.ko)?m.ko.slice(1):null]){
   if(n)aliases.set(n.normalize('NFKC').toLowerCase(),m.id)
 }
 const byId=new Map(members.map(m=>[m.id,[]])),seen=new Set()
 for(const row of posts){
   if(seen.has(row.id)||row.kind==='video'||row.assets[0]?.kind!=='image'||!row.permalink.startsWith('https://www.instagram.com/p/'))continue
   const text=row.caption.normalize('NFKC').toLowerCase()
   const names=new Set([...text.matchAll(/#([\p{L}\p{N}_]+)/gu)].map(x=>aliases.get(x[1])).filter(Boolean))
   for(const tag of text.matchAll(/(?:^|\s)s(0?[1-9]|1\d|2[0-4])\s+([a-z]+)/g)){
     const m=members[Number(tag[1])-1]
     if(m?.en.toLowerCase()===tag[2])names.add(m.id)
   }
   if(!names.size)continue
   seen.add(row.id)
   for(const id of names)byId.get(id).push(row)
 }
 for(const items of byId.values())items.sort((a,b)=>b.day.localeCompare(a.day)||b.id.localeCompare(a.id))
 return {byId,unique:seen.size}
}
