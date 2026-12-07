import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { instagramDay,parseInstagram,parseInstagramHistory,parseInstagramMonth } from '../src/data/instagramSchema.mjs'

const file=path=>readFile(new URL(path,import.meta.url),'utf8').then(JSON.parse)
const [editions,core,videoFeed,polls,latest,social,curation,archive]=await Promise.all([
  file('../content/era-replay.json'),file('../src/data/core.json'),file('../public/data/videos.json'),
  file('../public/data/gravity.json'),file('../public/data/latest.json'),file('../public/data/instagram.json'),
  file('../content/instagram-posts.json'),file('../public/data/archive.json'),
])
const index=rows=>new Map(rows.map(row=>[row.id,row]))
const references={signal:index(videoFeed.items),stage:index(videoFeed.items),gravity:index(polls.items),
  release:index(core.releases),event:index(latest.events)}
const dimensions=index(core.dimensions)
const members=index(core.members)
const validId=value=>typeof value==='string' && /^[A-Za-z0-9_-]{3,80}$/.test(value)
const checkedCopy=copy=>['ko','en','ja'].every(key=>typeof copy?.[key]==='string' && copy[key].trim() &&
  !/[◆◇★☆✦✧\p{Extended_Pictographic}]|[.。…]$/u.test(copy[key].trim()))
const found=new Set()
let rows=0
for(const edition of editions){
  assert.ok(validId(edition.id) && !found.has(edition.id) && checkedCopy(edition.intro),edition.id)
  assert.ok(dimensions.has(edition.unit) && references.stage.get(edition.cover)?.official,edition.id)
  assert.match(edition.artwork,/^media\/era\/[a-z0-9-]+\.webp$/)
  assert.match(edition.artworkSource,/^https:\/\/www\.triples-official\.jp\/assets\/images\/discography\/[a-z0-9-]+\.jpg$/)
  const cover=await readFile(new URL('../public/'+edition.artwork,import.meta.url))
  assert.ok(cover.length<60_000 && cover.subarray(8,12).toString()==='WEBP',edition.artwork)
  assert.ok((edition.columns ?? []).every(id=>dimensions.has(id)),edition.id)
  found.add(edition.id)
  const entries=new Map()
  for(const row of edition.records){
    assert.ok(validId(row.id) && !entries.has(row.id) && checkedCopy(row.title),row.id)
    assert.ok(!row.note || checkedCopy(row.note),row.id)
    const linked=references[row.kind]?.get(row.ref)
    assert.ok(linked && (!row.unit || dimensions.has(row.unit)) && (row.members ?? []).every(id=>members.has(id)),row.id)
    const date=linked.start?instagramDay(linked.start):linked.date
    assert.equal(row.date,date,row.id)
    if(row.kind==='stage' || row.kind==='signal')assert.equal(linked.official,true,row.id)
    if(row.seconds!==undefined)assert.ok(linked.official && ['stage','signal'].includes(row.kind) &&
      Number.isSafeInteger(row.seconds) && row.seconds>=0 && row.seconds<18_000,row.id)
    entries.set(row.id,row)
    rows++
  }
  for(const show of edition.shows ?? []){
    assert.equal(entries.get(show.event)?.kind,'event',edition.id)
    const tourDay=entries.get(show.event).date
    assert.ok(show.polls.length && show.polls.every(id=>entries.get(id)?.kind==='gravity' && entries.get(id).date===tourDay),edition.id)
  }
}
assert.ok(editions.length>=3)
assert.ok(parseInstagram(social) && parseInstagram(curation))
assert.ok(curation.syncedAt===null && curation.items.every(row=>row.source==='archive'), 'Instagram curation type')
for(const row of curation.items){
  const sources=archive.photos.filter(photo=>photo.source===row.permalink && photo.credit?.startsWith('tripleS 공식 Instagram'))
  assert.ok(sources.length && sources.every(photo=>photo.date===row.day),row.id)
  assert.ok(row.assets.every(asset=>sources.some(photo=>photo.image===asset.preview && photo.original===asset.original)),row.id)
}
const historyFolder=new URL('../public/data/instagram-history/',import.meta.url)
const history=parseInstagramHistory(await readFile(new URL('index.json',historyFolder),'utf8').then(JSON.parse))
assert.ok(history,'Instagram archive index is invalid')
const archiveIds=new Set()
for(const entry of history.months){
  const bytes=await readFile(new URL(entry.month+'.json',historyFolder))
  assert.ok(bytes.length<=8_000_000,`Instagram month exceeds its download budget: ${entry.month}`)
  const snapshot=parseInstagramMonth(JSON.parse(bytes.toString('utf8')))
  assert.ok(snapshot && snapshot.month===entry.month && snapshot.items.length===entry.count,entry.month)
  for(const post of snapshot.items){
    assert.ok(!archiveIds.has(post.id),`Duplicate archived Instagram post: ${post.id}`)
    archiveIds.add(post.id)
  }
}
assert.ok(curation.items.every(post=>archiveIds.has(post.id)),'Verified Instagram curation is missing from the history')
console.log('Verified '+editions.length+' eras · '+rows+' linked records · '+social.items.length+' recent Instagram posts · '+archiveIds.size+' archived posts')
