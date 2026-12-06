import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { byId, rooms } from '../src/registry.js'
import { currentCollection, detailCue, tourAt, tourRoutes } from '../src/tour-routes.js'
import { cleanJourney, readRoute } from '../src/journey.js'

const base = new URL('../src/exhibition/', import.meta.url)
const data = async name => JSON.parse(await readFile(new URL(name,base),'utf8'))
const isoDate = /^\d{4}-\d{2}-\d{2}$/
const roomIds = rooms.map(room=>room.id)
function date(value) {
  assert.match(value,isoDate)
  assert.equal(new Date(value+'T00:00:00Z').toISOString().slice(0,10),value)
}
function localized(value) {
  assert.equal(value.length,3)
  assert.ok(value.every(entry=>typeof entry==='string' && entry.trim().length))
}
function link(value) { assert.equal(new URL(value).protocol,'https:') }

test('catalogue editions retain their own chapters, credits, and authentic room references',async ()=>{
  const index = await data('collections/editions.json')
  assert.ok(index.includes(currentCollection))
  for (const id of index) {
    assert.match(id,/^[a-z0-9-]{1,32}$/)
    const edition = await data('collections/'+id+'/edition.json')
    assert.equal(edition.id,id)
    assert.ok(['published','draft'].includes(edition.state))
    if (edition.publishedAt) date(edition.publishedAt)
    assert.match(edition.accent,/^#[a-f0-9]{6}$/i)
    for (const key of ['subtitle','intro','photoPolicy','foreword','colophon']) localized(edition[key])
    assert.ok(edition.rooms.length && edition.rooms.every(room=>byId[room]))
    assert.deepEqual(edition.chapters.flatMap(chapter=>chapter.rooms),edition.rooms)
    for (const chapter of edition.chapters) {
      localized(chapter.title)
      localized(chapter.intro)
    }
    for (const ref of edition.references) {
      link(ref.url)
      localized(ref.title)
      if (ref.published) date(ref.published)
      if (ref.eventDate) date(ref.eventDate)
      if (ref.announcementDate) date(ref.announcementDate)
    }
    for (const tour of edition.tours) {
      localized(tour.note)
      assert.ok(tourRoutes[tour.id].every(room=>edition.rooms.includes(room)))
    }
  }
})

test('24 independent trilingual articles, public member records, verified citations and track sources',async ()=>{
  const common = await data('sources.json')
  const primaries = Object.values(common.interviews)
  const usedWords = new Map()
  for (const from of primaries) {
    date(from.date)
    link(from.url)
  }
  const layouts = new Set()
  for (const id of roomIds) {
    const profile = await data('profiles/'+id+'.json')
    const entry = await data('collections/'+currentCollection+'/rooms/'+id+'.json')
    assert.equal(entry.id,id)
    assert.equal(profile.id,id)
    date(profile.birth)
    date(profile.reveal.date)
    link(profile.reveal.video)
    link(profile.profileSource)
    if (profile.reveal.announcedAt) {
      date(profile.reveal.announcedAt)
      link(profile.reveal.announcementSource)
    }
    const sectionCount = new Set(entry.order)
    assert.equal(sectionCount.size,entry.order.length)
    for (const key of ['behind','visual','details','sound']) assert.ok(sectionCount.has(key))
    assert.ok(entry.palette.every(color=>/^#[a-f0-9]{6}$/i.test(color)))
    for (const key of ['title','essay','frame','context','material','visual','detail','discovery']) localized(entry[key])
    localized(entry.activity.title)
    link(entry.activity.url)
    if (entry.activity.date) date(entry.activity.date)
    layouts.add(entry.layout)
    assert.ok(entry.songs.length >= 3 && entry.songs.length <= 5)
    for (const song of entry.songs) {
      assert.match(song.track,/^[a-z0-9-]+-\d{2}$/)
      localized(song.note)
    }
    if (entry.quote) {
      const quote = entry.quote
      const source = common.interviews[quote.interview]
      assert.ok(source)
      assert.equal(quote.id.startsWith(id),true)
      localized(quote.context)
      assert.deepEqual(quote.translation.map((item,index)=>item || (source.language===['ko','en','ja'][index] && quote.original)).filter(Boolean).length,3)
      usedWords.set(source.url,(usedWords.get(source.url) || 0)+quote.original.trim().split(/\s+/).length)
    }
  }
  assert.ok(layouts.size>=4)
  assert.ok([...usedWords.values()].every(count=>count<=25))
})

test('guide URLs remain independent of the S01–S24 journey and discoveries can be reached with range controls',()=>{
  for (const route of ['room00','exhibitions','exhibition/andless','tours/andless','book/andless','book/andless/1','book/andless/colophon']) {
    assert.equal(readRoute('#/'+route,null),route)
  }
  assert.equal(readRoute('#/room/00','s21'),'room00')
  assert.equal(readRoute('#/book/../1','s21'),'missing')
  assert.equal(readRoute('#/book/andless/wrong','s21'),'missing')
  assert.equal(cleanJourney({visited:{room00:'2026-11-28'},last:'room00'}).last,null)
  assert.deepEqual(cleanJourney({visited:{s01:'2026-11-28',room00:'2026-11-28'}}).visited,{s01:'2026-11-28'})
  for (const [id,stops] of Object.entries(tourRoutes)) {
    assert.equal(new Set(stops).size,stops.length)
    assert.ok(stops.every((room,index)=>tourAt(room,id).index===index))
  }
  assert.equal(tourAt('s01','constructor'),null)
  const appearances = new Set(rooms.map(room=>{
    const max = ['s03','s15'].includes(room.id) ? 11 : 100
    for (const previous of [0,1]) for (let i=0; i<=max; i++) {
      const cue = detailCue(room.index,i/max,previous)
      if (cue) return cue
    }
    assert.fail(room.id)
  }))
  assert.ok(appearances.size>=7)
})
