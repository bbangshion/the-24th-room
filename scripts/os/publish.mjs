import {publicReviews200} from './partReviews200.mjs'
import {archiveMVIds} from '../../src/data/pulseSources.ts'
import {fullLength} from '../../src/features/media/partClock199.ts'
import {phonePlates} from '../lib/phone166.mjs'
import {publishWorker} from '../shell166.mjs'
import {measure} from '../lib/review145.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
import {associated,groupShows,photoFile} from '../../src/features/records/shows.ts'
const read=(path,fallback)=>fs.existsSync(path)?JSON.parse(fs.readFileSync(path,'utf8')):fallback
const output='dist/data/os/'
fs.mkdirSync(output,{recursive:true})
const fresh=x=>Date.parse(x.at)>Date.now()-29*86400000&&Date.parse(x.at)<=Date.now()+120000
const mv=read('.sync-work/os/mv.json',read('content/os-observations.json',[])).filter(fresh)
fs.writeFileSync(output+'mv.json',JSON.stringify(mv))
const lengths199=read('.sync-work/os/mvLengths199.json',[])
fs.writeFileSync(output+'mvLengths199.json',JSON.stringify(Object.fromEntries(
  (Array.isArray(lengths199)?lengths199:[]).filter(x=>x&&archiveMVIds.includes(x.id)&&fresh(x)&&fullLength(x.ms))
    .map(x=>[x.id,x.ms])
)))
const reviewed200=publicReviews200(read('dist/data/music-videos.json',[]),read(output+'mvLengths199.json',{}),'content/mv-reviews',{markRejected:true})
fs.writeFileSync(output+'mvReviews200.json',JSON.stringify(reviewed200))
// Count only actual observations in the rolling cache. No observations is not zero coverage.
const videos14=read('public/data/videos.json',{items:[]}).items
const official14=new Set(videos14.filter(v=>v.kind==='signal'&&v.official).map(v=>v.id))
const measured14=new Map(read('.sync-work/os/timings.json',[]).filter(x=>fresh(x)&&official14.has(x.video)&&Array.isArray(x.cues)).map(x=>[x.video,x]))
const chapterRows=[...measured14.values()].flatMap(x=>x.cues.filter(c=>c.video===x.video&&c.kind==='chapter'&&Number.isSafeInteger(c.sec)&&c.sec>=0&&c.sec<86400&&typeof c.text==='string'&&c.text.trim()).map(c=>({...c,checkedAt:x.at})))
fs.writeFileSync(output+'chapters.json',JSON.stringify(chapterRows))
fs.writeFileSync(output+'coverage.json',JSON.stringify({
 at:[...measured14.values()].map(x=>x.at).sort().at(-1)||null,
 total:official14.size,checked:measured14.size,withChapters:measured14.size?new Set(chapterRows.map(x=>x.video)).size:null,
 videos:new Set(videos14.map(x=>x.id)).size,untagged:new Set(videos14.filter(x=>!x.members.length).map(x=>x.id)).size
}))
const base=new URL((process.env.SITE_URL||'https://24tharchive.wav.haus/').replace(/\/?$/,'/'))
if(!/^https?:$/.test(base.protocol)||base.username||base.password)throw Error('Expected a public site URL')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const absolute=x=>new URL(x,base).href
const urls=[base.href],lens=read('content/os-lens.json',[])
const image='media/entrance-group-1024.jpg'
const shared=(url,pic)=>`<link rel="canonical" href="${escape(url)}"><meta property="og:url" content="${escape(url)}"><meta property="og:type" content="website"><meta property="og:image" content="${escape(absolute(pic))}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${escape(absolute(pic))}">`
const home=String(fs.readFileSync('dist/index.html')).replace('</head>',shared(base.href,image)+'</head>')
fs.writeFileSync('dist/index.html',home)
function page(path,hash,headline,desc,pic=image){
 if(!/^[\w-]+\/(?:[\w-]+\/)?$/.test(path))throw Error('Invalid public slug')
 const url=absolute(path),target='../'.repeat(path.split('/').length-1)+hash,title=escape(headline+' THE 24TH PLATFORM')
 urls.push(url)
 fs.mkdirSync('dist/'+path,{recursive:true})
 fs.writeFileSync('dist/'+path+'index.html',`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${escape(desc)}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${escape(desc)}">${shared(url,pic)}
</head><body><main><h1>${escape(headline)}</h1><p>${escape(desc)}</p><a href="${escape(target)}">THE 24TH PLATFORM 열기</a></main>
<script>location.replace(document.querySelector("main a").href)</script></body></html>`)
}
async function include(row,path){
 if(!fs.existsSync('dist/'+path))return
 const hash=(await sharp('dist/'+path).resize(8,8,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer()).toString('base64')
 lens.push({...row,hash})
}
const photos=read('dist/data/archive.json').photos
fs.writeFileSync(output+'review.json',JSON.stringify(measure(photos,videos14)))
// Keep a single performance independent from the full photo and card catalog.
for(const event of groupShows(videos14)){
 const filename=photoFile(event.id)
 if(!filename)continue
 const {images}=associated(event,[],photos)
 fs.writeFileSync(output+filename,JSON.stringify(images))
}
for(const item of photos){
 if(/^media\/cache\/[\w-]+\.webp$/.test(item.image||'')&&!lens.some(e=>e.id===item.id)){
  await include({id:item.id,kind:'photo'},item.image)
 }
}
page('wav/','#/home/os','WAV OS','tripleS 멤버별 아카이브와 팬 활동, 전시, 검색, 실시간 기록')
const profiles=read('content/current-portraits.json')
const people=read('src/data/core.json').members
if(people.length!==24||Object.keys(profiles).length!==24)throw Error('Incomplete profile roster')
for(const m of people){
 const code=m.id.toLowerCase()
 const {slug,released}=profiles[m.id]
 if(!slug.startsWith('divine02-'+m.en.toLowerCase()+'-')||!/^divine02-[a-z]+-\d{3}z$/.test(slug)||!/^20\d\d-\d\d-\d\d$/.test(released))throw Error('Mismatched profile '+m.id)
 const current='portraits/current/'+slug
 for(const suffix of ['.webp','-small.webp']){
  const info=await sharp('dist/'+current+suffix).metadata()
  if(info.format!=='webp'||!info.width||info.width>info.height)throw Error('Unusable profile '+m.id)
 }
 page('s/'+code+'/','#/home/os/desk?member='+m.id,m.id+' '+m.ko+' '+m.en,'tripleS '+m.ko+' 사진, 직캠, SIGNAL, Objekt와 활동 기록',current+'.webp')
 await include({kind:'person',id:m.id},current+'.webp')
}
for(const post of read('dist/data/blog.json',{posts:[]}).posts){
 const url='#/home/blog/'+post.id
 const preview=/^media\/blog\/[\da-f]+\.webp$/.test(post.preview||'')?post.preview:undefined
 page('post/'+post.id+'/',url,post.title,post.published+' tripleS 공식 블로그 사진 '+post.count+'장',preview||post.cover||image)
 if(preview)await include({id:post.id,kind:'blog',url,image:preview,title:post.title},preview)
}
for(const item of read('dist/data/latest.json').events.filter(e=>e.type==='tour')){
 page('live/'+item.id+'/','#/home/os/concerts?show='+encodeURIComponent(item.id),item.title,item.date+' '+(item.detail||'tripleS 공연'))
}
fs.writeFileSync(output+'lens.json',JSON.stringify(lens))
fs.writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+escape(u)+'</loc></url>').join('')+'</urlset>')
console.log('WAV OS · public URLs',urls.length,'· visual search',lens.length,'· MV readings',mv.length)

// The final HTML includes shared metadata added above.
await phonePlates()
await publishWorker()
