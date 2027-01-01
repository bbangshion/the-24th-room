// Rebuild locally on an existing 19.2 snapshot. Online runs use sync-media.mjs.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {checkCoverage,assertCoverage} from './lib/coverage.mjs'
import {atomically} from './lib/network.mjs'
import {sortNewest} from './lib/records.mjs'
import {verifiedCameras193} from './lib/camera193.mjs'
const read=async path=>JSON.parse(await readFile(path+'.json','utf8'))
const [core,archive,videos,latest,fallback]=await Promise.all(['src/data/core','public/data/archive','public/data/videos','public/data/latest','src/data/fallback'].map(read))
const added=verifiedCameras193(videos.items,core.members,latest.asOf)
if(added.length)videos.items=[...videos.items,...added].sort(sortNewest)
const ids=videos.items.flatMap(v=>[v.id,...v.alternateIds??[]])
if(ids.length!==new Set(ids).size||verifiedCameras193(videos.items,core.members,latest.asOf).length)
 throw Error('Duplicate member video or alternate ID')
latest.totals.videos=videos.items.length
latest.coverage=await checkCoverage(core,archive,videos,resolve('public'))
assertCoverage(latest.coverage)
fallback.latest.coverage=latest.coverage
fallback.latest.totals.videos=latest.totals.videos
for(const [file,value] of [['public/data/videos',videos],['public/data/latest',latest],['src/data/fallback',fallback]]){
 const json=JSON.stringify(value)+'\n'
 if(await readFile(file+'.json','utf8')!==json)await atomically(file+'.json',json)
}
console.log('19.3 added',added.length,'· videos',videos.items.length,'· cameras',videos.items.filter(v=>v.kind==='fancam').length)
