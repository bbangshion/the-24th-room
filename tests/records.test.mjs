import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { channel } from '../content/curation.mjs'
import { buildCore, clean, date, makeEras, makeResolver, mergeVideos, normalizeObjects, parseRss, parseSonyPhotos } from '../scripts/lib/records.mjs'
import { calendarMonth, dayDistance, ddi, kstDay, shiftMonth, validDay } from '../src/app/dates.ts'
import { chooseWinner, startBracket } from '../src/features/objekt/bracket.ts'

const root=new URL('../',import.meta.url)
const core=await buildCore(root)
const resolveMember=makeResolver(core)
const eras=makeEras(core)

test('2026 edition includes exact Aura roster and six per msnz column',()=>{
  assert.equal(core.members.length,24)
  assert.deepEqual(core.dimensions.find(x=>x.id==='aura').members,['S01','S18','S20','S23'])
  for(const id of ['moon','sun','neptune','zenith']) assert.equal(core.dimensions.find(x=>x.id===id).members.length,6)
  assert.equal(core.dimensions.find(x=>x.id==='alphie').members.length,8)
  assert.equal(core.releases.find(x=>x.id==='love-pop-pt3').date,'2027-01-27')
})

test('feed accepts the official Atom channel spelling and handles the KST date',()=>{
  const sample=`<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015"><yt:channelId>${channel.slice(2)}</yt:channelId>
    <entry><yt:channelId>${channel}</yt:channelId><yt:videoId>cctEr44ikmE</yt:videoId><published>2026-12-04T15:01:00+00:00</published><title>S04 김채연 | SIGNAL LIVE ★.</title></entry></feed>`
  const [record]=parseRss(sample,channel,resolveMember,eras,core.members)
  assert.equal(record.date,'2026-12-05')
  assert.equal(record.kind,'signal')
  assert.equal(record.official,true)
  assert.deepEqual(record.members,['S04'])
  assert.equal(record.title.endsWith('.'),false)
  assert.throws(()=>parseRss(sample,channel+'Q',resolveMember,eras,core.members))
})

test('same YouTube ID combines provenance without duplicated videos',()=>{
  const input={id:'cctEr44ikmE',title:'SIGNAL',kind:'signal',official:true,members:['S04']}
  const merged=mergeVideos([input,{...input,rss:true,date:'2026-12-05',members:['S02']}])
  assert.equal(merged.length,1)
  assert.equal(merged[0].rss,true)
  assert.deepEqual(merged[0].members,['S02','S04'])
})

test('catalog accepts actual aliases and rejects sample or foreign artist collections',()=>{
  const original={artist:'triples',member:'Hayeon',slug:'divine02-hayeon-306z',season:'Divine02',class:'Double',collectionNo:'306Z'}
  const [item]=normalizeObjects([original,{...original,artist:'artms'},{...original,slug:'',class:'Demo'}],resolveMember,eras)
  assert.equal(item.id,original.slug)
  assert.deepEqual(item.members,['S19'])
  assert.equal(eras('official DNA').dimension,'sun')
  assert.equal(eras('Andless World Tour').dimension,'assemble26')
})

test('Sony news parser gets the publication date and scope only from source metadata',()=>{
  const page='<div class="p-infoHeader__date">2026.10.31</div><h1 class="p-infoHeader__title">zenith 新アーティスト写真公開</h1><div class="p-infoContent"><img src="/img/common/artist_image/xx.jpg"></div>'
  const [photo]=parseSonyPhotos(page,undefined,core,'https://www.sonymusic.co.jp/artist/tripleS/info/588157')
  assert.equal(photo.date,'2026-10-31')
  assert.equal(photo.members.length,6)
  assert.equal(photo.dimension,'zenith')
})

test('calendar uses Korea date boundaries, real leap days and consecutive month arithmetic',()=>{
  assert.equal(kstDay(new Date('2026-12-05T15:00:00Z')),'2026-12-06')
  assert.equal(ddi('2026-12-06','2026-12-11'),'D−5')
  assert.equal(dayDistance('2026-12-06','2027-01-27'),52)
  assert.equal(validDay('2026-02-29'),false)
  assert.equal(date('2026-02-30'),undefined)
  assert.equal(calendarMonth(2028,2).filter(Boolean).length,29)
  assert.deepEqual(shiftMonth(2026,12,1),{year:2027,month:1})
})

test('24-participant cup has 8 byes and eliminates 23 unique participants',()=>{
  const all=Array.from({length:24},(_,index)=>String(index))
  let bracket=startBracket(all,()=>.5)
  assert.equal(bracket.next.length,8)
  assert.equal(chooseWinner(bracket,'missing'),bracket)
  const eliminated=new Set()
  while(!bracket.winner) {
    eliminated.add(bracket.round[bracket.position+1]);bracket=chooseWinner(bracket,bracket.round[bracket.position])
  }
  assert.equal(bracket.choice,23)
  assert.equal(eliminated.size,23)
  assert(!eliminated.has(bracket.winner))
})

test('public snapshot omits fictional Shion records and retains imported photos per archive',async()=>{
  const data=JSON.parse(await readFile(new URL('public/data/archive.json',root),'utf8'))
  assert(data.objekts.length>=12095)
  assert.equal(new Set(data.objekts.map(row=>row.id)).size,data.objekts.length)
  assert(data.objekts.every(row=>!/(?:demo|sample)/i.test(row.id)))
  for(const id of ['S12','S19','S20','S21']) assert(data.photos.filter(row=>row.members.includes(id)).length>100)
  assert.equal(clean('◆ 사진 이름 ★🎁.'),'사진 이름')
})
