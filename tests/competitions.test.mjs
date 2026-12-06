import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { buildCore } from '../scripts/lib/records.mjs'
import { checkCoverage, repairCoverage } from '../scripts/lib/coverage.mjs'
import { badgeVideos, liveGravities, mergeGravities, updateBadgeWar, verifyCompetitions } from '../scripts/lib/competitions.mjs'
import { parseGravityPage } from '../scripts/lib/gravity-source.mjs'

const root=new URL('../',import.meta.url)
const read=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'))
const [core,gravity,badge,archive,videos]=await Promise.all([
  buildCore(root), read('content/competitions/gravity.json'),read('content/competitions/badge-war.json'),read('public/data/archive.json'),read('public/data/videos.json'),
])

test('compilation preserves verified dates, scores, and linked destinations',()=>{
  verifyCompetitions(gravity,badge,core,videos)
  const first=gravity.items.find(row=>row.id==='cosmo-2')
  assert.equal(first.polls.length,4)
  assert.deepEqual(first.polls.map(poll=>poll.totalComo),[2371,1992,2351,4044])
  assert.deepEqual(first.targets.filter(row=>row.type==='dimension').map(row=>row.id),['aaa','kre'])
  const debut=gravity.items.find(row=>row.id==='cosmo-3')
  assert.equal(debut.polls.reduce((sum,poll)=>sum+poll.totalComo,0),57340)
  const recent=gravity.items.find(row=>row.id==='cosmo-257')
  assert.equal(recent.polls[0].totalComo,52184)
  assert.equal(recent.polls[0].choices.find(candidate=>candidate.selected).como,19695)
  const noResult=gravity.items.find(row=>row.id==='cosmo-234')
  assert.equal(noResult.polls[0].totalComo,null)
  assert.ok(noResult.polls[0].choices.every(candidate=>candidate.como===null))
  assert.deepEqual(badge.seasons.filter(s=>s.number).map(s=>s.players.reduce((sum,row)=>sum+row.badges,0)),[105,114,151,79])
  assert.deepEqual(badge.seasons.find(s=>s.number===3).winners,['S24'])
  assert.deepEqual(badge.seasons.find(s=>s.number===3).players.filter(player=>player.badges===10).map(player=>player.id),['S08','S24'])
  assert.equal(badge.seasons[0].episodes[0].date,'2023-12-07')
  assert.equal(badgeVideos(badge).length,26)
})

test('Apollo crawl consumes public literals and never executes script',async()=>{
  const detail=`<script>
    const data = {gravity:$R[1]={id:300,artist:"tripleS",title:"December Gravity",description:"A round.",type:"event-gravity",
      pollType:"single-poll",entireStartDate:"2026-12-06T10:00:00.000Z",polls:$R[2]=[{id:400,title:"Test Poll",startDate:"2026-12-06T10:00:00.000Z",
      endDate:"2026-12-06T11:00:00.000Z",result:{totalComoUsed:7,voteResults:[{rank:1,votedChoice:{choiceName:"S1",comoUsed:4}},
        {rank:2,votedChoice:{choiceName:"S02",comoUsed:3}}]}}],result:{resultTitle:"S1"},leaderboard:{userRanking:[{user:{address:"excluded"}}]}}};
    globalThis.executionTest = true;
  </script>`
  const parsed=parseGravityPage(detail,300,core.members)
  assert.deepEqual(parsed.members,['S01','S02'])
  assert.equal(parsed.polls[0].totalComo,7)
  assert.equal(parsed.polls[0].choices[0].selected,true)
  assert.equal(parsed.topic,'A round')
  assert.equal(globalThis.executionTest,undefined)
  assert.doesNotMatch(JSON.stringify(parsed),/excluded/)
  const existing=mergeGravities(gravity,gravity,[])
  const calls=[]
  const newRows=await liveGravities(existing,core.members,'2026-12-06',async href=>{
    calls.push(href)
    return href.endsWith('/gravity')?'<a href="/gravity/tripleS/300">test</a><a href="/gravity/artms/301">ARTMS</a>':detail
  })
  assert.equal(calls.length,2)
  assert.equal(mergeGravities(gravity,existing,newRows,core).items[0].id,'cosmo-300')
})

test('a failed or incomplete response cannot erase the prior finalized poll',()=>{
  const latest=gravity.items[0]
  const notInBaseline={ ...latest,id:'cosmo-299',start:'2026-12-06T11:00:00.000Z' }
  const previous={schema:1,items:[notInBaseline,...gravity.items]}
  const incomplete={...notInBaseline,polls:notInBaseline.polls.map(poll=>({...poll,totalComo:null}))}
  const merged=mergeGravities(gravity,previous,[incomplete],core)
  assert.equal(merged.items.find(row=>row.id==='cosmo-299').polls[0].totalComo,latest.polls[0].totalComo)
})

test('only complete episode titles in 1theK feed extend the season archive',()=>{
  const clips=[
    {id:'NewEpisode1',date:'2027-06-06',title:'tripleS 배지전쟁5 EP.1'},
    {id:'TrailerID01',date:'2027-06-06',title:'tripleS 배지전쟁5 EP.2 Trailer'},
    {id:'ExtraMovie1',date:'2027-06-06',title:'Another Group Badge War 5 EP.2'},
    {id:'Duplicate21',date:'2027-06-06',title:'Badge War 5 EP.1 tripleS'},
  ]
  const updated=updateBadgeWar(badge,badge,clips,'2027-06-07')
  const season=updated.seasons.find(s=>s.number===5)
  assert.deepEqual(season.episodes.map(row=>row.id),['NewEpisode1'])
  assert.deepEqual(season.players,[])
})

test('known official reveal is used to repair a missing S24 video connection',async()=>{
  const publicDir=new URL('public/',root).pathname
  const removed={schema:1,items:videos.items.map(row=>({...row,members:row.members.filter(id=>id!=='S24')}))}
  assert.deepEqual((await checkCoverage(core,archive,removed,publicDir)).issues,[{id:'S24',field:'video'}])
  const {report,repaired}=await repairCoverage(core,{...archive},removed,publicDir)
  assert.deepEqual(report.issues,[])
  assert.deepEqual(repaired,[{id:'S24',field:'video'}])
})
