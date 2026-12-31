import {journal} from './lib/journal187.mjs'
import {readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import type {Plugin} from 'vite'
import {validateCollection,readBlogIndex,albumPath} from '../src/data/officialBlog.ts'
import type {BlogCard} from '../src/data/officialBlog.ts'
import {cache,coverKey} from './blog-covers.mjs'

// Only metadata is fetched when the tab opens. The hash prevents mismatched albums
// across Pages deployments, even when the post keeps its original slug and size.
export function blogIndex():Plugin {
  const source='content/official-blog.json'
  const files=new Map<string,string|Buffer>()
  let stamp=''
  function refresh(){
    const now=[source,'public/data/archive.json','public/data/videos.json'].map(file=>statSync(file).mtimeMs).join('|')
    if(now===stamp)return
    const rows=validateCollection(JSON.parse(readFileSync(source,'utf8')))
    const next=new Map<string,string|Buffer>()
    const describe=journal()
    const bodies:Record<string,string>={}
    const posts=rows.map((row)=>{
      const {photos,copy,...post}=row as typeof row&{copy?:string}
      const {frames,tags,related}=describe(post,photos)
      if(typeof copy==='string'&&copy.length<=30000)bodies[post.id]=copy
      const payload=JSON.stringify({id:post.id,photos,frames,...(typeof copy==='string'&&copy.length<=30000?{copy}:{})})
      const revision=createHash('sha256').update(payload).digest('hex').slice(0,16)
      const card:BlogCard={...post,count:photos.length,revision,tags:tags as BlogCard['tags'],related:related as BlogCard['related']}
      const name=coverKey(post.cover)+'.webp'
      try{
        const file=readFileSync(cache+'/'+name)
        if(file.length<=180000 && file.subarray(8,12).toString()==='WEBP'){
          card.preview='media/blog/'+name
          next.set(card.preview,file)
        }
      }catch{ /* Keep the official cover URL if the build is offline */ }
      next.set(albumPath(card),payload)
      return card
    })
    const text=JSON.stringify(bodies)
    const lookup='data/blog.find-'+createHash('sha256').update(text).digest('hex').slice(0,16)+'.json'
    next.set(lookup,text)
    const index={schema:1 as const,posts,lookup}
    readBlogIndex(index)
    next.set('data/blog.json',JSON.stringify(index))
    files.clear()
    for(const [file,data] of next)files.set(file,data)
    stamp=now
  }
  return {
    name:'official-blog',
    generateBundle(){
      refresh()
      for(const [fileName,source] of files)this.emitFile({type:'asset',fileName,source})
    },
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const path=req.url?.split('?')[0].slice(1)
        if(!path||!(/^(?:data\/blog[./]|media\/blog\/)/.test(path)))return next()
        refresh()
        const data=files.get(path)
        if(!data)return next()
        res.setHeader('Content-Type',path.endsWith('.webp')?'image/webp':'application/json')
        res.end(data)
      })
    }
  }
}
