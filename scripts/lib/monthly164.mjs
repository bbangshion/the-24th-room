import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { atomically, bytes, mapLimit } from './network.mjs'
import book from '../../src/features/exhibition/prints.json' with { type:'json' }

export async function preview(data){
  return sharp(data).resize({width:256,height:326,fit:'inside',withoutEnlargement:true}).webp({quality:82,effort:2}).toBuffer()
}
const digest=data=>createHash('sha256').update(data).digest('hex').slice(0,24)
const hashId=(key,day)=>digest(day+' '+key)
const archive=/^https:\/\/(?:cdn\.publishingkit\.net\/|raw\.githubusercontent\.com\/bbangshion\/(?:chaewon|yeonji|hayeon)-archive\/main\/public\/images\/|pbs\.twimg\.com\/media\/)/
const card=/^https:\/\/resources\.cosmo\.fans\/images\/collection-front-image\/2000\//
export function available(row,day){
  if(!row.original||!row.image||row.unavailable||row.members?.length!==1||!book[row.members[0]]||
    !/^[a-zA-Z0-9_-]{1,155}$/.test(row.id)||row.sameAs||!row.source?.startsWith('https://')||
    !['photo','objekt'].includes(row.kind)||row.date&&row.date>day)return false
  if(row.kind==='photo'&&(!archive.test(row.original)||row.id.startsWith('andless-reference-')))return false
  if(row.kind==='objekt'&&!card.test(row.original))return false
  return !book[row.members[0]].some(x=>x[0]===row.id||x[3]===row.original)
}
// Compare the eight-by-eight colour grids so close-ups in the same outfit can still be different photographs.
export function similar(a,b){
  if(!a||!b)return false
  let total=0
  const x=Buffer.from(a,'base64'), y=Buffer.from(b,'base64')
  if(x.length!==192||y.length!==192)return false
  for(let i=0;i<x.length;i++)total+=Math.abs(x[i]-y[i])
  return total/x.length<4.2
}
export async function quality(buffer) {
  const input=sharp(buffer,{limitInputPixels:40000000,failOn:'error',pages:1})
  const m=await input.metadata()
  if(!['jpeg','webp','png','avif','heif'].includes(m.format)||m.pages>1||Math.max(m.width,m.height)<1280||Math.min(m.width,m.height)<750)return
  const pic=input.autoOrient()
  const rgb=await pic.clone().resize(224,224,{fit:'fill',fastShrinkOnLoad:false}).toColourspace('srgb').removeAlpha().raw().toBuffer()
  const profile=sharp(rgb,{raw:{width:224,height:224,channels:3}})
  const tiny=await profile.clone().resize(8,8,{fit:'fill'}).raw().toBuffer()
  const mono=await profile.clone().resize(200,200,{fit:'fill'}).greyscale().raw().toBuffer()
  let edge=0
  for(let i=201;i<mono.length;i++)if(i%200)edge+=Math.abs(2*mono[i]-mono[i-1]-mono[i-200])
  if(edge<mono.length*2.6)return
  return {sig:tiny.toString('base64'),pic}
}
async function get(url){
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(9000),credentials:'omit'})
  if(!res.ok||!res.headers.get('content-type')?.startsWith('image/')){await res.body?.cancel();throw Error('Photo unavailable')}
  return bytes(res,15000000)
}
const skip=new Set(['photo-99671612d0a033c8a08560','photo-1110018c2b6f641b67df12','photo-457ed7eed6ed94d2f793c8','photo-a107f818f18fe2b1ef0cbd','photo-25e8a209d4b7dd8d800cba'])
export function ordered(rows,period,seen=[]){
  const recent=new Set(seen)
  const keys=rows.map(r=>({r,rank:recent.has(r.id)?2:r.date?.startsWith(period)?0:1,key:hashId(r.id,period)}))
  return keys.sort((a,b)=>a.rank-b.rank||(b.r.date||'').localeCompare(a.r.date||'')||a.key.localeCompare(b.key)).map(x=>x.r)
}
// Separate immutable month manifests from the retained image pool. Never fetch photos on an ordinary page visit.
export async function monthly164({archive,day,root,load=get,seconds=125}){
  const period=day.slice(0,7),index=resolve(root,'data/monthly164.json')
  if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(period))throw Error('Month')
  const before=existsSync(index)?await readFile(index,'utf8'):''
  const current=before?JSON.parse(before):{v:1,items:{},months:{}}
  if(current.v!==1||!current.months||!current.items)throw Error('Index')
  const deadline=Date.now()+seconds*1000
  const members=Object.keys(book)
  const month=current.months[period]??={}
  const prior=Object.keys(current.months).filter(x=>x<period).sort().reverse().slice(0,3)
  const rows=[...archive.photos,...archive.objekts].filter(r=>!skip.has(r.id)&&available(r,day))
  const pool=current.items
  const existing=r=>!!(r&&/^[0-9a-f]{24}$/.test(r.key)&&existsSync(resolve(root,'media/press164/'+r.key+'.webp')))
  const queue=members.map(id=>{
    const seen=prior.flatMap(t=>current.months[t]?.[id]||[])
    const eligible=ordered(rows.filter(r=>r.members[0]===id),period,seen)
    const cuts=eligible.filter(r=>r.kind==='photo'),cards=eligible.filter(r=>r.kind==='objekt')
    const selected=(month[id]||[]).filter(x=>existing(pool[x])&&pool[x].member===id)
    const mix=[...cuts.slice(0,7),...cards.slice(0,2),...cuts.slice(7,13),...cards.slice(2,17),...cuts.slice(13,21)]
    const next=[...new Set([...cuts.filter(r=>r.date?.startsWith(period)).slice(0,12),...mix])]
    next.sort((a,b)=>Number(seen.includes(a.id))-Number(seen.includes(b.id)))
    return {id,selected,next}
  })
  let fetched=0
  for(let n=0;n<42&&Date.now()<deadline;n++){
    if(!queue.some(x=>x.selected.length<12&&x.next[n]))break
    await mapLimit(queue,6,async({id,selected,next})=>{
      const row=next[n]
      if(!row||selected.length>=12||selected.includes(row.id)||Date.now()>=deadline)return
      let item=pool[row.id]
      if(!existing(item)){
        if(Object.keys(pool).length>=1800)return
        try {
          const image=await quality(await load(row.original,row))
          if(!image||selected.some(x=>similar(pool[x].sig,image.sig)))return
          const {data,info}=await image.pic.resize({width:2260,height:2400,fit:'inside',withoutEnlargement:true}).webp({quality:90,effort:3}).toBuffer({resolveWithObject:true})
          if(data.length>1800000)return
          const key=digest(data)
          await atomically(resolve(root,'media/press164/'+key+'-t.webp'),await preview(data))
          await atomically(resolve(root,'media/press164/'+key+'.webp'),data)
          item=pool[row.id]={key,thumb:true,sig:image.sig,w:info.width,h:info.height,member:id,date:row.date,title:row.title,era:row.era,source:row.source,credit:row.credit,kind:row.kind}
          fetched++
        } catch {return}
      }
      if(item.member===id&&!selected.some(x=>similar(pool[x].sig,item.sig)))selected.push(row.id)
    })
  }
  // When the issuer is slow, use only previously verified plates belonging to that member.
  for(const {id,selected} of queue){
    if(selected.length<12)for(const [key,p] of Object.entries(pool)){
      if(selected.length>=12)break
      if(p.member===id&&existing(p)&&!selected.some(x=>similar(pool[x].sig,p.sig)))selected.push(key)
    }
    month[id]=selected
  }
  const payload={v:1,items:Object.fromEntries(Object.entries(pool).sort(([a],[b])=>a.localeCompare(b,'en'))),months:current.months}
  const after=JSON.stringify(payload)+'\n'
  if(before!==after)await atomically(index,after)
  const partial=queue.filter(q=>q.selected.length<12).map(q=>q.id)
  console.log('WAV monthly',period,'new plates',fetched,'ready',24-partial.length,'pending',partial.join(' '))
  return payload
}
