import seed from '../../content/media16.json' with {type:'json'}
import originals from '../../content/member-photos/expanded.json' with {type:'json'}
import {date,clean,key,sortNewest} from './records.mjs'
import {consolidateVideos,titleDay} from './focus.mjs'
import {blocked,eligibleClip,titleMembers,validRoster} from './castRules.mjs'

const root='https://static.wikia.nocookie.net/triples/images/'
const wiki='https://triples.fandom.com/wiki/'
const prefix='gallery7-w16-'
const youtube=/^[\w-]{11}$/
const hash=/^[a-f0-9]{40}$/
const same=(a,b)=>a.length===b.length && a.every(s=>b.includes(s))
const safeText=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(s)
const safeDay=(s,day)=>!!s&&date(s)===s&&s>='2022-05-01'&&s<=day
function unescapeName(v){
  try{return decodeURIComponent(v).normalize('NFC').replaceAll(' ','_')}catch{return ''}
}
function filename(value){
  try{
    const u=new URL(value)
    if(u.hostname==='triples.fandom.com')
      return unescapeName((u.searchParams.get('image')||u.pathname.slice(6)).replace(/^File:/i,'')).toLowerCase()
    if(u.hostname==='static.wikia.nocookie.net')
      return unescapeName(u.pathname.split('/revision/')[0].split('/').pop()).toLowerCase()
  }catch{}
  return ''
}
const pathKey=value=>value?.split('?')[0]?.split('/revision/')[0]
function onWall(name){
  if(/polaroid/i.test(name))return 'polaroid'
  if(/performance|stage|concert|mcountdown|music_bank|music_show|inkigayo|showcase|festival|show_champion/i.test(name))return 'stage'
  if(/jacket|fansign|behind|fanmeet|photo_booth|naver|shoot|_bts/i.test(name))return 'behind'
  if(/teaser|profile|reveal|concept/i.test(name))return 'concept'
  if(/magazine|editorial|pictorial/i.test(name))return 'editorial'
  return /sns|twitter|twt|-TSO-/i.test(name)?'sns':'archive'
}
export function makePhoto(tuple,roster,day){
  if(!Array.isArray(tuple)||tuple.length!==5)return
  const [name,path,sha,members,album]=tuple
  if(!safeText(name,185)||!safeText(path,660)||!hash.test(sha)||!validRoster(members)||
    !/^[a-f\d]\/[a-f\d]{2}\/[^/?#\\]+\/revision\/latest\?cb=\d{14}$/.test(path)||
    !/\.(?:jpe?g|png|webp)$/i.test(name)||/[\\/?#%]/.test(name)||name.includes('..')||
    unescapeName(path.split('/')[2])!==name||blocked.test(name)||/\d{3}[azb]\.|_logo|photocard|_sticker/i.test(name)||
    typeof album!=='string'||(album&&(!/^[\w+()!.-]{1,80}\/Gallery(?:\/SNS_Archive)?$/.test(album)||album.includes('..')||blocked.test(album))))return
  const stamp=titleDay(name)
  if(stamp&&!safeDay(stamp,day)||members.some(id=>!roster.has(id)||roster.get(id).reveal>(stamp||day)))return
  const original=root+path
  const source=wiki+'File:'+encodeURIComponent(name)
  const gallery=album?wiki+album:undefined
  // No upload time is substituted for a performance or photo date.
  return {id:prefix+sha,kind:'photo',members:[...members],reference:true,origin:'wiki-portraits',
    title:name.replace(/\.[a-z]+$/i,'').replaceAll('_',' ').slice(0,180),credit:'tripleS Wiki',
    source,...(gallery?{gallery}:{}),...(members.length?{evidence:gallery||source}:{}),
    ...(stamp?{date:stamp,year:stamp.slice(0,4)}:{}),collection:onWall(name),original,
    image:original.replace('/revision/latest?','/revision/latest/scale-to-width-down/420?')}
}
function rehydrate(p){
  if(!p?.id?.startsWith(prefix)||!p.original?.startsWith(root)||!p.source?.startsWith(wiki+'File:')||
    (p.gallery&&!p.gallery.startsWith(wiki)))return
  return [unescapeName(p.source.slice((wiki+'File:').length)),p.original.slice(root.length),p.id.slice(prefix.length),p.members,p.gallery?.slice(wiki.length)||'']
}
export function photoKeys(photos){
  const known=new Set(originals.map(x=>x[5]))
  for(const p of photos){
    known.add(p.id)
    for(const url of [p.source,p.original,p.image])if(url){
      const n=filename(url)
      if(n)known.add(n)
      if(url!==p.source)known.add(pathKey(url))
    }
  }
  return known
}
function mergePictures(photos,old,extra,members,day,stats){
  const roster=new Map(members.map(x=>[x.id,x]))
  const known=photoKeys(photos)
  for(const tuple of [...old.filter(p=>p.id?.startsWith(prefix)).map(rehydrate),...extra]){
    const item=makePhoto(tuple,roster,day)
    if(!item){stats.rejectedPhotos++;continue}
    const ids=[item.id,tuple[2],tuple[0].toLowerCase(),pathKey(item.original)]
    if(ids.some(id=>known.has(id)))continue
    ids.forEach(id=>known.add(id))
    photos.push(item);stats.photos++
  }
}
function applyReviewed(row,plan,members,day,stats){
  if(!Object.hasOwn(plan,row.id)||row.fanFocus||row.broadcast||row.unavailable)return
  const [before,after,ref,stamp]=plan[row.id]
  if(!validRoster(before)||!validRoster(after)||!after.length||stamp!==row.date||
    !safeDay(stamp,day)||after.some(s=>!members.some(m=>m.id===s&&m.reveal<=stamp)))return
  // A later manual correction or a different cut must not be overwritten by a stale snapshot.
  if(same(row.members,after))return
  if(row.memberBasis==='official'||row.memberBasis==='episode'&&row.evidence!==wiki+ref)return
  if(!same(row.members,before)&&!(row.members.every(s=>before.includes(s)||after.includes(s))&&
    before.every(s=>row.members.includes(s))&&after.every(s=>row.members.includes(s)))){
    stats.conflicts++
    return
  }
  if(/^SIGNAL_(?:WEEKLY_)?\d{1,4}$/.test(ref)&&row.kind==='signal'&&row.official&&
     row.title.includes(stamp.slice(2).replaceAll('-',''))){
    row.memberBasis='episode';row.evidence=wiki+ref
  }else if(ref==='explorer'||ref==='title'){
    row.memberBasis=ref
    delete row.evidence
  }else return
  stats.removed+=row.members.filter(id=>!after.includes(id)).length
  stats.added+=after.filter(id=>!row.members.includes(id)).length
  row.members=[...after]
  stats.reviewed++
}
function mergeClips(items,extra,members,day,stats){
  const seen=new Set(items.flatMap(r=>[r.id,...r.alternateIds||[]]))
  const identity=v=>key(v.channel)+'|'+key(v.title)
  const keys=new Set(items.map(identity))
  for(const tuple of extra){
    if(!Array.isArray(tuple)||tuple.length!==3)continue
    const [id,title,channel]=tuple
    if(!youtube.test(id)||seen.has(id)||!safeText(channel,100)||blocked.test(channel)||
       !eligibleClip(title)||keys.has(identity({title,channel})))continue
    const stamp=titleDay(title)
    if(stamp&&!safeDay(stamp,day))continue
    const row={id,title:clean(title,280),channel:channel.trim(),official:false,members:[],
      kind:/직[캠켐]|팬캠|세로캠|fan[ -]?cam|face[ -]?cam|focus|チッケム/i.test(title)?'fancam':'fan',
      ...(stamp?{date:stamp,dateBasis:'title'}:{})}
    if(!row.title||keys.has(identity(row)))continue
    // Apply the existing fan-camera classifier on the first pass as well as on re-sync.
    const [clip]=consolidateVideos([row],[],members,day)
    if(clip.fanFocus)clip.memberBasis='title'
    else if(clip.kind==='fancam'&&!/group\s*(?:fan)?cam|단체|멀티캠|풀캠|풀샷|full\s*cam/i.test(title)){
      const listed=titleMembers(title,members,stamp||day)
      if(listed.length===1){clip.members=listed;clip.memberBasis='title'}
    }
    seen.add(id);keys.add(identity(clip));items.push(clip);stats.videos++
  }
}
export function growMedia(archive,videos,core,day,{oldPhotos=[],fresh=[],plan=seed}={}){
  if(plan.schema!==1||!date(plan.asOf))throw Error('Unexpected media catalog')
  const stats={photos:0,rejectedPhotos:0,videos:0,reviewed:0,added:0,removed:0,mentions:0,conflicts:0}
  const enabled=day>=plan.asOf
  mergePictures(archive.photos,oldPhotos,[...(enabled?plan.photos:[]),...fresh],core.members,day,stats)
  if(enabled)mergeClips(videos.items,plan.videos,core.members,day,stats)
  for(const v of videos.items){
    if(!validRoster(v.members)||v.tagged!==undefined&&!validRoster(v.tagged))throw Error('Invalid cast: '+v.id)
    if(v.unavailable||blocked.test(v.title)||v.date&&v.date>day)continue
    if(enabled)applyReviewed(v,plan.credits,core.members,day,stats)
    if(v.members.length||v.fanFocus||v.series||v.broadcast)continue
    const ids=titleMembers(v.title,core.members,v.date||day,v.official)
    if(!ids.length)continue
    // A mention can be searched, but cannot enter duet counts or credit statistics.
    const refs=[...new Set([...(v.tagged||[]),...ids])].sort()
    if(refs.length!==(v.tagged||[]).length){stats.mentions++;v.tagged=refs}
  }
  archive.photos.sort(sortNewest)
  videos.items.sort(sortNewest)
  return stats
}
