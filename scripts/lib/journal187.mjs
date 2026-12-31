import {readFileSync} from 'node:fs'
import {postLink} from '../../src/data/officialBlog.ts'
import {coverKey} from '../blog-covers.mjs'

// Only join records that identify the exact image in the exact official article.
// A name in a caption can describe someone outside the frame.
const identity=(post,url)=>post+'|'+url.split('?')[0]
const concerts=new Map([
  ['785393',['W8p6aeXaXZM','2026-10-18']],
  ['772237',['7EBVQ0w-b9o','2026-10-11']],
  ['771549',['7EBVQ0w-b9o','2026-10-10']]
])
// Join a solo feature to the same member's episode. A series title by itself
// must not attach one member's behind-the-scenes video to someone else's album.
const featured=new Map([
  ['서아','S23'],['니엔','S13'],['린','S17'],['하연','S19'],['소현','S14'],['서연','S01']
])
const films=new Map([
  ['767128','EWztG9YCMp8'],['766617','EWztG9YCMp8'],['766615','0talaqW7xZA'],['765969','KUbtFCuYOBw'],
  ['756487','2QCmz2S_TcU'],['756486','szUF-Ttv_ZU'],['756485','Os6THyFtIM8'],['756471','4nqvTKZdKlY']
])
export function journal(archive=JSON.parse(readFileSync('public/data/archive.json','utf8')).photos,
                        videos=JSON.parse(readFileSync('public/data/videos.json','utf8')).items){
  const known=new Map()
  for(const row of archive){
    if(row.origin!=='official-blog'||!row.original)continue
    known.set(identity(row.source,row.original),row)
  }
  const official=videos.filter(v=>v.official&&!v.unavailable&&!v.shortForm)
  const valid=new Set(official.map(v=>v.id))
  const signals=official.filter(v=>v.kind==='signal')
  const series=official.filter(v=>/운명의 미소녀/u.test(v.title)&&v.members?.length===1)
  return function describe(post,photos){
    const source=postLink(post),tags={},related=[]
    const frames=photos.map((url,index)=>{
      const found=known.get(identity(source,url))
      const id=found?.id??'blog187-'+coverKey(url.split('?')[0])
      for(const member of new Set(found?.members??[])){
        if(/^S(0[1-9]|1\d|2[0-4])$/.test(member))(tags[member]??=[]).push(index+1)
      }
      return found?.sameAs?{id,sameAs:found.sameAs}:{id}
    })
    const add=(kind,id)=>{
      if(valid.has(id)&&!related.some(v=>v.id===id))related.push({kind,id})
    }
    const concert=concerts.get(post.id)
    if(concert){
      add('behind',concert[0])
      related.push({kind:'concert',id:concert[1]})
    }
    if(post.id==='784837'||/Dream Drip/i.test(post.title)){
      add('mv','0ASslmlYXBc')
      add('reaction','VYdCKU0FR1k')
    }
    const name=post.title.match(/(?:^|\s)([가-힣]+)\s*<운명의 미소녀>/u)?.[1]
    const member=featured.get(name)
    if(member){
      const matches=series.filter(v=>v.members[0]===member)
      add('episode',matches.find(v=>v.kind==='official'&&/ep\.\s*\d+/i.test(v.title))?.id)
      add('signal',matches.find(v=>v.kind==='signal'&&/behind/i.test(v.title))?.id)
    }
    if(films.has(post.id))add('shoot',films.get(post.id))
    if([ '767128','766617','766615','765969' ].includes(post.id))add('reaction','glsCrrX-TXQ')
    if(['756487','756486','756485','756471','756470','756469','756468','756467'].includes(post.id)||/Baby Flower/i.test(post.title)){
      add('mv','ZQZ4-8mTXW4')
      add('reaction','Dr7yRHQnE18')
    }
    if(post.id==='756494')add('signal','04f_z8kcD-c')
    if(post.id==='756458')add('behind','J2Yfg2AUbgk')
    if(post.id==='756453')add('signal','IbK0K-bmG6I')
    if(post.id==='756493')add('cover','ImsR9sHwYOM')
    if(post.id==='765200')add('cover','wO8pLBpfCC4')
    // The September migration date isn't the release date of the old posts.
    if(!member&&!post.published?.startsWith('2026-09')&&post.published&&!related.some(v=>v.kind==='signal')){
      const onDay=signals.find(v=>v.date===post.published)
      if(onDay)add('sameDay',onDay.id)
    }
    return {frames,tags,related}
  }
}
