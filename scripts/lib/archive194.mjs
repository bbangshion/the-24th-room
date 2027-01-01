import {key,clean,date,sortNewest,videoId} from './records.mjs'
import {guide194,credits194,extras194} from './guideIndex194.mjs'
import press194 from './pressIndex194.mjs'

const prefix='https://talkimg.imbc.com/TVianUpload/tvian/TViews/image/'
const pressId='gallery7-press194-'
const guide=new Map()
for(const [series,ids] of Object.entries(guide194)){
 ids.forEach((id,i)=>{
  if(!id&&series==='SIGNAL'&&i===567)return
  if(!videoId(id)||guide.has(id))throw Error('Invalid episode reference '+id)
  guide.set(id,{series,no:i+1})
 })
}
// The press article date is not necessarily the shoot date. Never infer all members
// from the group name, or attribute each frame in a group feature to its full cast.
export function pressPhotos194(photos,members,day,rows=press194){
 const result=photos.slice(),roster=new Map(members.map(x=>[x.id,x]))
 const registered=new Set(result.map(x=>x.id)),media=new Set(),articles=new Set(),files=new Set()
 for(const item of result)for(const link of [item.image,item.original,item.high]){
  const match=link?.match(/\/\/talkimg\.imbc\.com\/.*\/([\da-f-]{36})\.jpg/i)
  if(match)media.add(match[1].toLowerCase())
 }
 for(const [article,stamp,author,event,people,paths] of rows){
  if(!/^\d{6}$/.test(article)||articles.has(article)||!date(stamp)||!author||!event||!paths.length||
     new Set(people).size!==people.length||people.some(m=>!roster.has(m)||stamp<roster.get(m).reveal))
    throw Error('Review press credits '+article)
  articles.add(article)
  const source='https://enews.imbc.com/News/RetrieveNewsInfo/'+article
  const name=people.map(m=>roster.get(m).ko).join(' × ')||'tripleS'
  for(const [i,path] of paths.entries()){
   const asset=path.match(/^20\d\d\/[01]\d\/[0-3]\d\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\.(?:jpg|JPG)$/)?.[1]
   if(!asset||files.has(asset))throw Error('Review press original '+article)
   files.add(asset)
   const id=pressId+asset
   if(stamp>day||registered.has(id)||media.has(asset))continue
   const image=prefix+path
   media.add(asset)
   result.push({id,kind:'photo',members:[...people],date:stamp,year:stamp.slice(0,4),source,
    origin:'imbc-press',reference:true,collection:'editorial',credit:'iMBC · '+author,
    title:name+' · '+event+' · iMBC '+(i+1)+'/'+paths.length,image,original:image})
  }
 }
 return result.sort(sortNewest)
}

const missing=['n-MZYbq2_Zc','2023-02-12','tripleS official','Rising을 앞두고｜EN JP CN ES ID｜SSIGNAL 230212','signal']
const other=new Set(['cfUfSuLsGVc','SU51KsLh9tQ','AKPUp9rJBWw','jdzLHtYbKLc','VjSIFDYPBQg','ZLQSjqUsYBw','e1NpfW7TqVw','BiBMFfNMJ0o'])
const existingKey=v=>key(v.channel)+'|'+key(v.title)
export function programmes194(videos,day,additional=[missing,...extras194]){
 const result=videos.map(v=>({...v}))
 const ids=new Set(result.flatMap(v=>[v.id,...v.alternateIds||[]]))
 const titles=new Set(result.map(existingKey))
 const featured=new Set(additional.map(row=>row[0]))
 for(const [id,stamp,channel,raw,genre] of additional){
  if(!videoId(id)||!date(stamp)||!channel||!raw||!['signal','stage','variety','behind'].includes(genre))throw Error('Review external programme '+id)
  const title=clean(raw,200)
  const identity=existingKey({channel,title})
  if(stamp>day||ids.has(id)||titles.has(identity))continue
  ids.add(id);titles.add(identity)
  result.push({id,title,date:stamp,channel,official:true,kind:genre==='signal'?'signal':genre==='stage'?'stage':'official',
    dateBasis:'published',catalogGenre:genre,members:[],programmeBatch:'19.4'})
 }
 for(const v of result){
  if(featured.has(v.id)&&v.official)v.programmeBatch='19.4'
  // Retain every video ID for bookmarks, watch history and permanent links.
  if(v.id===missing[0]&&v.channel==='tripleS official'&&v.official)v.kind='signal'
  if(v.kind==='signal'&&(!v.official||other.has(v.id))){
   v.kind=v.official?'official':'fan'
   delete v.signalKind
  }
  if(v.kind==='signal'&&v.official&&/^COSMO EXCLUSIVE SIGNAL/i.test(v.title))v.signalKind='EXCLUSIVE'
  const entry=guide.get(v.id)
  if(!entry||v.channel!=='tripleS official'||!v.official)continue
  v.signalGuide=entry
  // Some episodes in the fan guide are catalogued as variety or behind the scenes.
  // Preserve their original category; their only extra placement is in the guide.
  if(v.kind==='signal')v.signalKind=entry.series
  const cast=credits194[v.id]
  if(!v.members.length&&cast?.length){
   v.members=[...cast];v.memberBasis='episode'
   const series=entry.series==='WEEKLY'?'SIGNAL_WEEKLY':entry.series
   v.evidence='https://triples.fandom.com/wiki/'+series+'_'+entry.no
   delete v.descriptionState
   if(v.tagged)v.tagged=v.tagged.filter(m=>!cast.includes(m))
  }
 }
 return result.sort(sortNewest)
}
