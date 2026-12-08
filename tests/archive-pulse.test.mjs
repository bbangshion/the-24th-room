import assert from 'node:assert/strict'
import test from 'node:test'
import worker,{collectPulse,readPulse} from '../workers/archive-pulse/index.ts'
import { validObjektActivity,validPulse } from '../src/data/archivePulse.ts'
import { mergeCharts,parseAppleChart } from '../src/data/pulseSources.ts'

const now=new Date('2026-12-08T09:15:00.000Z')
const videoId='bUkg8Tz1_ZU'

function apple(region,updated=now.toUTCString(),positions=[7]) {
  return {feed:{country:region,updated,results:Array.from({length:100},(_,index)=>({
    id:String(1000+index),name:'Track '+index,artistName:positions.includes(index)?'tripleS':'Other Artist',
    url:'https://music.apple.com/'+region+'/song/track/'+String(1000+index),
  }))}}
}

function activity(chain='COSMO Verified Chain') {
  const zero={minted:0,sent:0,spun:null}
  const totals={minted:9,sent:2,spun:null}
  return {schema:1,source:'https://archive.example.org/ledger',chain,through:now.toISOString(),
    windows:[{period:'24h',totals,previous:zero,
      buckets:[...Array.from({length:23},()=>zero),totals],members:[{id:'S21',counts:totals}],
      seasons:[{name:'Divine02',counts:totals}]}],
    recent:[{id:'event-1',at:'2026-12-08T09:12:00.000Z',metric:'minted',units:1,editionId:'card-1',label:'Divine02 ChaeWon 01'}]}
}

function bucket() {
  const values=new Map()
  let sequence=0
  return {
    async get(key) {
      const item=values.get(key)
      return item?{size:Buffer.byteLength(item.body),httpEtag:item.etag,json:async()=>JSON.parse(item.body)}:null
    },
    async put(key,body,options) {
      const current=values.get(key)
      const match=current?options.onlyIf.get('if-match')===current.etag:options.onlyIf.get('if-none-match')==='*'
      if (!match) return null
      const etag='"'+(++sequence)+'"'
      values.set(key,{etag,body})
      return {httpEtag:etag}
    },
  }
}

test('Apple top charts preserve provider order and distinguish confirmed no entry from an incomplete response',()=>{
  const korea=parseAppleChart(apple('kr'), 'kr', now)
  assert.deepEqual(korea.tracks.map(track=>track.rank),[8])
  assert.deepEqual(parseAppleChart(apple('jp',undefined,[]),'jp',now).tracks,[])
  const incomplete=apple('kr')
  incomplete.feed.results.pop()
  assert.throws(()=>parseAppleChart(incomplete,'kr',now),/Incomplete/)
  const older=parseAppleChart(apple('kr','Mon, 7 Dec 2026 14:00:00 GMT',[15]),'kr',now)
  assert.deepEqual(mergeCharts({schema:1,charts:[korea]},[older]).charts[0].tracks,korea.tracks)
})

test('Objekt assigns neither zero coverage nor fabricated spin values',()=>{
  const row=activity()
  assert.equal(validObjektActivity(row),true)
  row.windows[0].buckets[0]={minted:1,sent:0,spun:0}
  assert.equal(validObjektActivity(row),false)
})

test('the archive shares verified source values across requests and retains them on failed polls',async()=>{
  const env={PULSE_STORE:bucket(),VIDEO_IDS:videoId,YOUTUBE_KEY:'test-only',
    OBJEKT_ACTIVITY_URL:'https://archive.example.org/activity',OBJEKT_ACTIVITY_TOKEN:'private-auth',
    OBJEKT_CHAIN:'COSMO Verified Chain'}
  const origins=[]
  const fetcher=async(url,init)=>{
    const endpoint=new URL(url)
    origins.push(endpoint.hostname)
    if (endpoint.hostname==='www.googleapis.com') {
      assert.equal(endpoint.searchParams.get('id'),videoId)
      return Response.json({items:[{id:videoId,snippet:{title:'Official MV',channelId:'UCJnL-TBcsYrF2SLs7tmiC8Q'},
        status:{privacyStatus:'public'},statistics:{viewCount:'43101'}}]})
    }
    if (endpoint.hostname==='archive.example.org'){
      assert.equal(new Headers(init.headers).get('authorization'),'Bearer private-auth')
      return Response.json({...activity(),private:'unpublished',walletAddress:'do-not-display'})
    }
    return Response.json(apple(endpoint.pathname.split('/')[3]))
  }
  await collectPulse(env,now,fetcher)
  const fresh=await readPulse(env,+now)
  assert.ok(validPulse(fresh))
  assert.equal(fresh.videos.value[0].views,43101)
  assert.equal(fresh.charts.charts.length,3)
  assert.equal(fresh.objekt.windows[0].totals.minted,9)
  assert.ok(!JSON.stringify(fresh).includes('unpublished'))
  assert.equal(origins.length,5)
  const next=new Date(+now+60_000)
  await collectPulse(env,next,async()=>Response.json({}, {status:503}))
  assert.deepEqual(await readPulse(env,+next),fresh)
  assert.equal((await readPulse({...env,OBJEKT_CHAIN:'Another verified chain'},+next)).objekt,null)
})

test('Pulse read endpoint exposes a bounded verified response with public cache and expiry',async()=>{
  const env={PULSE_STORE:bucket()}
  const ctx={waitUntil(){}}
  const response=await worker.fetch(new Request('https://pulse.example.net/archive-pulse/v1'),env,ctx)
  assert.deepEqual(await response.json(),{schema:1,videos:null,charts:null,objekt:null})
  assert.equal(response.headers.get('cache-control'),'public, max-age=20')
  assert.equal((await worker.fetch(new Request('https://pulse.example.net/archive-pulse/v1',{method:'POST'}),env,ctx)).status,405)
});
