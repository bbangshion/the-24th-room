import {readFile,writeFile,appendFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {deepStrictEqual} from 'node:assert'
import {fromFeed} from '../src/data/feedValidation.ts'
import {refreshDescriptions,updateFallback} from './lib/descriptionCredits.mjs'
import {growMedia} from './lib/mediaGrowth.mjs'
import {checkCoverage,assertCoverage} from './lib/coverage.mjs'
import {kstDate} from './lib/records.mjs'

const load=async file=>JSON.parse(await readFile(file,'utf8'))
const [archive,videos,latest,core]=await Promise.all(['public/data/archive.json','public/data/videos.json',
  'public/data/latest.json','src/data/core.json'].map(load))
for(const [k,d] of Object.entries({archive,videos,latest}))fromFeed(k,d)
const day=kstDate(new Date().toISOString())
const before=new Map(videos.items.map(v=>[v.id,[...v.members]]))
const count=()=>({
  photos:archive.photos.length,videos:videos.items.length,
  missing:videos.items.filter(v=>!v.members.length).length,
  mentions:videos.items.filter(v=>!v.members.length&&v.tagged?.length).length,
  titles:videos.items.filter(v=>v.memberBasis==='title').length,
  sourced:videos.items.filter(v=>['official','episode','explorer','description'].includes(v.memberBasis)).length,
  unlabelledPhotos:archive.photos.filter(p=>!p.members.length).length
})
const initial=count()
const delta=growMedia(archive,videos,core,day)
const descriptions=await refreshDescriptions(videos.items,core.members,day)
const first=JSON.stringify([videos,archive])
growMedia(archive,videos,core,day)
await refreshDescriptions(videos.items,core.members,day)
deepStrictEqual(first===JSON.stringify([videos,archive]),true,'Catalog must be stable on replay')
const result=count()
const byId=new Map(videos.items.map(v=>[v.id,v]))
const totals={...latest.totals,photos:result.photos,videos:result.videos}
const coverage=await checkCoverage(core,archive,videos,resolve('public'))
assertCoverage(coverage)
const report={day,initial,result,delta,descriptions,changed:videos.items.filter(v=>before.has(v.id)&&
  JSON.stringify([...before.get(v.id)].sort())!==JSON.stringify([...v.members].sort())).length}
console.log(JSON.stringify(report,null,2))
if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,
  '\n### 미디어 검증 결과\n\n사진 +'+delta.photos+'장 · 영상 +'+delta.videos+'편 · 기존 출연 표기 '+report.changed+
  '편 수정 · 태그 충돌 보류 '+delta.conflicts+'편\n\n검증본 기준입니다. 배포 수치는 원본 갱신에 따라 달라질 수 있습니다.\n')
if(process.argv.includes('--apply')){
  const fallback=await load('src/data/fallback.json')
  updateFallback(fallback,videos.items)
  await writeFile('src/data/fallback.json',JSON.stringify(fallback)+'\n')
  const updated={...latest,totals,coverage,videos:latest.videos.map(v=>byId.get(v.id)??v)}
  for(const [k,d] of Object.entries({archive,videos,latest:updated}))fromFeed(k,d)
  for(const [file,data] of Object.entries({archive,videos,latest:updated}))
    await writeFile('public/data/'+file+'.json',JSON.stringify(data)+'\n')
}
