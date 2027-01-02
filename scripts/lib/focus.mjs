import {readFile} from 'node:fs/promises'
import {clean,date,videoId,sortNewest,kstDate} from './records.mjs'

const official=/^(?:tripleS official|tripleS JAPAN OFFICIAL|1theK|Mnet|KBS|SBS|MBC|ARIRANG|JTBC|KCON|ALL THE K-POP|THE K-POP|M2\b|KOCOWA|스브스|스튜디오 춤|Studio Choom|원더케이|쇼챔피언|딩고|Dingo|THE SHOW|KPOP UP ON|Kpop\b|it's live|뮤직뱅크|Simply K-Pop)/i
const excluded=/(?:shorts?\b|short\s*ver|multi[ -]?cam|멀티캠|remaster|mix(?:ed)?\b|lyrics?|reaction|compilation|mashup|behind|official\s*(?:mv|audio|video)|audio\s*only|challenge|dance\s*(?:practice|cover)|re[- ]?upload|repost|fan[- ]?edit|\bedit\b|(?:^|\s)AI\s|random\s*play|full\s*cam|group\s*cam|full\s*group|ot\s*24\b|all\s*members?|full\s*shot|풀캠|단체\s*직캠|입덕직캠|릴레이댄스|안방1열|직캠보고서|쇼챔|최애직캠|안무영상|교차편집|보정본|믹스|무대모음|재업|챌린지|가사|리액션|비하인드|모음집|모음$|비교영상|커버댄스|혼합|합본|패러디|브이로그|브이앱|세로크롭|움짤|슬로우|슬로모|混剪|直拍合集|LE\s*SSERAFIM|IZ[\s*]*ONE|르세라핌|아이즈원|triple\s*s\s*cover|aespa\s*karina|newjeans|뉴진스)/i
const marker=/직[캠켐]|[팬개]인?캠|fan[\s-]*cam|focus(?:ed)?\b|face\s*cam|세로캠|チッケム|직찍영상|直拍/i
const group=/트리플\s*에스|triple\s*s(?![a-z])|トリプルエス|トエス|트에스/i
const event=/concert|tour|showcase|festival|fansign|fanmeet|music\s*fest|팬사인회|대학교|대동제|축제|콘서트|페스티벌|쇼케이스|팬콘|엔딩인사|공개방송/i
const stage=/girls'?\s*(?:never\s*die|capitalism)|are\s*you\s*alive|love2love|invincible|andless|rising|bad\s*girl|내적댄스|깨어|걸스\s*네버\s*다이|라이징|generation|hit\s*the\s*floor|tripleS\s+msnz|baby\s*flower|cherry\s*talk|찰나|charla|detective\s*soseol|diablo|소녀의\s*세계/i
export function namedMembers(title,members){
 const s=title.normalize('NFKC').toLowerCase().replace(/트리플에스|트에스|직캠|직켐|팬캠|포커스|세로캠|가로캠|미소녀즈/g,' ')
 const words=new Set(s.split(/[^a-z가-힣]+/).filter(Boolean))
 return members.filter(m=>{
   const name=m.en.toLowerCase(),full=m.fullNameEn.replace(/[^a-z]/gi,'').toLowerCase()
   const short=m.ko.length===3&&!['카에데','코토네'].includes(m.ko)?m.ko.slice(1):m.ko
   return words.has(m.ko)||words.has(short)||words.has(name)||words.has(full)||
      (name.length>=4&&[...words].some(w=>w===name+'fancam'||w===name+'focus'||w==='triples'+name))||
      (m.id==='S17'&&words.has('카와카미린'))||(m.id==='S23'&&words.has('seoah'))||
      (m.id==='S18'&&/\bjoo\s*bin\b/i.test(s))||(m.id==='S20'&&words.has('shion'))
 }).map(m=>m.id)
}
export function titleDay(t){
 const hits=[...t.normalize('NFKC').matchAll(/(?<!\d)(?:20)?(2[2-9])(?:[./-](\d{1,2})[./-](\d{1,2})|(\d\d)(\d\d))(?!\d)/g)]
 if(hits.length!==1)return
 const [,y,mo,d,mm,dd]=hits[0]
 return date('20'+y+'-'+(mo??mm).padStart(2,'0')+'-'+(d??dd).padStart(2,'0'))
}
export function identify(row,members,until,strict=false){
 const title=clean(row.title,200),channel=clean(row.channel,100)
 if(!videoId(row.id)||!channel||!title||official.test(channel)||row.official||row.broadcast||excluded.test(title))return
 const ids=namedMembers(title,members)
 if(ids.length!==1)return
 const member=members.find(m=>m.id===ids[0])
 const tags=[...title.matchAll(/(?:^|[^a-z\d])s0?([1-9]|1\d|2[0-4])(?!\d)/ig)]
 if(tags.some(x=>Number(x[1])!==member.index))return
 const shot=titleDay(title)
 if(shot&&(shot<member.reveal||shot>until))return
 if(!group.test(title)&&(strict||!shot||!stage.test(title)))return
 if(!marker.test(title)&&(strict||!shot||!event.test(title)||!stage.test(title)))return
 return {id:row.id,title,channel,member:member.id,...(shot?{shot}:{})}
}
export async function loadIndex(members,until){
 const data=JSON.parse(await readFile(new URL('../../content/fan-focus.json',import.meta.url),'utf8'))
 if(data.schema!==1||!date(data.checked)||!data.items?.length)throw Error('Missing camera catalog')
 const ids=new Set()
 for(const row of data.items){
   const actual=identify(row,members,data.checked)
   if(!actual||actual.member!==row.member||actual.shot!==row.shot||ids.has(row.id))throw Error('Inconsistent focus '+row.id)
   ids.add(row.id)
 }
 return data.items.filter(r=>!r.shot||r.shot<=until)
}
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
export function consolidateVideos(base,registry,members,until){
 const index=new Map(registry.map(v=>[v.id,v]))
 const map=new Map(base.map(v=>[v.id,v]))
 for(const [id,candidate] of index)if(!map.has(id))map.set(id,{id,kind:'fancam',members:[candidate.member],official:false})
 for(const [id,v] of map){
   if(v.official||v.broadcast||v.kind==='signal'){
     if(v.fanFocus){
       const {fanFocus,alternateIds,dateBasis,published,...rest}=v
       map.set(id,rest)
     }
     continue
   }
   if(!index.has(id)&&!['fan','fancam'].includes(v.kind))continue
   const hit=index.get(id)||identify(v,members,until)
   if(!hit){
     if(v.kind==='fancam'&&excluded.test(v.title)&&!official.test(v.channel||'')){
       const {fanFocus,alternateIds,dateBasis,...rest}=v
       map.set(id,{...rest,kind:'fan'})
     }
     continue
   }
   // A restored upload can carry a UTC instant. Calendar filters need a KST day,
   // while published must keep the original instant across subsequent refreshes.
   const day=hit.shot||kstDate(hit.upload)||v.date
   const result={...v,id,title:hit.title,channel:hit.channel,members:[hit.member],kind:'fancam',official:false,
     fanFocus:true,date:day,dateBasis:hit.shot?'title':day?'published':undefined}
   if(hit.upload||result.dateBasis==='published')result.published=hit.upload||day
   delete result.tagged
   if(v.members.some(m=>m!==hit.member)){delete result.era;delete result.dimension}
   map.set(id,result)
 }
 const out=[],seen=new Map()
 for(const row of [...map.values()].sort(sortNewest)){
   if(!row.fanFocus){out.push(row);continue}
   const key=[row.members[0],normalize(row.channel),normalize(row.title)].join('|')
   const others=(row.alternateIds??[]).filter(id=>videoId(id)&&!map.has(id))
   const prior=seen.get(key)
   if(prior){
     prior.alternateIds=[...new Set([...(prior.alternateIds??[]),row.id,...others])].sort()
   }else{
     const item={...row}
     if(others.length)item.alternateIds=[...new Set(others)].sort()
     else delete item.alternateIds
     seen.set(key,item);out.push(item)
   }
 }
 return out
}
// Spend one of the two existing searches on a rotating, underrepresented member.
// The other slot still covers the entire roster every 24 scheduled runs.
export function focusPair193(members,items,slot){
 const count=new Map(members.map(m=>[m.id,0]))
 const seen=new Set(items.flatMap(v=>v.alternateIds||[]))
 for(const v of items){
  const id=v.members?.[0]
  if(v.kind!=='fancam'||v.unavailable||v.members.length!==1||!count.has(id)||!videoId(v.id)||seen.has(v.id))continue
  seen.add(v.id)
  count.set(id,count.get(id)+1)
 }
 const first=members[slot%members.length]
 const pool=members.slice().sort((a,b)=>count.get(a.id)-count.get(b.id)||a.id.localeCompare(b.id)).slice(0,8)
 const next=pool[slot%pool.length]
 return [first,next===first?pool[(slot+1)%pool.length]:next]
}
export async function discoverFanFocus(members,at,key,fetcher=fetch,initial=false,items){
 if(!key)return []
 async function read(action,params){
   const link=new URL('https://www.googleapis.com/youtube/v3/'+action)
   link.search=new URLSearchParams(params).toString()
   const response=await fetcher(link,{redirect:'error',headers:{'X-Goog-Api-Key':key},signal:AbortSignal.timeout(9000)})
   if(!response.ok||Number(response.headers.get('content-length'))>650000)throw Error('Unavailable')
   const data=await response.json()
   if(!Array.isArray(data.items)||data.items.length>50)throw Error('Unexpected feed')
   return data.items
 }
 const idx=Math.floor(at/21600000), until=kstDate(new Date(at).toISOString())
 const found=[]
 const pair=!initial&&items?.length?focusPair193(members,items,idx):null
 for(let n=0;n<(initial?24:2);n++){
   const m=pair?.[n]??members[(2*idx+n)%members.length]
   const english=pair?Math.floor(idx/(n?8:24))%2:Math.floor(idx/12)%2
   const q=!initial&&english?'tripleS '+m.en+' fancam':'트리플에스 '+m.ko+' 직캠'
   try{
     const ids=[...new Set((await read('search',{type:'video',part:'snippet',q,videoEmbeddable:'true',maxResults:'50',order:initial?'relevance':'date',fields:'items(id(videoId))'})).map(x=>videoId(x.id?.videoId)).filter(Boolean))]
     if(!ids.length)continue
     const records=await read('videos',{part:'snippet,status,contentDetails',id:ids.join(','),fields:'items(id,snippet(title,channelTitle,publishedAt,liveBroadcastContent),contentDetails(duration),status(embeddable,privacyStatus,uploadStatus))'})
     for(const row of records){
       if(!ids.includes(row?.id)||row.status?.privacyStatus!=='public'||row.status?.embeddable!==true||
       row.status?.uploadStatus!=='processed'||row.snippet?.liveBroadcastContent!=='none'||
       !/^PT(?:\d+H|[1-9]\d*M|[3-5]\dS)/.test(row.contentDetails?.duration??''))continue
       const pub=kstDate(row.snippet.publishedAt)
       const result=identify({id:row.id,title:row.snippet.title,channel:row.snippet.channelTitle},members,until,true)
       if(result&&result.member===m.id&&pub&&pub>=m.reveal&&pub<=until&&
          (!result.shot||Date.parse(result.shot)<=Date.parse(pub)+86400000))found.push({...result,upload:pub})
     }
   }catch{console.warn('Fan search unavailable for '+m.id+' · retaining all saved entries');break}
 }
 return found
}
