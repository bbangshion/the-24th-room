import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {digest,guard,isRelease} from './seal.mjs'
import {readHistory,record,summary} from './monitor.mjs'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const url='https://bbangshion.github.io/the-24th-room/'
export function siteRoot(value){
 const u=new URL(value||url)
 guard((u.href===url||/^http:\/\/127\.0\.0\.1:\d+\/$/.test(u.href)),'site-address')
 return u.href
}
export async function verify(base,expected,fetcher=fetch){
 const get=async path=>{
  const u=new URL(path,siteRoot(base))
  u.searchParams.set('wav22',String(Date.now()))
  let r
  try{r=await fetcher(u,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000),headers:{'cache-control':'no-cache'}})}
  catch{throw Error('network')}
  if(!r.ok)throw Error(r.status===404?'missing':'network')
  guard(Number(r.headers.get('content-length'))<=8388608,'oversize')
  const b=Buffer.from(await r.arrayBuffer())
  guard(b.length<=8388608,'oversize')
  return b
 }
 const manifest=await get('data/release220.json')
 if(expected)guard(digest(manifest)===expected,'version')
 let m
 try{m=JSON.parse(manifest)}catch{throw Error('manifest')}
 guard(isRelease(m),'manifest')
 const files=m.checks.slice()
 let coverage
 const read=async()=>{
  while(files.length){
   const item=files.shift()
   const body=await get(item.path)
   guard(item.bytes===body.length&&digest(body)===item.sha256,'mixed')
   if(item.path==='data/coverage216.json')coverage=JSON.parse(body)
  }
 }
 await Promise.all(Array.from({length:5},read))
 guard(coverage?.profiles===24&&coverage?.issues?.length===0,'coverage')
 return {release:m.release,rows:coverage.rows,at:Date.now(),seal:digest(manifest)}
}
const reasons=['missing','network','oversize','version','manifest','mixed','coverage','render','tool','site-address']
function why(e){return reasons.includes(e?.message)?e.message:'error'}
export async function retry(check,delay=wait){
 let failures=[]
 const start=Date.now()
 for(const t of [0,30000,90000]){
  if(t)await delay(Math.max(0,t-(Date.now()-start)))
  try{return {...await check(),ok:true,reason:'',recover:false}}
  catch(err){failures.push(why(err))}
 }
 const reason=failures.at(-1)
 // Reject a partial release, never redeploy a previous version solely due to an outage of the runner.
 const recover=failures.every(r=>['missing','manifest','mixed','coverage','oversize'].includes(r))
 return {ok:false,reason,recover,failures}
}
export async function smoke(base,release,viewport,chrome,offline=false){
 const {chromium}=await import('playwright-core')
 const browser=await chromium.launch({executablePath:chrome,headless:true})
 try{
  const page=await browser.newPage({viewport,reducedMotion:'reduce',locale:'ko-KR',serviceWorkers:'block'})
  page.setDefaultTimeout(18000)
  await page.addInitScript(()=>{if(self===top)localStorage.setItem('24th.opened.4','1')})
  await page.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url())
   if(['media','image'].includes(req.resourceType())||!['GET','HEAD','OPTIONS'].includes(req.method()))return route.abort()
   if(u.href.startsWith(base)||(!offline&&u.protocol==='https:'&&['/functions/v1/archive-pulse','/archive-pulse/v1'].includes(u.pathname)))return route.continue()
   return route.abort()
  })
  const nav=async hash=>page.goto(base+'?lang=ko#/'+hash,{waitUntil:'domcontentloaded'})
  await nav('home')
  await page.locator('.homeFolio .front206').first().waitFor()
  await nav('members')
  const search=page.locator('.directory209 input[type=search]').first()
  await search.fill('박시온')
  await page.waitForFunction(()=>{const idx=document.querySelectorAll('.directory209 .member-card .indexName205 small')
    return idx.length===1&&idx[0].textContent.trim()==='S20'})
  await nav('media/parts?video=6q8UMVXhXsE')
  await page.locator('.p200-focus[data-selected="6q8UMVXhXsE"]').waitFor()
  guard(await page.locator('.p200 [data-part-film]').count()>=20,'render')
  await nav('my/health')
  await page.locator('.healthSources212 [data-source220=mv]').waitFor()
  await page.locator('.coverage216 [data-provider=x]').waitFor()
  await page.waitForFunction(()=>!document.querySelector('.healthSources212 a[data-state=pending]'),undefined,{timeout:8500}).catch(()=>{})
  const check=await page.evaluate(async()=>{
    const res=await fetch(new URL('data/release220.json',document.baseURI),{cache:'no-store'})
    const m=await res.json()
    return {release:m.release,live:Object.fromEntries([...document.querySelectorAll('.healthSources212 [data-source220]')].map(a=>[a.dataset.source220,a.dataset.state]))}
  })
  guard(check.release===release,'version')
  return check.live
 }finally{await browser.close()}
}
const note=s=>{console.log(s);if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,s+'\n\n')}
async function run(){
 const [mode,historyFile,out]=process.argv.slice(2)
 const base=siteRoot(process.env.SITE),expected=process.env.SEAL
 if(mode==='publish'||mode==='restore'){
  guard(/^[a-f0-9]{64}$/.test(expected),'manifest')
  const v=await retry(()=>verify(base,expected))
  if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'ok='+v.ok+'\nrecover='+v.recover+'\n')
  if(v.ok){
   note('공개 화면용 파일 확인 완료  '+v.release+'  '+new Date(v.at).toISOString())
   writeFileSync('receipt220.json',JSON.stringify({release:v.release,seal:v.seal,at:v.at,mode}))
  }else{
   note('공개 검사 실패  '+v.failures.join(' / '))
   process.exitCode=1
  }
  return
 }
 guard(mode==='monitor'&&historyFile&&out,'mode')
 const before=readHistory(historyFile),at=Date.now()
 let v={at,ok:false,reason:'network'}
 try{
  const receipt=await verify(base)
  Object.assign(v,receipt,{reason:'render'})
  v.live=await smoke(base,v.release,{width:1440,height:960},process.env.CHROME)
  await smoke(base,v.release,{width:390,height:844},process.env.CHROME)
  Object.assign(v,{ok:true,reason:''})
 }catch(e){if(v.reason!=='render')v.reason=why(e);console.log('Public probe',v.reason,e.name)}
 v.at=Date.now()
 const history=record(before,v),stats=summary(history,v.at)
 writeFileSync(out,JSON.stringify({schema:1,history})+'\n')
 note('공개 점검  '+stats.passed+' / '+stats.expected+'  누락 '+stats.missing+'  '+(v.ok?'정상':v.reason))
 if(before.at(-1)?.reason!==v.reason){
  if(!v.ok)console.warn('::warning::Public site probe failed: '+v.reason)
  else if(before.length)note('공개 화면 점검이 다시 정상이에요')
 }
 if(!v.ok)process.exitCode=1
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await run()
