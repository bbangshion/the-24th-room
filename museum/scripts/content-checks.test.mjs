import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { rooms } from '../src/registry.js'
import { checkContent, trackKey, validDate } from './content-data.mjs'
import { videoCandidates } from './review-video-candidates.mjs'

const dist=new URL('../dist/',import.meta.url)
const read=async url=>JSON.parse(await readFile(url,'utf8'))
const getRelease=async()=>(await readFile(new URL('index.html',dist),'utf8')).match(/\/(r[a-f0-9]{12})\/src\/app\.js/)[1]
const catalogue=(name)=>read(new URL('../src/content/'+name,import.meta.url))

test('verified content graph covers all 24 rooms and each unordered pair once',async()=>{
  const {report,roomViews,pairs}=await checkContent()
  assert.equal(report.members,24)
  assert.equal(report.pairs,276)
  assert.ok(report.pairsWithDocumentedSharedReleases>0 && report.pairsWithDocumentedSharedReleases<276)
  assert.equal(report.selections,72)
  assert.equal(report.quotes,24)
  assert.ok(roomViews.andless.s21.songs.some(song=>song.purpose==='participation' && song.title.startsWith('Polaroid')))
  assert.equal(roomViews.andless.s21.songs.find(song=>song.title.includes('Inner Dance')).names[2],'Inner Dance')
  assert.ok(roomViews.andless.s19.songs.some(song=>song.title==='Q&A' && song.unit==='zenith'))
  assert.ok(roomViews.andless.s14.songs.some(song=>song.title==='Sleek' && song.creative.roles.includes('composition')))
  assert.equal(roomViews.andless.s18.latest.title,'See You')
  assert.ok(Object.keys(pairs).every(key=>key.split('-')[0]<key.split('-')[1]))
  assert.ok(pairs['s20-s21'].some(item=>item.name==='tripleS ∞!' || item.name.startsWith('Polaroid')))
})

test('recording ID, schedule offset, connected credits and title variants are kept distinct',async()=>{
  const [phase2October,phase2November,aesthetic,assemble24,access,world,source]=await Promise.all([
    catalogue('albums/andless.json'),catalogue('albums/i-want-you-to-know.json'),
    catalogue('albums/aesthetic.json'),catalogue('albums/assemble24.json'),catalogue('albums/access.json'),
    catalogue('albums/world-wild-women.json'),catalogue('programme.json'),
  ])
  assert.notEqual(phase2October.id,phase2November.id)
  assert.equal(phase2October.editionProject,phase2November.editionProject)
  assert.deepEqual([phase2October.date,phase2November.date],['2026-10-16','2026-11-13'])
  assert.equal(phase2November.tracks[0].performers.length,24)
  assert.equal(new Set([aesthetic.tracks[5].id,assemble24.tracks[9].id,access.tracks[4].id]).size,3)
  assert.equal(trackKey('access',5),'access-05')
  assert.equal(world.tracks[0].participations.length,6)
  assert.equal(world.tracks[0].performers,undefined)
  const vancouver=source.events.find(event=>event.id==='andless-vancouver')
  assert.equal(vancouver.localDate,'2026-11-26')
  assert.equal(vancouver.dateKst,'2026-11-27')
  assert.equal(vancouver.startsAt,'2026-11-26T19:30:00-07:00')
  assert.equal(source.events.find(event=>event.id==='andless-vancouver-off-stage').kind,'fan-event')
  assert.equal(source.events.find(event=>event.id==='love-pop-pt3-announced').kind,'release-announced')
  assert.ok(!validDate('2026-11-31') && !validDate('2026-2-03') && validDate('2024-02-29'))
})

test('all generated folios render three tracks, a dated source and meaningful localized sections',async(t)=>{
  const release=await getRelease()
  const {renderFolio}=await import(new URL(release+'/src/exhibition/folio.js',dist))
  const offered=[]
  const oldFetch=globalThis.fetch,oldDocument=globalThis.document
  t.after(()=>{globalThis.fetch=oldFetch;globalThis.document=oldDocument})
  globalThis.fetch=async url=>{
    offered.push(new URL(url).pathname)
    return new Response(await readFile(url,'utf8'),{status:200})
  }
  globalThis.document={
    createElement:()=>({addEventListener:(event,callback)=>{if(event==='load') queueMicrotask(callback)}}),
    head:{append:()=>{}}
  }
  const copies=['ko','en','ja']
  for (const room of rooms) {
    for (const language of copies) {
      const anchor=(route,label)=>`<a href="#/${route}">${label}</a>`
      const rendered=await renderFolio(room,{language,anchor,copy:{converted:'Photo credit'}},'andless')
      assert.ok(rendered.includes('href="#/portraits/'+room.id+'"'))
      assert.ok(rendered.includes('aria-labelledby="folio-title"') && !rendered.includes('>undefined<'))
      assert.equal([...rendered.matchAll(/class="track" /g)].length,3)
      assert.ok(rendered.includes('cite="https://'))
      assert.ok(rendered.includes(room.name[language]))
    }
  }
  assert.equal(offered.length,rooms.length*copies.length*4)
  assert.ok(offered.every(url=>!url.includes('/content/albums/')))
})

test('public Atom yields review-only candidates for the official channel and rejects edited feed IDs',()=>{
  const official='UCJnL-TBcsYrF2SLs7tmiC8Q'
  const atom='<feed xmlns="http://www.w3.org/2005/Atom"><yt:channelId>'+official.slice(2)+'</yt:channelId>'+
    '<entry><yt:channelId>'+official+'</yt:channelId><yt:videoId>ouFe0tHgnss</yt:videoId><title>A &amp; B</title><published>2026-11-13T04:00:00Z</published></entry>'+
    '<entry><yt:videoId>invalid</yt:videoId><title>Ignored</title><published>2026-11-13</published></entry></feed>'
  const results=videoCandidates(atom,'2026-11-13')
  assert.equal(results.length,1)
  assert.equal(results[0].verificationStatus,'UNVERIFIED')
  assert.equal(results[0].title,'A & B')
  assert.equal(videoCandidates(atom,'2026-11-14').length,0)
  assert.equal(videoCandidates(atom.replace(official,'UC-not-the-official-channel')).length,0)
  assert.throws(()=>videoCandidates(atom.replace(official.slice(2),'not-the-official-channel')))
})
