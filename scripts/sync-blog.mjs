// Only visible public text and validated images. Discard raw HTML, cookies and private URLs.
import {readFile,writeFile,appendFile,rename} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {blogSitemap,normalized,validRef,validDay,postLink,blogImage,validateCollection} from '../src/data/officialBlog.ts'

const pause=ms=>new Promise(r=>setTimeout(r,ms))
const source='content/official-blog.json'
const issues=[]
const warn=s=>{issues.push(s);if(!process.env.NODE_TEST_CONTEXT)console.warn('::warning::'+s)}
function kstDay(x){
  if(validDay(x))return x
  // Preserve the publisher's calendar day for local timestamps without an offset.
  if(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?$/.test(x)&&validDay(x.slice(0,10)))return x.slice(0,10)
  if(!/^\d{4}-\d\d-\d\dT.*(Z|[+-]\d\d:\d\d)$/.test(x)||!Number.isFinite(Date.parse(x)))return undefined
  return new Date(Date.parse(x)+32400000).toISOString().slice(0,10)
}
// The channel exposes a dedicated XML file with absolute canonical URLs.
// A truncated or unexpected document cannot authorize removing any records.
export function parseList(xml){
  if(!/<urlset\b/.test(xml)||!/<\/urlset>\s*$/.test(xml)||/<!DOCTYPE/i.test(xml))throw Error('Unexpected blog sitemap')
  const seen=new Map()
  for(const row of xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/g)){
    const url=row[1].match(/<loc>([^<>]+)<\/loc>/)?.[1]?.trim()
    const stamp=row[1].match(/<lastmod>([^<>]+)<\/lastmod>/)?.[1]?.trim()
    const slug=url?.split('/').at(-1)
    const ref={id:slug?.split('-').at(-1),slug,modified:kstDay(stamp)}
    if(!validRef(ref)||url!==postLink(ref))throw Error('Unrecognized official blog entry')
    const prev=seen.get(ref.id)
    if(prev?.modified===ref.modified && prev.slug!==ref.slug)throw Error('Conflicting blog links')
    if(!prev||prev.modified<ref.modified)seen.set(ref.id,ref)
  }
  if(!seen.size||seen.size>5000||[...xml.matchAll(/<url\b/g)].length!==[...xml.matchAll(/<\/url>/g)].length)
    throw Error('Incomplete blog sitemap')
  return [...seen.values()]
}
// The public reader supplies a publication timestamp with the visible title.
// Only use matching, unambiguous dates. Do not persist other response fields.
function publicDates(value,dates,depth=0){
  if(!value||typeof value!=='object'||depth>16)return
  const day=kstDay(value.publishedAt)
  if(day)for(const v of Object.values(value)){
    if(typeof v!=='string'||v.length>400||!v.trim())continue
    const key=normalized(v)
    if(!dates.has(key))dates.set(key,new Set())
    dates.get(key).add(day)
  }
  for(const child of Object.values(value))if(child&&typeof child==='object')publicDates(child,dates,depth+1)
}
export async function parsePost(ref,html,dates){
  const {load}=await import('cheerio')
  const $=load(html)
  if(!validRef(ref)||$('link[rel=canonical]').attr('href')!==postLink(ref))throw Error('Missing public article')
  const body=$('[class*="S_Content-"]')
  if(body.length!==1)throw Error('Incomplete public post')
  const title=($('h1').first().text().trim()||$('meta[name="twitter:title"]').attr('content')||'').replace(/\s+/gu,' ').trim()
  const photos=[],seen=new Set()
  body.find('img').each((_,img)=>{
    const src=$(img).attr('data-src')||$(img).attr('src')
    if(!blogImage(src))throw Error('Unknown article image, review before import')
    const key=src.split('?')[0]
    if(!seen.has(key)){photos.push(src);seen.add(key)}
  })
  const cover=$('meta[property="og:image"]').attr('content')
  const matches=dates?.get(normalized(title))
  const published=kstDay($('meta[property="article:published_time"]').attr('content')||
    $('time[itemprop="datePublished"]').attr('datetime'))||(matches?.size===1?[...matches][0]:undefined)
  const article=body.clone()
  article.find('script,style,noscript,iframe,form,button,[hidden],[aria-hidden=true]').remove()
  article.find('br').replaceWith('\n')
  article.find('p,div,li,h2,h3,figcaption').append('\n')
  const copy=article.text().split('\n').map(line=>line.replace(/\s+/gu,' ').trim()).filter(Boolean).join('\n')
  const post={...ref,title,...(copy&&copy.length<=30000?{copy}:{}),...(published?{published}:{}),cover:blogImage(cover)?cover:photos[0],photos}
  validateCollection({schema:1,posts:[post]})
  return post
}
export function plan(refs,existing,full=false,bucket=Math.floor(Date.now()/21600000)){
  const current=new Map(existing.map(p=>[p.id,p]))
  const listed=new Set(refs.map(p=>p.id))
  if(refs.some(ref=>current.get(ref.id)?.modified>ref.modified))throw Error('STALE_BLOG')
  refs=[...refs].sort((a,b)=>(b.modified??'').localeCompare(a.modified??'')||Number(b.id)-Number(a.id))
  const changed=refs.filter(ref=>{
    const old=current.get(ref.id)
    return !old||old.slug!==ref.slug||old.modified!==ref.modified
  })
  const missing=existing.filter(p=>!listed.has(p.id))
  // Do not prune after an incomplete sitemap read.
  if(missing.length>Math.max(2,existing.length*.1))throw Error('Unexpected drop in blog coverage')
  const jobs=new Map(changed.map(ref=>[ref.id,ref]))
  if(full)refs.forEach((p,i)=>{if(i<3||i%24===bucket%24)jobs.set(p.id,p)})
  if(full && refs.length){
    // Cycle through a stable window even if early posts never provide body text.
    const start=(bucket*17)%refs.length
    for(let n=0;n<refs.length && jobs.size<24;n++){
      const ref=refs[(start+n)%refs.length]
      if(!current.get(ref.id)?.copy)jobs.set(ref.id,ref)
    }
  }
  return {jobs:[...jobs.values()],missing}
}
export async function reconcile(previous,work,load,limit=24){
  const rows=new Map(previous.map(p=>[p.id,p]))
  for(const post of work.missing)rows.delete(post.id)
  const queue=work.jobs.slice(0,limit)
  const worker=async()=>{
    while(queue.length){
      const ref=queue.shift()
      try{
        const body=await load(ref)
        if(body===null){rows.delete(ref.id);continue}
        let post=await parsePost(ref,body.html??body,body.dates)
        const prior=rows.get(ref.id)
        if(prior&&post.photos.length<prior.photos.length){
          // Check for a truncated response before accepting a smaller public album.
          const again=await load(ref)
          if(again===null){rows.delete(ref.id);continue}
          const verified=await parsePost(ref,again.html??again,again.dates)
          if(verified.photos.length<prior.photos.length){
            if(JSON.stringify(verified.photos)!==JSON.stringify(post.photos))throw Error('Inconsistent photo list')
            warn('Blog post '+ref.id+' changed from '+prior.photos.length+' to '+verified.photos.length+' photos, confirmed twice')
          }
          post=verified
        }
        if(!post.published&&prior?.published)post.published=prior.published
        if(!post.copy && prior?.copy && prior.slug===post.slug && prior.modified===post.modified && prior.title===post.title)post.copy=prior.copy
        rows.set(post.id,post)
      }catch{
        warn('Blog post '+ref.id+' incomplete, keeping the previous snapshot and retrying later')
      }
    }
  }
  await Promise.all([worker(),worker()])
  const posts=[...rows.values()].sort((a,b)=>Number(b.id)-Number(a.id))
  return validateCollection({schema:1,posts})
}
async function openPublicBrowser(){
  const {chromium}=await import('playwright')
  const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
  const browser=await chromium.launch(executablePath?{executablePath}:{channel:'chrome'}).catch(()=>chromium.launch())
  const context=await browser.newContext({locale:'ko-KR',serviceWorkers:'block'})
  // Only read the same public DOM available to a logged-out visitor.
  await context.route('**/*',route=>['image','media','font'].includes(route.request().resourceType())?
    route.abort():route.continue())
  async function visit(ref){
    const page=await context.newPage()
    const dates=new Map()
    page.on('response',res=>{
      if(!res.ok()||!res.headers()['content-type']?.includes('application/json')||
         !['fetch','xhr'].includes(res.request().resourceType()))return
      res.json().then(data=>publicDates(data,dates)).catch(()=>{})
    })
    try{
      await page.goto(postLink(ref),{waitUntil:'commit',timeout:17000})
      await page.waitForFunction(()=>document.querySelector('[class*="S_Content-"] img')||
        /(?:비공개|삭제된 게시|private or deleted).{0,240}\(403\)/isu.test(document.body?.innerText||''),null,{timeout:40000})
      await pause(550)
      if(page.url().split('?')[0]!==postLink(ref))throw Error('Unexpected blog redirect')
      if(!await page.locator('[class*="S_Content-"] img').count()){
        if(/(?:비공개|삭제된 게시|private or deleted).{0,240}\(403\)/isu.test(await page.locator('body').innerText()))return null
        throw Error('Incomplete blog content')
      }
      return {html:await page.content(),dates}
    }finally{await page.close()}
  }
  const deadline=Date.now()+240000
  return {close:()=>browser.close(),load:async ref=>{
    if(Date.now()>deadline)throw Error('Sync time budget')
    try{return await visit(ref)}
    catch(error){
      if(error?.name!=='TimeoutError'||Date.now()>deadline)throw error
      await pause(900)
      return visit(ref)
    }
  }}
}
async function sitemap(){
  const res=await fetch(blogSitemap,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(16000)})
  if(!res.ok)throw Error('Sitemap unavailable')
  const xml=await res.text()
  if(xml.length>3_000_000)throw Error('Unexpected sitemap size')
  return xml
}
export const encode=posts=>'{"schema":1,"posts":[\n'+posts.map(row=>JSON.stringify(row)).join(',\n')+'\n]}\n'
async function main(){
  const args=process.argv.slice(2)
  const fixture=args.find(s=>s.startsWith('--fixtures='))?.slice(11)
  const dry=args.includes('--probe')
  const local=await readFile(source,'utf8').catch(e=>{if(fixture&&e.code==='ENOENT')return '';throw e})
  const before=local?validateCollection(JSON.parse(local)):[]
  const output=async (name,value)=>{
    if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,name+'='+value+'\n')
  }
  let ctx
  let changed=false,needed=false,status='ok'
  try{
    const xml=fixture?await readFile(join(fixture,'posts.xml'),'utf8'):await sitemap()
    const refs=parseList(xml)
    const work=plan(refs,before,args.includes('--full')||!!fixture)
    if(!fixture&&!dry&&work.missing.length){
      // A short sitemap is insufficient evidence for deleting a verified album.
      const second=parseList(await sitemap())
      if(second.length!==refs.length||second.some(ref=>!refs.some(p=>p.id===ref.id&&p.slug===ref.slug&&p.modified===ref.modified)))
        throw Error('STALE_BLOG')
    }
    if(fixture)work.jobs=refs
    needed=!!(work.jobs.length||work.missing.length)
    console.log('Official blog · listed '+refs.length+' · checking '+work.jobs.length+' · removed '+work.missing.length)
    if(!dry&&needed){
      if(!fixture&&work.jobs.length)ctx=await openPublicBrowser()
      const timestamps=fixture?JSON.parse(await readFile(join(fixture,'publication.json'),'utf8').catch(()=>'{}')):{}
      const read=fixture?async ref=>{
        const html=await readFile(join(fixture,ref.id+'.html'),'utf8').catch(()=>readFile(join(fixture,ref.id),'utf8'))
        const dates=new Map()
        publicDates(timestamps[ref.id],dates)
        return {html,dates}
      }:ctx?.load
      const after=await reconcile(before,work,read,fixture?5000:24)
      if(fixture&&issues.length)throw Error('Check the source fixtures')
      const next=encode(after)
      if(next!==local){
        await writeFile(source+'.next',next,{flag:'w'})
        await rename(source+'.next',source)
        changed=true
      }
      console.log('Public albums '+after.length+' · photos '+after.reduce((n,x)=>n+x.photos.length,0))
    }
  }catch(error){
    if(!before.length||fixture)throw error
    status=error?.message==='STALE_BLOG'?'stale':'failed'
    warn('Official blog could not be refreshed, keeping all verified albums')
  }finally{if(ctx)await ctx.close().catch(()=>{})}
  if(status==='ok'&&issues.length)status='partial'
  console.log('Blog check',status)
  await output('status',status)
  if(!fixture)await output('checked_at',new Date().toISOString())
  await output('needed',needed)
  await output('changed',changed)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main()

