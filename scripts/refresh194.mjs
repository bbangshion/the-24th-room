// Offline migration. Run after the 19.2 and 19.3 migrations on a local snapshot.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {checkCoverage,assertCoverage} from './lib/coverage.mjs'
import {atomically} from './lib/network.mjs'
import {pressPhotos194,programmes194} from './lib/archive194.mjs'
const paths=['src/data/core','public/data/archive','public/data/videos','public/data/latest','src/data/fallback']
const [core,archive,videos,latest,fallback]=await Promise.all(paths.map(async p=>JSON.parse(await readFile(p+'.json','utf8'))))
const old=[archive.photos.length,videos.items.length]
archive.photos=pressPhotos194(archive.photos,core.members,latest.asOf)
videos.items=programmes194(videos.items,latest.asOf)
const ids=videos.items.flatMap(v=>[v.id,...v.alternateIds||[]])
if(ids.length!==new Set(ids).size||new Set(archive.photos.map(p=>p.id)).size!==archive.photos.length)throw Error('Duplicate media ID')
const totals={photos:archive.photos.length,videos:videos.items.length,signal:videos.items.filter(v=>v.kind==='signal').length}
Object.assign(latest.totals,totals)
Object.assign(fallback.latest.totals,totals)
latest.coverage=await checkCoverage(core,archive,videos,resolve('public'))
assertCoverage(latest.coverage)
fallback.latest.coverage=latest.coverage
if(fallback.videos?.items)fallback.videos.items=programmes194(fallback.videos.items,latest.asOf,[])
for(const [index,data] of [archive,videos,latest,fallback].entries()){
 const path=paths[index+1]+'.json'
 const raw=JSON.stringify(data)+'\n'
 if(await readFile(path,'utf8')!==raw)await atomically(path,raw)
}
console.log({added:[totals.photos-old[0],totals.videos-old[1]],...totals,guide:videos.items.filter(v=>v.signalGuide).length})
