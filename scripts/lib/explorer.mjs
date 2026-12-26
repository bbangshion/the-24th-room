// A reviewed public metadata snapshot. No views, comments, media copies or remote code.
import clips from '../../content/explorer-clips.json' with {type:'json'}
import albums from '../../content/explorer-albums.json' with {type:'json'}
const validId = /^S(?:0[1-9]|1\d|2[0-4])$/
const latest = (a,b)=>(b.date||'').localeCompare(a.date||'')
const validDate = date=>/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().startsWith(date)
export function addCredits(items,rows,day){
  const index=new Map()
  for(const item of items)for(const key of [item.id,...item.alternateIds||[]])index.set(key,item)
  const stats={added:0,filled:0,extended:0,conflicts:0}
  for(const {id,title,date,members,channel,genre,source} of rows){
    if(!/^[\w-]{11}$/.test(id)||!validDate(date)||date>day||!title||!channel||!members.length||
      members.some(m=>!validId.test(m))||new Set(members).size!==members.length)continue
    const row=index.get(id)
    if(!row){
      const kind=source==='fan'?'fan':genre==='stage'?'stage':genre==='signal'?'signal':'official'
      const clip={id,title,date,dateBasis:'published',members:[...members],channel,kind,official:source==='official',catalogGenre:genre,memberBasis:'explorer',...(genre==='shorts'?{shortForm:true}:{})}
      items.push(clip)
      index.set(id,clip)
      stats.added++
      continue
    }
    // Never replace a hand-curated focus, a conflicting cast or an alternative cut.
    if(row.id!==id)continue
    row.catalogGenre=genre
    if(genre==='shorts')row.shortForm=true
    if(row.members.some(m=>!members.includes(m))){stats.conflicts++;continue}
    if(row.members.length===members.length)continue
    if(row.fanFocus||row.broadcast?.cut==='focus'||row.series)continue
    stats[row.members.length?'extended':'filled']++
    row.members=[...members]
    row.memberBasis='explorer'
  }
  items.sort(latest)
  return stats
}
export function applyExplorer(archive,videos,day,blog=[],catalog=clips.rows){
  const stats=addCredits(videos.items,catalog,day)
  const old=new Set(archive.photos.map(x=>x.id))
  let photos=0
  for(const {id,title,date,frames} of albums.rows){
    if(!frames||date>day||blog.some(p=>p.id===id||p.published===date&&p.title.replace(/^\[tripleS\]\s*/i,'')===title))continue
    for(const [i,frame] of frames.entries()){
      const key='gallery7-ce-'+id+'-'+frame
      if(old.has(key)||!/^[a-f0-9]{16}$/.test(frame))continue
      old.add(key)
      const base='https://media.chemiexplorer.com/triples/post/'+id+'/'+frame
      archive.photos.push({id:key,date,title:title+' · '+String(i+1).padStart(3,'0'),kind:'photo',members:[],
        source:'https://chemiexplorer.com/triples/news/p/'+id,image:base+'-960.webp',high:base+'-1920.webp',
        original:base+'-full.jpg',origin:'chemi-album',credit:'tripleS · Chemi Explorer',collection:'behind',reference:true})
      photos++
    }
  }
  archive.photos.sort(latest)
  return {...stats,photos}
}
