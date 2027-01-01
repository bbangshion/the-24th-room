// Local, offline migration for a 19.1 checkout. The online pipeline applies the same transforms.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {officialPhotos} from './lib/xPortraits189.mjs'
import {roomPhotos} from './lib/cosmoRoom190.mjs'
import {newYear192} from './lib/social192.mjs'
import {checkCoverage,assertCoverage} from './lib/coverage.mjs'
import {offline186} from './lib/home186.mjs'
import {atomically} from './lib/network.mjs'
import {buildSocial192} from '../src/data/socialIndex192.ts'

const read=async file=>JSON.parse(await readFile(file+'.json','utf8'))
const set=async (file,d)=>{
 const value=JSON.stringify(d)+'\n'
 if(await readFile(file+'.json','utf8')!==value)await atomically(file+'.json',value)
}
const [core,archive,videos,latest,fallback]=await Promise.all(['src/data/core','public/data/archive','public/data/videos','public/data/latest','src/data/fallback'].map(read))
const day=latest.asOf
const before=new Set(archive.photos.map(p=>p.id))
const official=officialPhotos(archive.photos,core.members,day)
archive.photos=newYear192(roomPhotos(official,core.members,day),day)
const stored=new Set(archive.photos.map(p=>p.id))
if(stored.size!==archive.photos.length||[...before].some(id=>!stored.has(id)))throw Error('Check photo identities before updating')
latest.totals.photos=archive.photos.length
latest.coverage=await checkCoverage(core,archive,videos,resolve('public'))
assertCoverage(latest.coverage)
fallback.latest=offline186(fallback.latest,latest)
const index=buildSocial192(archive.photos,day)
await set('public/data/archive',archive)
await set('public/data/latest',latest)
await set('src/data/fallback',fallback)
console.log('19.2',day,'· added',stored.size-before.size,'· photos',stored.size,'· X & Room posts',index.posts.length)
