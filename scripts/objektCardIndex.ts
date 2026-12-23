import { readFileSync, statSync } from 'node:fs'
import type { Plugin } from 'vite'
import { objektBucket } from '../src/data/objektBucket.ts'
import type { Objekt } from '../src/data/model'

export function objektCardIndex():Plugin {
  const filename='public/data/archive.json'
  let stamp=-1
  const shards=new Map<string,string>()
  function index() {
    const modified=statSync(filename).mtimeMs
    if(stamp===modified)return
    const cards:Objekt[]=JSON.parse(readFileSync(filename,'utf8')).objekts
    if(!Array.isArray(cards)||!cards.length)throw Error('Objekt catalogue unavailable')
    const temp=new Map<string,Record<string,unknown>>()
    for(const {id,title,members,season,klass,serial,image,original} of cards){
      const name=objektBucket(id)
      const items=temp.get(name)??Object.create(null)
      if(Object.hasOwn(items,id))throw Error('Duplicate Objekt ID '+id)
      items[id]={title,members,season,klass,serial,image,original}
      temp.set(name,items)
    }
    shards.clear()
    for(const [path,entries] of temp){
      const data=JSON.stringify(entries)
      if(Buffer.byteLength(data)>180000)throw Error('Objekt index too large '+path)
      shards.set(path,data)
    }
    for(let i=1;i<=24;i++){
      const member='S'+String(i).padStart(2,'0')
      const solo=cards.filter(c=>c.members.length===1&&c.members[0]===member&&c.image)
      shards.set('data/daily-objekt/'+member+'.json',JSON.stringify(solo))
    }
    stamp=modified
  }
  return {
    name:'objekt-card-index',
    generateBundle(){
      index()
      for(const [fileName,source] of shards)this.emitFile({type:'asset',fileName,source})
    },
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const path=req.url?.split('?')[0]?.slice(1)
        if(!path||(!/^data\/objekt-cards\/[0-7][a-f0-9]\.json$/.test(path)&&!/^data\/daily-objekt\/S\d{2}\.json$/.test(path)))return next()
        index()
        const data=shards.get(path)
        if(!data)return next()
        res.setHeader('Content-Type','application/json')
        res.end(data)
      })
    }
  }
}
