import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import { atomically } from './network.mjs'
import { existsSync } from 'node:fs'
import { appendFile } from 'node:fs/promises'
import { titleMembers } from './castRules.mjs'
import prints from '../../src/features/exhibition/prints.json' with { type:'json' }

// Only use the installed print of the exact post. No borrowing a portrait from another era.
export function connectPrints(photos, exists=existsSync) {
  let linked=0
  for(const p of photos){
    if(p.members?.length!==1||p.image||!p.id.startsWith('andless-reference-'))continue
    const id=p.members[0], slug='andless-'+id.toLowerCase()+'-1'
    const row=prints[id]?.find(([key,date,source,,,kind])=>key===slug&&kind==='concept'&&p.source===source&&p.date===date)
    if(!row||p.id!=='andless-reference-'+id.toLowerCase())continue
    const path='portraits/dec26/'+slug
    if(!['-m.webp','-hd.webp'].every(x=>exists(new URL('../../public/'+path+x,import.meta.url))))continue
    p.image=path+'-m.webp'
    p.high=path+'-hd.webp'
    p.original=row[3]
    delete p.unavailable
    linked++
  }
  return linked
}

// Require corroboration even for individual fancams. Keep ambiguous mentions separate from credits.
export function corroborate(videos,members,day){
  let linked=0
  for(const v of videos){
    if(v.members.length||v.unavailable||v.series||v.fanFocus||v.broadcast?.cut==='focus'||
      v.kind==='signal'||!v.date||v.date>day||v.descriptionState==='roster'||!/^[\w-]{11}$/.test(v.id))continue
    const text=v.title.normalize('NFKC')
    if(!/직[캠켐]|팬캠|focus|fan[ -]?cam|세로크롭|チッケム/iu.test(text)||
      /풀샷|단체|전원|group|모음|리액션|full\s*(?:group|shot)|교차편집/i.test(text))continue
    const [id,...rest]=titleMembers(text,members,v.date,false)
    if(!id||rest.length||v.tagged?.some(t=>t!==id))continue
    const person=members.find(m=>m.id===id)
    if(!person)continue
    const words=new Set(text.toLowerCase().split(/[^\p{L}\p{N}]+/u))
    const direct=words.has(person.ko)||words.has(person.en.toLowerCase())
    if(!direct||(!v.tagged?.includes(id)&&!(words.has(person.ko)&&words.has(person.en.toLowerCase()))))continue
    v.members=[id]
    v.memberBasis='title'
    v.evidence='https://www.youtube.com/watch?v='+v.id
    delete v.descriptionState
    linked++
  }
  return linked
}
export function compareEditions(current,prior){
  const incoming=new Set(current.map(c=>c.id)),old=new Set(prior.map(c=>c.id))
  return {added:[...incoming].filter(id=>!old.has(id)),retained:[...old].filter(id=>!incoming.has(id))}
}
export async function audit162({archive,videos,previous,current,linked,credits,broken}){
  const ids=new Set(), duplicates=new Set()
  for(const r of [...archive.photos,...videos.items,...archive.objekts]){
    const k=r.kind+':'+r.id
    if(ids.has(k))duplicates.add(k)
    ids.add(k)
  }
  const empty=archive.photos.filter(p=>!p.image||p.unavailable).length
  const missing=videos.items.filter(v=>!v.members.length)
  const message=['### WAV 16.1','전시 인화본 연결 '+linked+' / 이미지 확인 필요 '+empty+
    ' / 중복 ID '+duplicates.size+' / 반복 오류 URL '+broken.size,
    '출연 근거 교차 확인 '+credits+' / 출연 미확정 '+missing.length+' / 그중 후보 태그 있음 '+missing.filter(v=>v.tagged?.length).length]
  if(current){
    const {added,retained}=compareEditions(current,previous)
    const newSet=new Set(added)
    const groups=[...new Set(current.filter(x=>newSet.has(x.id)).map(x=>x.season+' '+x.serial))].filter(s=>/^[\w -]{1,60}$/.test(s))
    message.push('Objekt 신규 '+added.length+' / 원본 목록에서 빠져 이전 기록 유지 '+retained.length+' / 등록 '+archive.objekts.length,groups.slice(0,20).join(' / '))
    if(retained.length)console.warn('::warning::Objekt source coverage changed. Retaining known editions.')
  }else message.push('Objekt 원본 대조 보류')
  if(duplicates.size)throw Error('WAV duplicate catalog ID')
  if(empty)console.warn('::warning::Review '+empty+' photo records without a usable image')
  console.log(message.join('\n'))
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,message.join('\n\n')+'\n\n')
}


// Keep verified copies of the five existing archive originals, without re-encoding.
const masters=[
  [
    "photo-99671612d0a033c8a08560",
    "https://raw.githubusercontent.com/bbangshion/chaewon-archive/main/public/images/chaewon-fandom/cw-fandom-f7c3edc8d84d9dfa2782a2e8.webp",
    "c0a988f3585863228d2a5584c159e1c260950f07c175e4cf79371b48dfc993d6"
  ],
  [
    "photo-1110018c2b6f641b67df12",
    "https://raw.githubusercontent.com/bbangshion/chaewon-archive/main/public/images/chaewon-fandom/cw-fandom-548c140b0c7d49b41a59691e.webp",
    "664ae2894eed9ca19974bc9f16290bfdc575f1b6353c03096f0976c8ac80257a"
  ],
  [
    "photo-457ed7eed6ed94d2f793c8",
    "https://raw.githubusercontent.com/bbangshion/chaewon-archive/main/public/images/chaewon-fandom/cw-fandom-0a90e2cd10f7d388669f198e.webp",
    "680a6e8e8d34035f7d22190deb880b3070f9ad92b75d25af939cd2ad3c3eed7b"
  ],
  [
    "photo-a107f818f18fe2b1ef0cbd",
    "https://raw.githubusercontent.com/bbangshion/hayeon-archive/main/public/images/hayeon-fandom/hy-fandom-1a6661e30f14396d29a1eead.webp",
    "a59bb88926421506621cf4f0d75f735513c1bbde4725ec13e3b18eb6c9b54437"
  ],
  [
    "photo-25e8a209d4b7dd8d800cba",
    "https://raw.githubusercontent.com/bbangshion/hayeon-archive/main/public/images/hayeon-fandom/hy-fandom-6edc53ed1236f8bf6426e482.webp",
    "0367fdd960da13c773a7f66f0cf8d686d5922fc6e398e1d1c228fa6b5af43efe"
  ]
]
export async function cachePrints(get=fetch,root=new URL('../../public/media/wav-editions/',import.meta.url)){
  const valid=(data,hash)=>data&&createHash('sha256').update(data).digest('hex')===hash
  const cached=await Promise.all(masters.map(async([name,url,hash])=>{
    const path=fileURLToPath(new URL(name+'.webp',root))
    if(valid(await readFile(path).catch(()=>null),hash))return true
    try{
      const response=await get(url,{signal:AbortSignal.timeout(9500),redirect:'error',credentials:'omit'})
      if(!response.ok||Number(response.headers.get('content-length'))>500000)return false
      const body=Buffer.from(await response.arrayBuffer())
      if(!valid(body,hash))return false
      await atomically(path,body)
      return true
    }catch{return false}
  }))
  console.log('Monthly archive originals',cached.filter(Boolean).length,'/',masters.length)
  return cached.every(Boolean)
}
