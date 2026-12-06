import { artDirection, controlPosition, controlValue } from '../src/art-direction.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile, stat } from 'node:fs/promises'
import { cleanJourney, createJourney, readRoute, localDay, roomHash } from '../src/journey.js'
import { chapters, languages, rooms } from '../src/registry.js'
import { getCopy, preferredLanguage } from '../src/i18n.js'

const from = path => new URL('../' + path, import.meta.url)

test('S01 through S24 have complete trilingual names and exhibition text', () => {
  assert.equal(rooms.length,24)
  assert.equal(chapters.length,4)
  assert.equal(new Set(rooms.map(room=>room.title)).size,24)
  assert.equal(new Set(rooms.map(room=>room.artwork)).size,24)
  for (const [i,room] of rooms.entries()) {
    assert.equal(room.id,'s'+String(i+1).padStart(2,'0'))
    for (const lang of languages) for (const field of ['name','translation','note','action']) assert.ok(room[field][lang]?.length)
  }
  for (const lang of languages) assert.deepEqual(Object.keys(getCopy(lang)).sort(),Object.keys(getCopy('en')).sort())
  assert.equal(preferredLanguage(null,null,'ja-JP'),'ja')
  assert.equal(preferredLanguage('en','ko','ja'),'en')
})

test('direct URLs, explicit entrance, restoration and unknown-room recovery', () => {
  assert.equal(readRoute('',null),'entrance')
  assert.equal(readRoute('','s19'),'s19')
  assert.equal(readRoute(roomHash('entrance'),'s19'),'entrance')
  assert.equal(readRoute('#/room/S21/','s19'),'s21')
  assert.equal(readRoute('#/s99','s19'),'missing')
  assert.equal(readRoute('#/__proto__','s19'),'missing')
  assert.equal(readRoute('#/ending','s19'),'ending')
})

test('journey persists visits, ending and language, including updates from another tab', () => {
  let item
  const storage = {getItem:()=>item, setItem:(_,value)=>{item=value}}
  const one = createJourney(storage)
  const two = createJourney(storage)
  one.visit('s01')
  two.visit('s02')
  one.setLanguage('ja')
  assert.equal(one.count,2)
  one.visit('s01')
  assert.equal(one.count,2)
  assert.equal(one.data.visited.s01,localDay())
  assert.equal(one.data.last,'s01')
  for (const room of rooms) one.visit(room.id)
  assert.ok(one.complete)
  one.showEnding()
  const reload = createJourney(storage)
  assert.equal(reload.data.endingSeen,true)
  assert.equal(reload.data.language,'ja')
})

test('corrupt or unavailable storage leaves an in-memory timeline', () => {
  const damaged = createJourney({getItem:()=>'{oops',setItem:()=>{throw new Error('quota')}})
  damaged.visit('s02')
  damaged.setLanguage('ja')
  assert.equal(damaged.persistent,false)
  assert.equal(damaged.data.last,'s02')
  assert.equal(damaged.count,1)
  const secure = cleanJourney({visited:{s24:'2026-11-28',s25:'2026-11-28',s01:true},last:'constructor',endingSeen:true})
  assert.deepEqual(secure.visited,{s24:'2026-11-28'})
  assert.equal(secure.last,null)
  assert.equal(secure.endingSeen,false)
})

function graphicsTrace() {
  const trace = []
  const gradient = {addColorStop:(...args)=>trace.push(['stop',...args])}
  const handlers = {
    get: (_,key)=>(...args)=>{
      trace.push([key,...args])
      if (key==='createLinearGradient'||key==='createRadialGradient') return gradient
    },
    set:(_,key,value)=>{trace.push([key,value]);return true},
  }
  return {trace,c:new Proxy({},handlers)}
}

test('each installation is executable and responds to its own control', async () => {
  const fingerprints = new Set()
  for (const room of rooms) {
    const {paint,placement} = await import('../src/rooms/'+room.id+'.js')
    const low=graphicsTrace(), high=graphicsTrace()
    const neutral={x:.5,y:.5,scroll:.25,mobile:false}
    paint(low.c,{...neutral,value:.12})
    paint(high.c,{...neutral,value:.91})
    assert.ok(low.trace.length>20,room.id)
    assert.notDeepEqual(low.trace,high.trace,room.id)
    fingerprints.add(JSON.stringify(low.trace))
    assert.ok(placement.pace > 0,room.id)
    assert.equal(artDirection[room.id].wide.length,4)
    assert.equal(artDirection[room.id].narrow.length,4)
  }
  assert.equal(fingerprints.size,24)
})

test('every enabled photograph has a complete attribution and local variants', async () => {
  const photos=JSON.parse(await readFile(from('src/portraits.json'),'utf8'))
  for (const [id,photo] of Object.entries(photos)) {
    assert.ok(rooms.some(room=>room.id===id))
    assert.equal(new URL(photo.source).protocol,'https:')
    assert.equal(new URL(photo.licenseUrl).protocol,'https:')
    assert.ok(photo.author)
    assert.ok(photo.event)
    assert.ok(photo.width>0 && photo.height>0)
    assert.ok(photo.variants.length>0)
    for (const variant of photo.variants) for (const type of ['avif','webp']) {
      assert.ok((await stat(from('public/'+variant[type]))).size>100)
    }
  }
})

test('built app shell, worker and room aliases use static, versioned paths', async () => {
  const index=await readFile(from('dist/index.html'),'utf8')
  const release=index.match(/\.\/(r[0-9a-f]{12})\/src\/app\.js/)
  assert.ok(release)
  await stat(from(`dist/${release[1]}/src/app.js`))
  const worker=await readFile(from('dist/sw.js'),'utf8')
  assert.ok(worker.includes(release[1]))
  assert.ok(!worker.includes('{{'))
  const assets=JSON.parse(worker.match(/^const core = (.*)$/m)[1])
  for (const asset of assets) await stat(from('dist/'+asset))
  for (const room of rooms) {
    const alias=await readFile(from(`dist/room/${room.id}/index.html`),'utf8')
    assert.ok(alias.includes(`../../#/${room.id}`))
  }
})

test('each installed control maps the visible handle back to its artwork parameter', () => {
  const placements = new Set()
  const gestures = new Set()
  for (const room of rooms) {
    const direction = artDirection[room.id]
    gestures.add(direction.gesture)
    placements.add(direction.narrow.join(','))
    for (const mobile of [true,false]) {
      for (const value of [.18,.42,.69,.94]) {
        const point = controlPosition(direction,value,mobile)
        assert.ok(point.x > 0 && point.x < 1 && point.y > 0 && point.y < 1, room.id)
        const result = controlValue(direction,point.x,point.y,mobile)
        const expected = direction.gesture === 'steps' ? Math.round(value * 11) / 11 : value
        assert.ok(Math.abs(result - expected) < .0001,room.id)
      }
    }
  }
  assert.equal(placements.size,24)
  assert.ok(gestures.size >= 6)
})
