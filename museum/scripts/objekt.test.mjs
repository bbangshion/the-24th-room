import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkObjekt } from './objekt-index.mjs'
import { readRoute } from '../src/journey.js'
import { axes, cleanGallery, colourOf, galleryFromShare, galleryShare, kstDay, parseRef } from '../src/objekt/model.js'
import { cabinet, readState, storageKey } from '../src/objekt/state.js'
import { colourBand } from './catalog-tools.mjs'
import { inkFor } from '../src/objekt/model.js'
import { drawInstallation, pieces } from '../src/objekt/installation-art.js'
import { rooms } from '../src/registry.js'
import { readFile } from 'node:fs/promises'
import { artworkImage } from '../src/objekt/media.js'
import { isOriginalReference } from '../src/objekt/media-url.js'
import { getCopy } from '../src/i18n.js'
import { museumCopy } from '../src/museum/copy.js'
import { objektCopy } from '../src/objekt/copy.js'
import { labels } from '../src/exhibition/labels.js'

const project=fileURLToPath(new URL('../',import.meta.url))
const result=await checkObjekt(project)
const {manifest,positions,wall,tiles}=result
const first='s21/'+manifest.featured.s21[0]
const second='s12/'+manifest.featured.s12[0]

test('each wall axis locates every record exactly once and page size caps tile memory',()=>{
  for(const [axisIndex,axis] of axes.entries()){
    const seen=new Set()
    for(const [i,[sector,count,id]] of wall.panels[axis].entries()){
      const rows=JSON.parse(tiles.get(id))
      assert.equal(rows.length,count)
      assert(count>0 && count<=192)
      const group=wall.axes[axis].find(x=>x.id===sector)
      assert(group && i>=group.start && i<=group.end)
      for(const [owner,slug,code,background,date] of rows){
        const ref=owner+'/'+slug
        assert(parseRef(ref))
        assert(!seen.has(ref))
        seen.add(ref)
        assert.equal(positions[owner][slug][axisIndex],i)
        assert.equal(colourOf(background),colourBand(background))
        assert.equal(typeof inkFor(background),'string')
        assert.match(date,/^\d{4}-\d\d-\d\d$/)
        assert.equal(readRoute('#/objekt/frame/'+ref),'objekt/frame/'+ref)
      }
    }
    assert.equal(seen.size,manifest.counts.total)
  }
  assert.equal(result.programs.length,11)
  assert.equal(Object.keys(result.featured).length,24)
  assert.equal(new Set(result.programs.flatMap(edition=>edition.works.map(x=>x[1]))).size,102)
})

test('gallery and curated works preserve the catalog image addresses without enlarging wall tiles',async()=>{
  const rows=new Map()
  for(const id of Object.keys(manifest.members)){
    const shard=JSON.parse(await readFile(new URL('../public/objekt/catalog/'+id+'.json',import.meta.url),'utf8'))
    for(const row of shard)rows.set(row[1],row)
  }
  for(const [owner,entry] of Object.entries(result.latest)){
    assert.equal(entry[0],manifest.featured[owner][0])
    assert.equal(entry[4],rows.get(entry[0])[8])
  }
  for(const work of result.programs.flatMap(edition=>edition.works)){
    assert.equal(work[5],rows.get(work[1])[8])
    assert(isOriginalReference(work[5],'front'))
  }
  for(const panel of tiles.values())assert(JSON.parse(panel).every(row=>row.length===5))
  const front=result.latest.s21[4]
  const markup=artworkImage(front,'front','Objekt <front>','colour fallback')
  assert(markup.includes('data-ob-image="'+front+'"'))
  assert(markup.includes('Objekt &lt;front&gt;'))
  assert(!markup.includes(' src='))
  assert(markup.includes('colour fallback'))
  assert.equal(artworkImage('https://unrelated.example/face.jpg','front','alt','colour fallback'),'colour fallback')
})

test('authored labels and exhibition notes use line breaks instead of full stops',async()=>{
  const withoutStops=(value,where)=>assert(!/[。．…]|\.(?=\s|$)/u.test(value),where)
  for (const [index,language] of ['ko','en','ja'].entries()) {
    for (const group of [getCopy(language),museumCopy(index),objektCopy(index),labels(language)]) {
      for (const [key,value] of Object.entries(group)) withoutStops(value,language+': '+key)
    }
    for (const room of rooms) withoutStops(room.note[language],room.id+' '+language)
    for (const piece of pieces) withoutStops(piece.intro[index],piece.id+' '+language)
  }
  for (const room of rooms) {
    const entry=JSON.parse(await readFile(new URL('../src/exhibition/collections/andless/rooms/'+room.id+'.json',import.meta.url),'utf8'))
    const paragraphs=['essay','frame','context','visual','detail','discovery'].map(key=>entry[key])
    paragraphs.push(...entry.songs.map(song=>song.note))
    for (const value of paragraphs.flat()) withoutStops(value,room.id)
  }
})

test('Objekt routes reject malformed owners, traversal and huge shares while existing routes remain recognized',()=>{
  for(const hash of ['#/objekt/frame/s25/x','#/objekt/frame/s21/../x','#/objekt/frame/s21/a--b',
    '#/objekt/gallery/view/'+('A'.repeat(2351)),'#/objekt/test/fail','#/objekt/infinite/size/2']){
    assert.equal(readRoute(hash),'missing')
  }
  for(const path of ['s21','room00','atrium','dual/s12-s19','studio/s20','collector','cinema','book/andless/3','objekt/rotation','objekt/library/seasons',
    'objekt/infinite/season/atom01','objekt/spectrum','objekt/atlas','objekt/connection/s24','objekt/contact/group']){
    assert.equal(readRoute('#/'+path),path)
  }
  assert.equal(kstDay(new Date('2026-11-27T14:59:59Z')),'2026-11-27')
  assert.equal(kstDay(new Date('2026-11-27T15:00:00Z')),'2026-11-28')
})

test('trilingual gallery shares preserve display options and validate poisoned or oversized input',()=>{
  const draft=cleanGallery({v:1,title:'한·日・WAV <em>',description:'두 작품 사이',works:[first,second],
    layout:'diptych',space:'cinematic',light:'warm',frame:true,music:'s12',motion:'still'})
  const share=galleryShare(draft)
  assert(share)
  assert.deepEqual(galleryFromShare(share),draft)
  assert.equal(galleryShare({...draft,works:[first,first]}),'')
  assert.equal(galleryFromShare('💌'),null)
  assert.equal(galleryShare({...draft,works:['s01/../../outside']}),'')
  assert.equal(galleryShare({...draft,title:'long title '.repeat(80)}),'')
  assert.equal(galleryShare({...draft,space:'__proto__'}),'')
  assert.equal(galleryShare({...draft,music:['s12']}),'')
})

test('recording visits, pins, note, exact wall position and gallery leaves old storage bytes alone',()=>{
  const legacy='the-24th-room:journey:1'
  const storage=new Map([[legacy,'{"visited":{"s21":1},"last":"s21"}']])
  const model={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}
  const saved=cabinet(model)
  assert.equal(saved.pin(first),'saved')
  assert.equal(saved.pin(first),'already')
  assert.equal(saved.pin('bad'),'missing')
  saved.note(first,'작품 기록')
  saved.visit(first);saved.visit(second);saved.visit(first)
  saved.exhibition('curation/24-colors')
  saved.putCursor({axis:'colour',sector:'pink',part:2,x:12,y:-11,zoom:3.5})
  saved.selectQuality('battery')
  const gallery=cleanGallery({v:1,works:[first,second],title:'ROOM 21'})
  const id=saved.save(gallery)
  const reopened=cabinet(model)
  assert.equal(reopened.data.galleries.find(item=>item.id===id).data.title,'ROOM 21')
  assert.deepEqual(reopened.data.history.map(entry=>entry[0]),[first,second])
  assert.equal(reopened.data.quality,'battery')
  assert.deepEqual(reopened.data.cursor,{axis:'colour',sector:'pink',part:2,x:12,y:-11,zoom:3.5})
  assert.equal(reopened.data.notes[0][1],'작품 기록')
  assert.equal(storage.get(legacy),'{"visited":{"s21":1},"last":"s21"}')
  assert(storage.has(storageKey))
  assert.equal(readState({v:1,galleries:[null,{id,value:null}],cursor:{axis:'time',x:Infinity}}).galleries.length,0)
  const session=cabinet({getItem:()=>'{',setItem:()=>{throw Error('quota')}})
  assert.equal(session.pin(first),'saved')
  assert.equal(session.persistent,false)
  assert.deepEqual(session.data.pins,[first])
})

test('ten canvas installations draw finite, distinct spatial commands at mobile and desktop widths',()=>{
  const signatures=new Set()
  for(const piece of pieces){
    let count=0
    let calls=[]
    const painter=new Proxy({},{
      get:(_,method)=>method==='measureText'?()=>({width:34}):(...values)=>{
        assert(values.every(v=>typeof v!=='number'||Number.isFinite(v)))
        calls.push(method+JSON.stringify(values))
        if(method==='save')count++
        if(method==='restore')count--
      },set:(_,property,value)=>{calls.push(String(property)+'='+String(value));return true},
    })
    for(const width of [320,390,1024]){
      calls=[]
      const entries=rooms.map(room=>({label:room.code,code:manifest.featured[room.id][1],accent:room.accent}))
      drawInstallation(painter,width,360,piece.id,entries,.17)
      const first=calls.join('|')
      calls=[]
      drawInstallation(painter,width,360,piece.id,entries,.73)
      const last=calls.join('|')
      assert(first!==last,piece.id+" at width "+width)
      assert.equal(count,0)
      signatures.add(last)
    }
  }
  assert.equal(signatures.size,30)
})
