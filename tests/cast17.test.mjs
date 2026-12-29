import test from 'node:test'
import assert from 'node:assert/strict'
import core from '../src/data/core.json' with {type:'json'}
import {channel} from '../content/curation.mjs'
import {parseRss} from '../scripts/lib/records.mjs'
import {fromDescription,refreshDescriptions,detachDescription,updateFallback} from '../scripts/lib/descriptionCredits.mjs'

const {members}=core
const day='2026-12-29',id='0GQOn3_WUTE'
const video={id,title:'슈가즈랑 첫눈 같이 맞을 WAV',members:[],date:'2026-12-28',channel:'tripleS official'}
const tags='#tripleS #트리플에스 #YeonJi #연지 #ChaeWon #채원'
const other='UC'+'o'.repeat(22)
const read=(description,v=video,channelId=channel)=>fromDescription(v,{id,channelId,description},members,day)
test('description tags resolve exact Korean, English and Japanese names without duplicates',()=>{
 assert.deepEqual(read('Cosmo : the Gate\nhttps://example.com/\n'+tags),['description','S12','S21'])
 assert.deepEqual(read(tags),['description','S12','S21'])
 assert.deepEqual(read('＃트리플에스_곽연지#김채원 #S21_ChaeWon'),['description','S12','S21'])
 assert.deepEqual(read('#'+members[8].ja+' #Kaede #카에데'),['description','S09'])
 assert.deepEqual(read('#다현 #SeoAh #서아'),['description','S10','S23'])
 assert.deepEqual(read('출연진: S12, 김채원'),['description','S12','S21'])
 assert.deepEqual(read('작사: #연지\nhttps://example.org/#채원 #설린이 #채원생일 #ChaewonDay'),['none'])
 assert.equal(read('#S21연지')[0],'review')
 assert.equal(read('#S21')[0],'review')
 assert.equal(read('#채원',{...video,date:'2022-12-05'})[0],'review')
 assert.equal(read(members.map(v=>'#'+v.en).join(' '))[0],'roster')
 assert.equal(read('#Yeonji',video,other)[0],'review')
 assert.equal(read(tags,{...video,title:'르세라핌 with tripleS'})[0],'review')
 const fan={...video,channel:'Fan',title:'tripleS 직캠'}
 assert.equal(read('#연지',fan,other)[0],'review')
 assert.deepEqual(read('#연지 #YeonJi',fan,other),['description','S12'])
 assert.equal(read(tags,{...fan,title:'tripleS reaction'},other)[0],'review')
 assert.equal(fromDescription(video,{id:'invalid',channelId:channel,description:tags},members,day),undefined)
})
test('official feed tags apply to the matching upload only and survive an offline sync',async()=>{
 const rss=new Map()
 const xml='<feed><yt:channelId>'+channel+'</yt:channelId><entry><yt:videoId>'+id+'</yt:videoId><yt:channelId>'+channel+'</yt:channelId><title>슈가즈랑 첫눈</title><published>2026-12-28T10:00:00Z</published><media:group><media:description>'+tags+'</media:description></media:group></entry></feed>'
 const [v]=parseRss(xml,channel,()=>null,()=>({}),members,rss)
 const report=await refreshDescriptions([v],members,day,{rss,seed:{}})
 assert.equal(report.rss,1)
 assert.deepEqual(v.members,['S12','S21'])
 assert.ok(!JSON.stringify(v).includes(tags))
 const next=detachDescription(v)
 assert.equal(next.members.length,0)
 const result=await refreshDescriptions([next],members,day,{old:[v],seed:{},key:'fixture',fetcher:async()=>({ok:false})})
 assert.equal(result.failed,1)
 assert.deepEqual(next,v)
 const fallback={latest:{videos:[video]},videos:{items:[video]}}
 updateFallback(fallback,[next])
 assert.deepEqual(fallback.latest.videos[0].members,['S12','S21'])
 assert.equal(fallback.videos.items[0].memberBasis,'description')
 assert.deepEqual(video.members,[])
})
test('public API batches include the complete initial queue and cannot replace stronger evidence',async()=>{
 const rows=Array.from({length:982},(_,i)=>({...video,id:String(i).padStart(11,'0')}))
 const known={...video,members:['S12'],memberBasis:'episode'}
 const sizes=[]
 const fetcher=async(url,options)=>{
  const ids=url.searchParams.get('id').split(',')
  sizes.push(ids.length)
  assert.ok(!url.href.includes('fixture'))
  assert.equal(options.headers['X-Goog-Api-Key'],'fixture')
  const items=ids.map(id=>({id,status:{privacyStatus:id==='00000000000'?'private':'public'},snippet:{channelId:channel,description:tags}}))
  return {ok:true,json:async()=>({items})}
 }
 const result=await refreshDescriptions([...rows,known],members,day,{seed:{},key:'fixture',fetcher})
 assert.equal(result.pending,1)
 assert.equal(result.credited,981)
 assert.equal(result.api,981)
 assert.equal(sizes.length,20)
 assert.ok(sizes.every(n=>n<=50))
 assert.deepEqual(known.members,['S12'])
 assert.equal(rows[0].memberBasis,undefined)
})
