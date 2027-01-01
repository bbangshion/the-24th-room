import { readFileSync, statSync } from 'node:fs'
import type { Plugin } from 'vite'
import type { MemberId, Photo } from '../src/data/model'
import {buildSocial192} from '../src/data/socialIndex192.ts'
import { fromFeed } from '../src/data/feedValidation'

export function memberPhotoIndex():Plugin{
  const file='public/data/archive.json'
  const shards=new Map<string,string>()
  let stamp=-1
  function refresh(){
    const now=statSync(file).mtimeMs
    if(stamp===now)return
    const {photos}=fromFeed('archive', JSON.parse(readFileSync(file,'utf8')))
    const byMember=new Map<MemberId,Photo[]>()
    for(const photo of photos) {
      for(const id of new Set(photo.members)){
        const rows=byMember.get(id) ?? []
        rows.push(photo)
        byMember.set(id,rows)
      }
    }
    if(byMember.size!==24)throw Error('Incomplete roster for member photos')
    const next=new Map<string,string>()
    const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10)
    const social=JSON.stringify(buildSocial192(photos,today))
    if(Buffer.byteLength(social)>320000)throw Error('Social overview size exceeded')
    next.set('data/social192.json',social)
    for(const [id,rows] of byMember){
      const payload=JSON.stringify({schema:1,photos:rows,objekts:[]})
      if(Buffer.byteLength(payload)>1_500_000)throw Error('Member photo feed exceeds budget · '+id)
      next.set('data/member-photos/'+id+'.json',payload)
    }
    shards.clear()
    for(const [path,body] of next)shards.set(path,body)
    stamp=now
  }
  return {
    name:'member-photo-index',
    generateBundle(){
      refresh()
      for(const [fileName,source] of shards)this.emitFile({type:'asset',fileName,source})
    },
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const name=req.url?.split('?')[0].slice(1)
        if(!name || name!=='data/social192.json'&&!/^data\/member-photos\/S(?:0[1-9]|1\d|2[0-4])\.json$/.test(name))return next()
        refresh()
        const body=shards.get(name)
        if(!body)return next()
        res.setHeader('Content-Type','application/json')
        res.end(body)
      })
    }
  }
}
