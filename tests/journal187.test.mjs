import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {byName,findArticles,mention} from '../src/features/blog/search187.ts'
import {journal} from '../scripts/lib/journal187.mjs'
import {auditBatch,chooseBatch,probeImage} from '../scripts/blogHealth187.mjs'
import {postLink,readBlogIndex,validateCollection} from '../src/data/officialBlog.ts'
import {reconcile} from '../scripts/sync-blog.mjs'
const {members}=JSON.parse(readFileSync('src/data/core.json'))
const img='https://cdn.publishingkit.net/upload/album/first.jpg'
const photos=[img,img+'2',img+'3']
const row={id:'567',slug:'demo-567',modified:'2026-12-12',cover:img,title:'[tripleS] tripleS 2026',photos}
const title=p=>p.title
test('18.7 member aliases and S numbers do not match years, other members or substrings',()=>{
  for(const m of members){
    for(const alias of [m.id,m.ko,m.en,m.fullName,m.fullNameEn,m.ja])assert.equal(byName(members,alias)?.id,m.id,alias)
  }
  for(const q of ['시온','박시온','shion','シオン','S20','Sion','#s20','Ｓ２０']){
    const person=byName(members,q)
    assert.equal(person?.id,'S20')
    assert.equal(findArticles([row],q,person,{'567':'tripleS 2026 summer S201 S2026'},title,false).length,0)
    assert.equal(findArticles([row],q,person,{'567':'시온이가 웃었다'},title,false).length,1)
    assert.equal(findArticles([row],q,person,{'567':'ShiOn'},title,true).length,0)
  }
  assert.equal(mention(byName(members,'린')).test('정혜린 설린 정해린'),false)
  assert.equal(mention(byName(members,'서연')).test('지서연'),false)
  assert.equal(findArticles([row],'귤을',undefined,{'567':'같이 귤을 먹었어요'},title,false).length,1)
})
test('18.7 only the exact source and exact frame carry member IDs or linked album IDs',()=>{
  const match={id:'gallery7-one',sameAs:'portrait-one',source:postLink(row),original:img,origin:'official-blog',members:['S20']}
  const read=journal([match,{...match,source:'wrong',original:img+'2'}],[])
  const pack=read(row,photos)
  assert.deepEqual(pack.tags,{S20:[1]})
  assert.equal(pack.frames[0].sameAs,'portrait-one')
  assert.match(pack.frames[1].id,/^blog187-/)
  assert.equal(pack.frames[1].id,read(row,[img+'2']).frames[0].id)
  const card={...row,count:3,revision:'ab'.repeat(8),tags:pack.tags}
  assert.throws(()=>readBlogIndex({schema:1,posts:[card],lookup:'https://example.com/'}))
  assert.throws(()=>readBlogIndex({schema:1,posts:[{...card,tags:{S20:[4]}}]}))
  assert.deepEqual(findArticles([card],'S20',members[19],{},title,true)[0].positions,[1])
})
test('18.7 sample rotates, limits reads, repeats failures and keeps network failures distinct',async()=>{
  const posts=validateCollection(JSON.parse(readFileSync('content/official-blog.json')))
  const a=chooseBatch(posts,1),b=chooseBatch(posts,2)
  assert.ok(a.length<=50&&a.length>0)
  if(posts.flatMap(p=>p.photos).length>150)assert.notDeepEqual(a,b)
  let requests=0
  const request=async(url,options)=>{
    requests++
    assert.equal(options.headers.Range,'bytes=0-31')
    assert.equal(options.redirect,'error')
    if(url===img)return new Response(Buffer.from('ffd8ffe000112233','hex'),{status:206})
    if(url===img+'2')return new Response('gone',{status:410})
    return new Response('<html>no image</html>',{headers:{'content-type':'text/html'}})
  }
  const results=await auditBatch(chooseBatch([row],0),request)
  assert.equal(requests,5)
  assert.deepEqual(results.map(x=>x.status).sort(),['invalid','missing','ok'])
  assert.equal(await probeImage('https://example.org',request),'invalid')
  assert.equal(await probeImage(img,async()=>{throw Error()}),'unknown')
})
test('18.7 a partial album response is checked twice and a confirmed removal stays removed',async()=>{
  const work={missing:[],jobs:[{id:row.id,slug:row.slug,modified:row.modified}]}
  const html=n=>'<link rel="canonical" href="'+postLink(row)+'"><h1>Demo</h1><div class="S_Content-1">'+
    photos.slice(0,n).map(p=>'<img src="'+p+'">').join('')+'</div>'
  let count=0
  assert.equal((await reconcile([row],work,async()=>html(++count===1?1:3)))[0].photos.length,3)
  assert.equal(count,2)
  assert.equal((await reconcile([row],work,async()=>html(2)))[0].photos.length,2)
})
test('18.7 member ranges in titles never generate tags for photos or match dates',()=>{
  const member=byName(members,'시온')
  const find=(name,only=false)=>findArticles([{...row,title:name}],member.id,member,{},title,only)
  assert.equal(find('From S19 ~ S24').length,1)
  assert.equal(find('From S19 ~ S24',true).length,0)
  assert.equal(find('From S19 – S21').length,1)
  assert.equal(find('From S7 ~ S12').length,0)
  assert.equal(find('S19 ~ S2026').length,0)
})
test('18.7 related episodes and SIGNALs stay with the credited member',()=>{
  const read=journal([],[
    {id:'EQIlSl7oXB0',official:true,kind:'official',members:['S23'],title:'EP.6 | 운명의 미소녀 서아'},
    {id:'yUdr0VLn3bg',official:true,kind:'signal',members:['S13'],title:'운명의 미소녀 Behind',date:row.modified},
    {id:'NZtFCsXpA60',official:true,kind:'official',members:['S13'],title:'EP.5 | 운명의 미소녀 니엔'},
    {id:'_2tuPy-A6f4',official:false,kind:'signal',members:['S23'],title:'운명의 미소녀 Behind'}
  ])
  const results=name=>read({...row,published:row.modified,title:'[tripleS] '+name+' <운명의 미소녀> 포토 비하인드'},photos).related
  assert.deepEqual(results('서아'),[{kind:'episode',id:'EQIlSl7oXB0'}])
  assert.deepEqual(results('니엔'),[{kind:'episode',id:'NZtFCsXpA60'},{kind:'signal',id:'yUdr0VLn3bg'}])
  assert.deepEqual(results('하연'),[])
})
