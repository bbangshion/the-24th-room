// A tag is a credit for this upload only. Keep the evidence type visible and
// exclude promotional rosters and uncorroborated mentions from pair counts.
import {channel} from '../../content/curation.mjs'
import snapshot from '../../content/description-credits.json' with {type:'json'}
import {validRoster} from './castRules.mjs'

const yt=/^[\w-]{11}$/
const url=id=>'https://www.youtube.com/watch?v='+id
const group=/트리플\s*에스|트에스|triple\s*s|トリプルエス|トリプルs/iu
const elsewhere=/르세라핌|le\s*sserafim|아이즈원|iz\s*\*?\s*one|스테이씨|stayc|엔믹스|nmixx|뉴진스|newjeans|케플러|kep1er|이달의\s*소녀|loona|aespa|에스파|아이브|#ive\b|illit|스페셜\s*mc/iu
const indirect=/reaction|reacting|reacts?\b|리액션|교차편집|팬메이드|remix|가사|lyrics|unboxing|앨범깡|언박싱|dance cover|커버댄스|ai cover|라인분배|line distribution|모음집/iu
const focus=/직[캠켐]|팬캠|fancam|focus|チッケム|인터뷰|interview|with\b|무대|콘서트|performance|andless|덕질|게스트|출연/iu
const lookupCache=new WeakMap()
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[ ._・’-]/gu,'')
function aliases(members){
  if(lookupCache.has(members))return lookupCache.get(members)
  const index=new Map()
  for(const m of members){
    const words=[m.en,m.ko,m.ja,m.fullNameEn]
    if(m.ko.length===3&&!['S09','S11'].includes(m.id))words.push(m.ko.slice(1))
    if(m.ja?.includes('・')&&m.id!=='S18')words.push(m.ja.split('・').at(-1))
    if(m.id==='S07')words.push('Naky','Nakyeong')
    if(m.id==='S22')words.push('Sullin','SullinPirada')
    if(m.id==='S23')words.push('SeoA')
    for(const name of words.filter(Boolean)){
      const key=norm(name)
      index.set(key,index.has(key)&&index.get(key)!==m.id?null:m.id)
    }
  }
  lookupCache.set(members,index)
  return index
}
const result=(type,ids=[])=>[type,...ids]
export function fromDescription(row,meta,members,day){
  if(!meta||meta.id!==row.id||!yt.test(row.id)||typeof meta.description!=='string'||
     meta.description.length>12000||!/^UC[\w-]{22}$/.test(meta.channelId))return
  const own=meta.channelId===channel
  if(row.channel==='tripleS official'&&!own)return result('review')
  const text=meta.description.normalize('NFKC').replace(/https?:\/\/\S+/giu,' ')
  const lookup=aliases(members)
  const names=new Map(),codes=new Set()
  let mismatch=false
  const tag=(value,role=false)=>{
    let word=norm(value).replace(/^(?:triples|트리플에스|トリプルエス)/u,'')
    const match=word.match(/^s(0?[1-9]|1\d|2[0-4])(?=[^0-9]|$)/)
    const code=match?'S'+match[1].padStart(2,'0'):''
    if(code)word=word.slice(match[0].length)
    if(code&&!word){
      if(role){const seen=names.get(code)||new Set();seen.add('cast');names.set(code,seen)}
      else codes.add(code)
      return
    }
    const id=lookup.get(word)
    if(!id)return
    if(code&&code!==id)mismatch=true
    const record=names.get(id)||new Set()
    record.add(word)
    if(role)record.add('cast')
    names.set(id,record)
  }
  for(const line of text.split(/[\r\n]+/)){
    if(/(?:^|\s)(?:credit(?:s)?|filmed by|editor|촬영|편집|작사|작곡|작가|thanks to|music by|choreo(?:graphy)?)(?:\s*[:：]|\s+by)/i.test(line))continue
    const listing=line.match(/^\s*(?:출연(?:진|자|\s*멤버)?|게스트|cast|featuring|出演(?:者)?|出演メンバー)\s*[:：]\s*(.{1,350})$/iu)
    for(const m of line.matchAll(/#([\p{L}\p{N}_・]{1,50})/gu))tag(m[1],!!listing)
    if(listing)for(const part of listing[1].split(/[,|\/·&、，]+/))tag(part.trim().replace(/^#/,''),true)
  }
  // A season number and a pasted list of all 24 names are not scene credits.
  const ids=[...names.keys()].sort()
  if(!ids.length)return result(codes.size?'review':'none')
  const explicit=[...names.values()].every(v=>v.has('cast'))
  if(ids.length===24)return result('roster')
  const stamp=row.date||day
  if(ids.some(id=>members.find(m=>m.id===id)?.reveal>stamp))return result('review')
  const context=row.title+' '+text.slice(0,600)
  if(mismatch||[...codes].some(id=>!names.has(id))||indirect.test(row.title)||!own&&indirect.test(text.slice(0,400))||
     elsewhere.test(context)||!own&&!group.test(context))return result('review',ids)
  // Older channel footers can also list every member revealed at the time.
  const roster=members.filter(m=>m.reveal&&m.reveal<=stamp)
  if(!explicit&&ids.length>=8&&ids.length===roster.length)return result('roster')
  if(own&&(ids.length<=12||explicit))return result('description',ids)
  const paired=[...names.values()].every(v=>v.size>1)
  const title=norm(row.title)
  const named=ids.every(id=>[...names.get(id)].some(v=>v.length>=2&&title.includes(v)))
  if(!own&&ids.length<=6&&(explicit||focus.test(row.title)&&(paired||named)))return result('description',ids)
  return result('review',ids)
}

export function detachDescription(row){
  if(!row.descriptionState&&row.memberBasis!=='description')return row
  const clean={...row}
  if(row.memberBasis==='description'){
    clean.members=[]
    delete clean.memberBasis
    if(clean.evidence===url(row.id))delete clean.evidence
  }
  delete clean.descriptionState
  return clean
}
const candidate=v=>!v.members.length&&!v.unavailable&&!v.series&&!v.fanFocus&&v.broadcast?.cut!=='focus'&&yt.test(v.id)
function apply(row,entry,members,day){
  if(!candidate(row)||!Array.isArray(entry))return
  const [type,...ids]=entry
  if(!validRoster(ids)||ids.some(s=>!members.some(m=>m.id===s&&(!m.reveal||m.reveal<=(row.date||day)))))return
  if(type==='description'&&ids.length){
    row.members=ids
    row.memberBasis='description'
    row.evidence=url(row.id)
    delete row.descriptionState
  }else if(['none','roster','review'].includes(type)){
    row.descriptionState=type
    if(ids.length&&type==='review')row.tagged=[...new Set([...(row.tagged||[]),...ids])].sort()
  }
}
function previous(v){
  if(v?.memberBasis==='description'&&v.evidence===url(v.id))return result('description',v.members)
  if(v?.descriptionState)return result(v.descriptionState)
}
export async function refreshDescriptions(rows,members,day,{old=[],rss=new Map(),key,fetcher=fetch,seed=snapshot,now=Date.now()}={}){
  const prior=new Map(old.map(v=>[v.id,v]))
  const targets=rows.filter(candidate)
  const facts=new Map()
  const report={missing:targets.length,rss:0,api:0,failed:0,credited:0,review:0,roster:0,none:0,pending:0}
  for(const row of targets){
    const fresh=fromDescription(row,rss.get(row.id),members,day)
    if(fresh){facts.set(row.id,fresh);report.rss++}
    else{
      const known=previous(prior.get(row.id))??(Object.hasOwn(seed,row.id)?seed[row.id]:undefined)
      if(known)facts.set(row.id,known)
    }
  }
  if(key){
    // Check unreviewed uploads first and rotate already reviewed rows. Each
    // full sync is bounded and can operate using RSS + the saved index alone.
    const fresh=targets.filter(v=>!facts.has(v.id))
    const seen=targets.filter(v=>facts.has(v.id)&&!rss.has(v.id)).sort((a,b)=>a.id.localeCompare(b.id))
    const offset=Math.floor(now/21600000)*100%Math.max(1,seen.length)
    const start=Math.floor(now/21600000)*1000%Math.max(1,fresh.length)
    const outstanding=fresh.length>1000?fresh.slice(start).concat(fresh.slice(0,start)).slice(0,1000):fresh
    const queue=[...outstanding,...seen.slice(offset).concat(seen.slice(0,offset)).slice(0,100)]
    const stop=Date.now()+30000
    for(let i=0;i<queue.length&&Date.now()<stop;i+=50){
      const batch=queue.slice(i,i+50),byId=new Map(batch.map(v=>[v.id,v]))
      const api=new URL('https://www.googleapis.com/youtube/v3/videos')
      api.search=new URLSearchParams({part:'snippet,status',id:[...byId.keys()].join(','),fields:'items(id,snippet(channelId,description),status(privacyStatus))'})
      try{
        const res=await fetcher(api,{redirect:'error',headers:{'X-Goog-Api-Key':key},signal:AbortSignal.timeout(Math.max(1,Math.min(8500,stop-Date.now())))})
        if(!res.ok)throw Error('upstream')
        const {items}=await res.json()
        if(!Array.isArray(items)||items.length>batch.length)throw Error('schema')
        const handled=new Set()
        for(const item of items){
          const row=byId.get(item?.id)
          if(!row||item.status?.privacyStatus!=='public'||handled.has(item.id))continue
          const hit=fromDescription(row,{...item.snippet,id:item.id},members,day)
          if(hit){handled.add(item.id);facts.set(item.id,hit);report.api++}
        }
      }catch{report.failed++;break}
    }
  }
  for(const row of targets){
    apply(row,facts.get(row.id),members,day)
    report[row.memberBasis==='description'?'credited':row.descriptionState||'pending']++
  }
  return report
}

// Match already bundled IDs only. Keep the offline list small and avoid
// copying stale fallback metadata into the live catalog.
export function updateFallback(fallback,videos){
  const index=new Map(videos.map(row=>[row.id,row]))
  const match=row=>{
    const current=index.get(row.id)
    if(!current||(!previous(current)&&!previous(row)))return row
    const result={...row,members:current.members}
    for(const field of ['descriptionState','memberBasis','evidence','tagged']){
      if(current[field]!==undefined)result[field]=current[field]
      else delete result[field]
    }
    return result
  }
  fallback.latest.videos=fallback.latest.videos.map(match)
  fallback.videos.items=fallback.videos.items.map(match)
}
