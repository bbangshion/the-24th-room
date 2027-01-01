import {identify,titleDay} from './focus.mjs'
import {blocked,titleMembers} from './castRules.mjs'
import {clean,key,sortNewest,videoId} from './records.mjs'
import index193 from './cameraIndex193.mjs'

// Use upload IDs including aliases, then compare titles without case, punctuation,
// resolution or camera labels. Generic programme titles can recur each broadcast.
// Reviewed alternate formats and excerpts from longer uploads. Keep them out of future searches.
const variants=new Set([
 'CONtlBxnCBA','JO_SOCZMA5Q','Ko2FmUvdkFc','Aw60gC2nxMQ','8x5_QmvOHJ4','nQFarNkD2Y0',
 'omAIMH0xZCY','A-uMDnmOwds','WRGX0j36g70','qbJ2aXwhUrc','0dmGe6P1O_k','mtOQP_KwkqU','NpWOMp2A4dw'
])
const strip=s=>key((s||'').normalize('NFKC').replace(/\b(?:4k|8k|uhd|fhd|hd|2160p|1080p|60fps|60p|30fps|30p)\b|fan[ -]?cam|직[캠켐]|세로캠|가로캠|팬캠|모바일용|스마트폰용|(?:세로|가로|long)\s*ver\.?|focus(?:ed)?\b|리마스터/gi,' '))
const edited=/교차편집|모음|재업|합본|세로크롭|슬로우|매시업|리마스터|리액션|합성|커버댄스|챌린지|fan.?edit|re.?upload|re.?post|remaster|reaction|compilation|twixtor|scenepack|slow.?mo|dance cover|challenge|#short|lyrics?|mix ver|ai cover|multi.?cam|group.?cam|단체|풀캠|전멤버/i
const shotKey=v=>v.shot|| (v.dateBasis==='title'?v.date:undefined)||titleDay(v.title||'')
export function cameraGuard193(existing){
 const ids=new Set(),titles=new Set(),versions=new Set()
 function reserve(row,prior=false){
  const related=[row.id,...row.alternateIds??[]]
  const title=key(row.title||''),channel=key(row.channel||'')
  const stamp=shotKey(row)
  const who=row.member||row.members?.[0]||''
  const stable=channel+'|'+title
  const version=[channel,stamp||'',who,strip(row.title)].join('|')
  const full=stamp&&title.length>=12?'dated|'+title:''
  if(!prior&&(variants.has(row.id)||!videoId(row.id)||related.some(id=>ids.has(id))||!channel||!title||
    titles.has(stable)||versions.has(version)||full&&titles.has(full)||edited.test(row.title)||blocked.test(row.title)||blocked.test(row.channel)))return false
  for(const id of related)ids.add(id)
  titles.add(stable)
  if(full)titles.add(full)
  versions.add(version)
  return true
 }
 for(const row of existing)reserve(row,true)
 return row=>reserve(row)
}

export function verifiedCameras193(base,members,day,source=index193){
 const reserve=cameraGuard193(base),result=[]
 for(const [id,member,title,channel] of source){
  const row={id,title,channel}
  const info=identify(row,members,'2027-01-01')
  if(!info?.shot||info.member!==member||titleMembers(info.title,members,info.shot).join()!==member||
     !videoId(id)||clean(title,200)!==title||clean(channel,100)!==channel||edited.test(title)||blocked.test(channel))
   throw Error('Invalid reviewed member camera '+id)
  if(info.shot>day||!reserve(info))continue
  result.push({...row,kind:'fancam',official:false,fanFocus:true,members:[member],memberBasis:'title',
    date:info.shot,dateBasis:'title',focusBatch:'19.3'})
 }
 return result.sort(sortNewest)
}

// Keep registered entries intact. Only new discovery candidates are filtered.
export function newFocus193(existing,rows){
 const reserve=cameraGuard193(existing)
 return rows.filter(reserve)
}
