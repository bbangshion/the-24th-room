import {musicIndex196} from '../src/data/musicIndex196.ts'
import {gzipSync} from 'node:zlib'
import {readFileSync, readdirSync, statSync} from 'node:fs'
import type {Plugin} from 'vite'
import {fromFeed} from '../src/data/feedValidation'
import {parseInstagram,parseInstagramMonth} from '../src/data/instagramSchema.mjs'
import {mergeInstagram192} from '../src/data/socialTags192.ts'
import {taggedPosts} from './lib/albums.mjs'
import type {Member, Video} from '../src/data/model'

const folder='public/data/instagram-history'
const json=(path:string)=>JSON.parse(readFileSync(path,'utf8'))
export function memberMediaIndex(): Plugin {
  const shards=new Map<string,string>()
  let stamp=''
  function refresh() {
    const files=readdirSync(folder).filter(name=>/^\d{4}-\d\d\.json$/.test(name)).map(name=>folder+'/'+name).sort()
    const now=['src/data/core.json','public/data/videos.json','public/data/badge-war.json','content/era-replay.json','public/data/instagram.json',...files].map(f=>f+statSync(f).mtimeMs).join('|')
    if(stamp===now)return
    const core=json('src/data/core.json')
    const members:Member[]=core.members
    const videos=fromFeed('videos',json('public/data/videos.json')).items
    const feed=parseInstagram(json('public/data/instagram.json'))
    const posts=files.flatMap(name=>{
      const data=parseInstagramMonth(json(name))
      if(!data)throw Error('Invalid Instagram snapshot '+name)
      return data.items
    })
    if(!feed||members.length!==24)throw Error('Missing member media')
    const allPosts=mergeInstagram192(posts,feed.items)
    const groups=taggedPosts(allPosts,members)
    const reels=taggedPosts(allPosts,members,'reel')
    const next=new Map<string,string>()
    next.set('data/music-videos.json',JSON.stringify(musicIndex196(videos,core.releases)))
    const refs=new Set((readFileSync('content/era-replay.json','utf8')+readFileSync('public/data/badge-war.json','utf8')).match(/(?<=")[\w-]{11}(?=")/g)??[])
    const featured=videos.filter(v=>v.members.length&&(refs.has(v.id)||v.catalogGenre==='mv'||v.official&&/MV|Music Video/i.test(v.title)))
    next.set('data/screen-credits.json',JSON.stringify(Object.fromEntries(featured.map(v=>[v.id,v.members]))))
    for(const m of members){
      const items=videos.filter((v:Video)=>v.members.includes(m.id)||v.tagged?.includes(m.id))
      if(!items.length)throw Error('Empty video index '+m.id)
      const rows=groups.byId.get(m.id)??[]
      const common={schema:1,member:m.id}
      const social=JSON.stringify({...common,account:'triplescosmos',syncedAt:feed.syncedAt??rows[0]?.timestamp??null,items:rows})
      const clips=reels.byId.get(m.id)??[]
      const reelFeed={...common,account:'triplescosmos',syncedAt:feed.syncedAt??clips[0]?.timestamp??null,items:clips}
      const serialized=JSON.stringify(reelFeed)
      if(Buffer.byteLength(serialized)>1800000||!parseInstagram(reelFeed,2400))throw Error('Invalid member reels · '+m.id)
      next.set('data/member-reels/'+m.id+'.json',serialized)
      const payload=JSON.stringify({...common,items})
      if(Buffer.byteLength(payload)>800000||Buffer.byteLength(social)>1800000||!parseInstagram(JSON.parse(social),2400))throw Error('Invalid member media · '+m.id)
      next.set('data/member-videos/'+m.id+'.json',payload)
      next.set('data/member-posts/'+m.id+'.json',social)
    }
    shards.clear()
    for(const [name,value] of next)shards.set(name,value)
    stamp=now
  }
  return {
    name:'member-media-index',
    generateBundle(){
      refresh()
      for(const key of ['archive','videos']){
        const name='data/'+key+'.json'
        this.emitFile({type:'asset',fileName:name+'.gz',source:gzipSync(readFileSync('public/'+name),{level:8})})
      }
      for(const [fileName,source] of shards)this.emitFile({type:'asset',fileName,source})
    },
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const name=req.url?.split('?')[0].slice(1)
        if(!name||name!=='data/music-videos.json'&&name!=='data/screen-credits.json'&&!/^data\/member-(?:videos|posts|reels)\/S(?:0[1-9]|1\d|2[0-4])\.json$/.test(name))return next()
        refresh()
        const body=shards.get(name)
        if(!body)return next()
        res.setHeader('Content-Type','application/json')
        res.end(body)
      })
    }
  }
}
