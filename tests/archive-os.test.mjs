import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { observe, observationKey, validManifest, validObservations } from '../src/data/archiveLive.ts'
import { verifyPublicChunks, catalogueInputs, calculateCatalogue, kstDay } from '../scripts/archive-os/catalogue.ts'
import { publishObservations, summarizeLedger } from '../scripts/archive-os/observations.ts'
import { parseGrants } from '../scripts/archive-os/mirror.ts'
import { r2Credentials, signedR2Request } from '../scripts/archive-os/r2.ts'
import { syncInstagramHistory } from '../scripts/lib/instagram-history.mjs'

const now = new Date('2026-12-07T08:30:00.000Z')
const source = 'https://records.example.net/'
const editions = new Map([['edition-one',{title:'Edition One',season:'Cream'}]])
const empty = {schema:1,videos:null,music:null,ledger:null}

test('Archive OS snapshot addresses and catalogue totals match the verified files',async()=>{
  await verifyPublicChunks()
  const inputs=await catalogueInputs()
  const overview=calculateCatalogue(inputs.objekts,kstDay(now))
  assert.ok(overview.total>=10_000)
  assert.equal(overview.recent.length,12)
  assert.equal(overview.seasons.reduce((sum,row)=>sum+row.editions,0),overview.total)
  assert.equal(validManifest({...JSON.parse(await readFile('public/data/archive-os/current.json','utf8')),mediaBase:'http://unsafe.example'}),false)
})

test('verified ledger counts mints and settlements independently and rejects duplicates and mismatches',()=>{
  const from='2026-12-06T08:20:00.000Z',to='2026-12-07T08:20:00.000Z'
  const mint={type:'mint',objektId:'edition-one',chainId:'eip155:1',contract:'0x'+'0'.repeat(40),
    transactionHash:'0x'+'a'.repeat(64),logIndex:0,batchIndex:0,finality:'finalized',quantity:2,occurredAt:from}
  const settle={...mint,type:'settlement',venue:'Source A',settlementType:'sale',logIndex:1,quantity:1}
  const input={schema:1,coverage:'complete',source,from,to,events:[mint,settle],
    supply:[{objektId:'edition-one',coverage:'complete',minted:20,burned:1}]}
  const stats=summarizeLedger(input,editions,now)
  assert.equal(stats.minted,2)
  assert.equal(stats.tradedUnits,1)
  assert.equal(stats.rarity[0].supply,19)
  assert.equal(stats.popular[0].units,1)
  assert.throws(()=>summarizeLedger({...input,events:[mint,mint]},editions,now),/Duplicate/)
  assert.throws(()=>summarizeLedger({...input,events:[{...settle,finality:'pending'}]},editions,now),/Invalid/)
  assert.throws(()=>summarizeLedger({...input,events:[{...mint,objektId:'unknown'}]},editions,now),/Invalid/)
  assert.throws(()=>summarizeLedger([],editions,now),/Incomplete/)
})

test('provider failures and empty pages retain observations and expired readings leave the public snapshot',async()=>{
  let record=null, writes=0
  const r2={
    json:async()=>record,
    put:async(key,bytes,mime,_cache,etag)=>{
      assert.equal(key,observationKey)
      assert.equal(mime,'application/json')
      assert.equal(etag,record?.etag??null)
      const value=JSON.parse(bytes)
      assert.ok(validObservations(value))
      record={etag:'"'+(++writes)+'"',value}
      return true
    },
  }
  const env={ARCHIVE_YOUTUBE_API_KEY:'test-only',ARCHIVE_YOUTUBE_VIDEO_IDS:'U899Xy5entE'}
  const video={id:'U899Xy5entE',snippet:{title:'Fixture',channelId:'UCJnL-TBcsYrF2SLs7tmiC8Q'},status:{privacyStatus:'public'},statistics:{viewCount:'0'}}
  await publishObservations(r2,env,editions,now,async()=>Response.json({items:[video]}))
  assert.equal(record.value.videos.value[0].views,0)
  assert.equal(writes,1)
  await publishObservations(r2,env,editions,new Date(+now+3600_000),async()=>Response.json({items:[]}))
  assert.equal(writes,1)
  assert.equal(observe(record.value.videos,+now+80*3600_000).status,'unavailable')
  await publishObservations(r2,env,editions,new Date(+now+80*3600_000),async()=>Response.json({}, {status:429}))
  assert.deepEqual(record.value,empty)
})

test('Instagram mirrors require byte-level rights and approved soundtrack status',()=>{
  const asset={postId:'TestReelA',slot:0,role:'video',mime:'video/mp4',sha256:'1'.repeat(64),bytes:1024,
    validUntil:'2026-12-15T08:30:00.000Z',rights:'licensed',reference:'Rights 23',source}
  assert.throws(()=>parseGrants({schema:1,grants:[asset]}),/soundtrack/)
  const approved={...asset,soundtrack:'cleared'}
  assert.equal(parseGrants({schema:1,grants:[approved]}).length,1)
  assert.throws(()=>parseGrants({schema:1,grants:[approved,approved]}),/Duplicate/)
  assert.throws(()=>parseGrants({schema:1,grants:[{...approved,source:'https://x.example/?access_token=blocked'}]}),/license grant/)
})

test('R2 conditional writes are signed without publishing credentials in the URL',()=>{
  const config=r2Credentials({ARCHIVE_R2_ACCOUNT_ID:'a'.repeat(32),ARCHIVE_R2_BUCKET:'archives',
    ARCHIVE_R2_ACCESS_KEY_ID:'b'.repeat(32),ARCHIVE_R2_SECRET_ACCESS_KEY:'test-secret',ARCHIVE_R2_PUBLIC_BASE:'https://cdn.example.net'})
  const request=signedR2Request(config,'PUT',observationKey,now,Buffer.from('{}'),{'if-match':'"existing"'})
  assert.equal(request.url.search,'')
  assert.equal(request.headers.get('if-match'),'"existing"')
  assert.match(request.headers.get('authorization'),/auto\/s3\/aws4_request.*SignedHeaders=host;if-match;x-amz-content-sha256;x-amz-date/)
  assert.doesNotMatch(request.headers.get('authorization'),/test-secret/)
})

test('Instagram history resumes at its verified cursor and keeps previously archived months',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'archive-resume-'))
  const cursorFile=join(folder,'private.json')
  const item=(id,day)=>({id,day,permalink:'https://www.instagram.com/reel/'+id+'/',source:'meta',kind:'video',
    timestamp:day+'T03:00:00.000Z',caption:'Caption',assets:[]})
  const snapshot=items=>({schema:1,account:'triplescosmos',syncedAt:now.toISOString(),items})
  try {
    const first=await syncInstagramHistory({folder,cursorFile,scope:'scope',now,scan:true,maxPages:1,
      readPage:({after})=>{
        assert.equal(after,undefined)
        return {snapshot:snapshot([item('ResumeA','2026-12-07')]),after:'NextPage'}
      }})
    assert.equal(first.complete,false)
    assert.equal(first.count,1)
    const second=await syncInstagramHistory({folder,cursorFile,scope:'scope',now,scan:true,
      readPage:({after})=>{
        assert.equal(after,'NextPage')
        return {snapshot:snapshot([item('ResumeB','2024-06-07')])}
      }})
    assert.equal(second.complete,true)
    assert.equal(second.count,2)
    await assert.rejects(readFile(cursorFile),error=>error.code==='ENOENT')
  } finally { await rm(folder,{recursive:true,force:true}) }
})
