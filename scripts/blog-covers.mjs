// Generate bounded display thumbnails of public social covers only, outside the source tree.
import {createHash} from 'node:crypto'
import {mkdir,readFile,stat,writeFile,rename} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {validateCollection} from '../src/data/officialBlog.ts'
export const coverKey=s=>createHash('sha256').update(s).digest('hex').slice(0,20)
export const cache='.sync-work/blog-covers'
const limit=8*1024*1024
async function prepare(){
  const {default:sharp}=await import('sharp')
  const posts=validateCollection(JSON.parse(await readFile('content/official-blog.json','utf8')))
  const queue=[...new Set(posts.map(p=>p.cover))]
  const end=Date.now()+155_000
  let saved=0,hits=0,failed=0
  await mkdir(cache,{recursive:true})
  const next=async()=>{
    while(queue.length&&Date.now()<end){
      const url=queue.shift(),out=cache+'/'+coverKey(url)+'.webp'
      try{
        if(await stat(out).then(s=>s.isFile()&&s.size>20&&s.size<180000).catch(()=>false)){hits++;continue}
        const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(14_000)})
        if(!res.ok||!res.body||!/^image\/(jpeg|png|webp)/i.test(res.headers.get('content-type')||'')||Number(res.headers.get('content-length'))>limit){
          await res.body?.cancel()
          throw Error('Cover unavailable')
        }
        const chunks=[]
        let size=0
        for await(const chunk of res.body){
          size+=chunk.byteLength
          if(size>limit)throw Error('Cover over budget')
          chunks.push(chunk)
        }
        const bytes=await sharp(Buffer.concat(chunks),{limitInputPixels:50_000_000}).rotate()
          .resize({width:620,height:620,fit:'inside',withoutEnlargement:true}).webp({quality:75}).toBuffer()
        if(bytes.length>180000)throw Error('Cover over budget')
        await writeFile(out+'.part',bytes)
        await rename(out+'.part',out)
        saved++
      }catch{failed++}
      await new Promise(r=>setTimeout(r,250))
    }
  }
  await Promise.all([next(),next(),next()])
  console.log('Album covers · prepared '+saved+' · reused '+hits+' · remote '+(failed+queue.length))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await prepare()
