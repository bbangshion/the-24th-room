import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createJourney, readRoute } from '../src/journey.js'
import { deviceLight, museumRoute, orderKey, readOrder } from '../src/museum-entry.js'
import { cleanPersonal, cleanPoster, defaultPoster, decodeShare, encodeShare, formats, idOfPair, maskVisits, pairProfile, posterTypes, roomIds, templates, visitedMask } from '../src/museum/model.js'
import { cabinet } from '../src/museum/store.js'

const exhibition={v:1,title:'한 줄의 빛と空間',intro:'<em>Print</em> · 雨',paper:'linen',music:'s19',stops:['s20-s21','s19']}

test('all 276 room pairs have exactly one order-independent identity and four spatial arrangements',()=>{
  const ids=new Set(), layouts=new Set()
  roomIds.forEach((first,i)=>{
    for (const second of roomIds.slice(i+1)) {
      const combo=idOfPair(first,second)
      assert.equal(idOfPair(second,first),combo)
      for (const locale of [0,1,2]) {
        const profile=pairProfile(combo,locale)
        assert.deepEqual(profile,pairProfile(`${second}-${first}`,locale))
        assert.equal(profile.rooms.length,2)
        assert.ok(profile.title && profile.essay && profile.palette.every(value=>/^#[a-f0-9]{6}$/i.test(value)))
        layouts.add(profile.style)
      }
      ids.add(combo)
    }
  })
  assert.equal(ids.size,276)
  assert.equal(layouts.size,4)
  assert.equal(idOfPair('s01','s01'),null)
  assert.equal(pairProfile('s00-s02'),null)
})

test('portable exhibit settings preserve the original alphabet and reject unusable payloads',()=>{
  const token=encodeShare(exhibition)
  const route=`personal/view/${token}/2`
  assert.equal(readRoute('#/'+route),route)
  assert.deepEqual(decodeShare(token,cleanPersonal),exhibition)
  for (const bad of [{...exhibition,v:2},{...exhibition,stops:['s19','s19']},{...exhibition,stops:['s00']},
    {...exhibition,music:'s24'},{...exhibition,title:'a'.repeat(61)}]) {
    assert.equal(decodeShare(encodeShare(bad),cleanPersonal),null)
  }
  assert.equal(decodeShare('a'.repeat(2301),cleanPersonal),null)
  assert.equal(decodeShare('abc%23',cleanPersonal),null)
  assert.equal(museumRoute('personal/view/abc/0'),null)
  assert.equal(readRoute('#/book/andless/1'),'book/andless/1')
})

test('24 stars round-trip separately from the visitor’s existing record',()=>{
  const source=Object.fromEntries(roomIds.map(id=>[id,'2026-11-28']))
  const mask=visitedMask(source)
  assert.equal(mask,2**24-1)
  assert.deepEqual(Object.keys(maskVisits(mask)),roomIds)
  assert.deepEqual(maskVisits(visitedMask({s01:true,s24:true})),{s01:true,s24:true})
  const legacy={visited:source,last:'s21',language:'ja',endingSeen:true}
  const storage={getItem:key=>key===orderKey ? '["s21","s00","s21","s03",99]' : JSON.stringify(legacy)}
  const journey=createJourney(storage)
  assert.equal(journey.complete,true)
  assert.deepEqual(journey.data,legacy)
  assert.deepEqual(readOrder(storage),['s21','s03'])
  assert.deepEqual(readOrder(null),[])
})

test('collection persists validated references and falls back to this session if disk is full',()=>{
  const disk=new Map()
  const storage={getItem:key=>disk.get(key),setItem:(key,value)=>disk.set(key,value)}
  const store=cabinet(storage)
  assert.equal(store.keep({type:'dual',ref:'s21-s20'}),'saved')
  assert.equal(store.keep({type:'dual',ref:'s20-s21'}),'already')
  assert.equal(store.keep({type:'room',ref:'s29'}),'invalid')
  const id=store.saveShow(exhibition)
  assert.match(id,/^[a-f0-9]{24}$/)
  assert.equal(store.saveShow({...exhibition,title:'New title'},id),id)
  assert.equal(store.read().shows.length,1)
  assert.equal(store.merge({...store.read(),works:[{type:'room',ref:'s00'}]}),false)
  assert.equal(store.merge(store.read()),true)
  assert.equal(store.read().works.length,1)
  const full=cabinet({getItem:()=>null,setItem:()=>{throw Error('Quota')}})
  assert.equal(full.keep({type:'note',ref:'note',note:'Light across the fold.'}),'saved')
  assert.equal(full.persistent,false)
  assert.equal(full.read().works.length,1)
})

test('poster sizes, subject types, rights and geometry are separable',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8')
  const [,release]=html.match(/\/(r[0-9a-f]{12})\/src\/app\.js/)
  const {eligiblePortrait,posterPlan}=await import(`../dist/${release}/src/museum/poster-art.js`)
  assert.equal(posterTypes.length,6)
  assert.deepEqual(Object.values(formats),[[1080,1350],[1080,1920],[1080,1080],[1440,2560],[1920,1080]])
  assert.equal(new Set(templates.map(template=>posterPlan(1080,1350,{...defaultPoster,template}).area.join(','))).size,8)
  assert.equal(cleanPoster({...defaultPoster,date:'2026-02-30'}).date,'')
  assert.equal(cleanPoster({...defaultPoster,type:'dual',work:'s10-s10'}),null)
  assert.deepEqual(roomIds.filter(eligiblePortrait),roomIds)
  assert.equal(eligiblePortrait('room00'),false)
})

test('Korean programme dates and local lighting use their respective time zones',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8')
  const [,release]=html.match(/\/(r[0-9a-f]{12})\/src\/app\.js/)
  const {dayProgramme,koreanDate}=await import(`../dist/${release}/src/museum/programme.js`)
  assert.equal(koreanDate(new Date('2026-10-09T14:59:59Z')),'2026-10-09')
  assert.equal(koreanDate(new Date('2026-10-09T15:00:00Z')),'2026-10-10')
  assert.equal(dayProgramme('2026-10-11').performances.length,1)
  assert.equal(dayProgramme('2027-10-11').performances.length,0)
  assert.equal(dayProgramme('2027-10-16').anniversaries.length,1)
  assert.equal(dayProgramme('2026-11-28',{s19:'2007-11-28'}).choice,'s19')
  assert.deepEqual([2,8,14,18].map(h=>deviceLight(new Date(2026,10,28,h))),['midnight','morning','daylight','sunset'])
})
