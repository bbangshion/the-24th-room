// Immutable inventory of the files read by the home, lookup, health and video views.
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

export const digest=buf=>createHash('sha256').update(buf).digest('hex')
export const baseFiles=['index.html','data/blog.json','data/latest.json','data/brief212.json',
 'data/coverage216.json','data/monitor220.json','data/proof220.json','data/music-videos.json',
 'data/gravity.json','data/gravity-live.json','data/member-photos/S20.json',
 'data/member-videos/S20.json','media/albums/love-pop-pt1.webp','media/albums/baby-flower-jp.webp','media/albums/andless.webp']
export const safeName=n=>typeof n==='string'&&/^(?:index\.html|(?:data|media|assets)\/[A-Za-z\d_./-]+\.(?:json|js|css|webp))$/.test(n)&&!n.includes('..')&&!n.includes('//')
export function guard(ok,msg){if(!ok)throw Error(msg)}
export function buildSeal(dir,release,now=new Date()){
 guard(/^\d{1,18}-\d{1,4}$/.test(release),'invalid release')
 const get=n=>{guard(safeName(n),'path');return readFileSync(join(dir,n))}
 const json=n=>JSON.parse(get(n))
 const blog=json('data/blog.json'),first=blog.posts[0],lookup=blog.lookup
 guard(blog.schema===1&&/^data\/blog\.find-[0-9a-f]{16}\.json$/.test(lookup)&&lookup.includes(digest(get(lookup)).slice(0,16)),'blog index')
 const album='data/blog/'+first.id+'-'+first.revision+'.json'
 guard(/^\d{1,16}$/.test(first.id)&&/^[a-f0-9]{16}$/.test(first.revision)&&digest(get(album)).startsWith(first.revision),'blog album')
 const details=json(album)
 guard(details.id===first.id&&details.photos.length===first.count&&details.frames.length===first.count&&first.count>0,'album frames')
 const html=get('index.html').toString()
 const js=html.match(/<script[^>]+src="\.\/(assets\/index-[a-zA-Z0-9_-]+\.js)"/)?.[1]
 guard(js,'missing app entry')
 const coverage=json('data/coverage216.json'),proof=json('data/proof220.json')
 guard(coverage.profiles===24&&coverage.issues?.length===0&&proof.editions>=20&&proof.members===24&&proof.sample?.size===240,'archive checks')
 guard(json('data/music-videos.json').length===proof.editions&&json('data/brief212.json').rows.length>0,'incomplete index')
 // A member must see the same cast from a profile, related clip and the global archive.
 const catalog=json('data/videos.json').items
 guard(catalog.length===coverage.totals.videos,'video count')
 const byId=new Map(catalog.map(v=>[v.id,v]))
 guard(byId.size===catalog.length,'video ids')
 for(let i=1;i<=24;i++){
   const id='S'+String(i).padStart(2,'0')
   const list=json('data/member-videos/'+id+'.json')
   const expected=new Set(catalog.filter(v=>v.members.includes(id)||v.tagged?.includes(id)).map(v=>v.id))
   guard(list.member===id&&list.items.length===expected.size&&list.items.every(v=>{
    const original=byId.get(v.id)
    return expected.delete(v.id)&&JSON.stringify(original.members)===JSON.stringify(v.members)&&
      JSON.stringify(original.tagged)===JSON.stringify(v.tagged)&&original.credit220===v.credit220
   })&&!expected.size,'member video shard '+id)
 }
 const files=[...new Set([...baseFiles,js,lookup,album])]
 const checks=files.map(path=>{
   const b=get(path)
   guard(b.length>0&&b.length<=8*1024*1024,'invalid size '+path)
   return {path,sha256:digest(b),bytes:b.length}
 })
 const data={schema:1,version:'22.0',release,builtAt:now.toISOString(),checks}
 const body=Buffer.from(JSON.stringify(data)+'\n')
 writeFileSync(join(dir,'data/release220.json'),body)
 return digest(body)
}
export function isRelease(m){
 if(!m||m.schema!==1||m.version!=='22.0'||!/^\d{1,18}-\d{1,4}$/.test(m.release)||!Number.isFinite(Date.parse(m.builtAt))||
    !Array.isArray(m.checks)||m.checks.length>36||!m.checks.every(r=>r&&safeName(r.path)&&/^[a-f0-9]{64}$/.test(r.sha256)&&Number.isSafeInteger(r.bytes)&&r.bytes>0&&r.bytes<=8388608))return false
 const paths=new Set(m.checks.map(r=>r.path))
 return paths.size===m.checks.length&&baseFiles.every(x=>paths.has(x))&&m.checks.some(x=>x.path.startsWith('assets/index-'))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {GITHUB_RUN_ID:id,GITHUB_RUN_ATTEMPT:attempt}=process.env
 console.log('seal='+buildSeal('dist',(id||'1')+'-'+(attempt||'1')))
}
