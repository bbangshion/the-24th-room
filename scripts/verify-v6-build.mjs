import assert from 'node:assert/strict'
import { readFile,readdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'

const dist=new URL('../dist/',import.meta.url)
const html=await readFile(new URL('index.html',dist),'utf8')
const startup=[...new Set([...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+\.(?:css|js))"/g)].map(entry=>entry[1]))]
const deferred=/assets\/(?:search\.worker|chemistry\.worker|feed\.worker|share\.worker|Daily|Market|trade\.worker|dimension\.worker|motion\.worker|unitCover\.worker|archiveLive\.worker|soundscape|TradeCard|DimensionStudio|OpticalObjektViewer|InstagramPosts|EraReplay|LivePulseBar|ObjektLiveTracker|NativeReelsViewer)-/i
assert.ok(startup.length>0,'Missing initial assets')
assert.ok(startup.every(path=>!deferred.test(path)),'Engine present in initial HTML requests')
const assets=await readdir(new URL('assets/',dist))
assert.equal(assets.filter(file=>file.includes('.worker-')&&file.endsWith('.js')).length,9,'Expected nine dedicated worker files')
for(const worker of ['search','chemistry','feed','share','trade','dimension','motion','unitCover','archiveLive']){
  assert.ok(assets.some(file=>file.startsWith(worker+'.worker-')),worker+' worker build missing')
}
const serviceWorker=await readFile(new URL('sw.js',dist),'utf8')
assert.ok(!deferred.test(serviceWorker.split('\n').find(line=>line.startsWith('const shell'))??''),'An engine was added to the app shell cache')
const bytes=(await Promise.all(startup.map(async path=>(gzipSync(await readFile(new URL(path,dist))).length)))).reduce((a,b)=>a+b,0)
assert.ok(bytes<=185*1024,`Initial JS/CSS exceeds 185 KiB gzip · ${bytes} bytes`)
console.log(`Initial JS/CSS ${(bytes/1024).toFixed(2)} KiB gzip · feature modules and workers deferred`)
