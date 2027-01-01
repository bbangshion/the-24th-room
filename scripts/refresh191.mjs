// Rebuild the same curated fields from a local 19.0 snapshot with no remote calls.
import {readFile} from 'node:fs/promises'
import {schedule121} from './lib/schedule121.mjs'
import {stages191} from './lib/stages191.mjs'
import {syncFinals191} from './lib/finals191.mjs'
import {highlights186,offline186} from './lib/home186.mjs'
import {atomically} from './lib/network.mjs'

const read=async f=>JSON.parse(await readFile(f+'.json','utf8'))
const save=async (f,data)=>{
 const text=JSON.stringify(data)+'\n'
 if(await readFile(f+'.json','utf8')!==text)await atomically(f+'.json',text)
}
const data='public/data/'
const latest=await read(data+'latest'),videos=await read(data+'videos')
const backup=await read('src/data/fallback')
latest.events=schedule121(latest.events)
stages191(latest.events,videos.items)
latest.videos=highlights186({photos:[]},videos,latest.asOf,latest.syncedAt).videos
backup.latest=offline186(backup.latest,latest)
await save(data+'videos',videos)
await save(data+'latest',latest)
await save('src/data/fallback',backup)
await syncFinals191()
console.log('19.1 local metadata refreshed ·',latest.events.length,'dated records ·',videos.items.length,'videos')
