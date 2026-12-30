// The 15-minute check should not require a full npm install on an unchanged run.
import {appendFile,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {objektApi} from '../content/curation.mjs'

export function hasCandidate(raw,refs,now=new Date()) {
  if (!Array.isArray(raw?.collections)||!Array.isArray(refs)) return false
  const day=new Date(+now+32400000).toISOString().slice(0,10)
  const existing=new Map(refs.map(([id,form,audio])=>[id,{form,audio}]))
  return raw.collections.some(r=>{
    if (r?.artist!=='triples'||!r.slug||!Number.isFinite(Date.parse(r.createdAt))) return false
    if (new Date(Date.parse(r.createdAt)+32400000).toISOString().slice(0,10)>day) return false
    const prev=existing.get(r.slug)
    return !prev||prev.form!==r.onOffline||prev.audio!==r.hasAudio
  })
}

async function probe(){
  const response=await fetch(objektApi,{redirect:'error',signal:AbortSignal.timeout(14000),headers:{Accept:'application/json'}})
  const max=32_000_000
  if(!response.ok||Number(response.headers.get('content-length'))>max) throw Error('Unavailable')
  let n=0
  const pieces=[]
  for await(const chunk of response.body){
    n+=chunk.byteLength
    if(n>max)throw Error('Oversize')
    pieces.push(chunk)
  }
  const bytes=Buffer.concat(pieces)
  const refs=JSON.parse(await readFile(new URL('../public/data/objekt-reference.json',import.meta.url),'utf8'))
  const raw=JSON.parse(bytes)
  if(!Array.isArray(raw.collections)||raw.collections.length<10000)throw Error('Incomplete')
  if(!hasCandidate(raw,refs))return false
  await writeFile(join(process.env.RUNNER_TEMP,'editions166.json'),bytes,{flag:'wx'})
  return true
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const needed=await probe().catch(()=>{
    console.warn('::warning::Objekt 빠른 조회를 보류하고 기존 목록을 유지합니다')
    return false
  })
  await appendFile(process.env.GITHUB_OUTPUT,'needed='+needed+'\n')
}
