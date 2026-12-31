import {appendFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {blogImage,validateCollection} from '../src/data/officialBlog.ts'

export function chooseBatch(posts,bucket,size=48){
  const entries=posts.flatMap(p=>p.photos.map((url,i)=>({post:p.id,n:i+1,url})))
  if(!entries.length)return []
  const at=(bucket*size)%entries.length
  const batch=Array.from({length:Math.min(size,entries.length)},(_,i)=>entries[(at+i)%entries.length])
  // Also check both ends of the latest post, even when the rotation is elsewhere.
  return [...new Set([entries[0],entries[posts[0].photos.length-1],...batch])]
}
function signature(bytes){
  const hex=bytes.toString('hex')
  return hex.startsWith('ffd8ff')||hex.startsWith('89504e470d0a1a0a')||
    /^GIF8[79]a/.test(bytes.toString('latin1'))||bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'||
    /^ftyp(avis|avif|mif1|heic)/.test(bytes.toString('ascii',4,12))
}
export async function probeImage(url,request=fetch){
  if(!blogImage(url))return 'invalid'
  let reader
  try{
    const response=await request(url,{headers:{Range:'bytes=0-31'},redirect:'error',signal:AbortSignal.timeout(4500)})
    reader=response.body?.getReader()
    if([404,410].includes(response.status))return 'missing'
    if(!response.ok||!reader)return 'unknown'
    let data=Buffer.alloc(0)
    while(data.length<16){
      const {value,done}=await reader.read()
      if(done)break
      data=Buffer.concat([data,Buffer.from(value.subarray(0,32-data.length))])
    }
    if(signature(data))return 'ok'
    const type=response.headers.get('content-type')||''
    return /^(image\/(jpeg|png|gif|webp)|text\/html)/i.test(type)?'invalid':'unknown'
  }catch{return 'unknown'}
  finally{if(reader)await reader.cancel().catch(()=>{})}
}
export async function auditBatch(batch,request=fetch,end=Date.now()+38000){
  const queue=[...batch],results=[]
  async function worker(){
    while(queue.length&&Date.now()<end){
      const row=queue.shift()
      let status=await probeImage(row.url,request)
      if(status==='missing'||status==='invalid'){
        const again=await probeImage(row.url,request)
        if(again!==status)status=again==='ok'?'ok':'unknown'
      }
      results.push({post:row.post,n:row.n,status})
    }
  }
  await Promise.all([worker(),worker(),worker()])
  return results
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const posts=validateCollection(JSON.parse(await readFile('content/official-blog.json','utf8')))
  const batch=chooseBatch(posts,Math.floor(Date.now()/21600000))
  const results=await auditBatch(batch)
  const issues=results.filter(x=>x.status==='missing'||x.status==='invalid')
  const ok=results.filter(x=>x.status==='ok').length
  const summary=['### 공식 블로그 사진 표본 점검','대상 '+batch.length+'장 / 파일 형식 확인 '+ok+'장 / 재확인 필요 '+issues.length+'장 / 응답 미확인 '+(batch.length-ok-issues.length)+'장']
  for(const p of issues){
    const text='글 '+p.post+' 사진 '+p.n+' ('+p.status+')'
    summary.push('- '+text)
    console.warn('::warning::'+text)
  }
  console.log(summary[1])
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,summary.join('\n')+'\n')
}
