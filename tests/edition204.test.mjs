import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {publicReviews200} from '../scripts/os/partReviews200.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {filmArtwork} from '../src/data/albumArtwork.ts'
import {musicIndex196} from '../src/data/musicIndex196.ts'
import {mvCues201} from '../src/data/mvCues201.ts'
import {edition204,duplicateIds204,verifyFiles204} from '../src/features/media/edition204.ts'
import {editionMap204} from '../src/features/media/editionMap204.ts'
import {guide201,duration201} from '../src/features/media/sync201.ts'

const json=path=>JSON.parse(readFileSync(path,'utf8'))
const {releases}=json('src/data/core.json')
const films=musicIndex196(json('public/data/videos.json').items,releases)
const cover=f=>readFileSync('public/'+filmArtwork(f))
const kr=films.find(f=>f.id==='6q8UMVXhXsE')
const jp=films.find(f=>f.id==='QYJROwbyeHQ')

test('20.4 binds all 20 official cuts, covers and existing timelines',async()=>{
  assert.equal(films.length,20)
  assert.deepEqual(Object.keys(editionMap204).sort(),films.map(f=>f.id).sort())
  assert.equal(films.filter(f=>guide201(f.id)).length,19)
  for(const f of films){
    assert.deepEqual(edition204(f,releases),{},f.id)
    assert.equal(await verifyFiles204(f.id,cover(f)),undefined,f.id)
  }
})

test('20.4 rejects cross-links for the two Baby Flower edits, even with equal runtimes',async()=>{
  assert.equal(duration201(kr.id),duration201(jp.id))
  assert.ok(guide201(kr.id))
  assert.ok(!guide201(jp.id))
  for(const f of [{...kr,id:jp.id},{...jp,title:kr.title},{...jp,album:kr.album},{...kr,official:false},{...kr,id:'constructor'}]){
    assert.equal(edition204(f,releases).issue,'catalogue')
  }
  const wrong=releases.map(r=>r.id===kr.album?{...r,tracks:r.tracks.map(t=>({...t,video:jp.id}))}:r)
  assert.equal(edition204(kr,wrong).issue,'catalogue')
  assert.equal(edition204(kr,[]).issue,'catalogue')
  assert.deepEqual([...duplicateIds204([kr,jp,kr])],[kr.id])
  assert.equal(await verifyFiles204(jp.id,cover(kr)),'artwork')
  assert.equal(await verifyFiles204(kr.id,cover(jp)),'artwork')
  assert.equal(await verifyFiles204(kr.id,cover(kr).subarray(1)),'artwork')
  assert.equal(edition204(kr,releases,undefined,180000).issue,'timing')
  mvCues201[jp.id]=mvCues201[kr.id]
  try{
    assert.equal(await verifyFiles204(jp.id,cover(jp)),'timing')
  }finally{delete mvCues201[jp.id]}
})

test('20.4 accepts a matching review but never falls back to estimates for an invalid review',()=>{
  const id='eznv4iznl_w',film=films.find(f=>f.id===id)
  const review={version:1,id,duration:255916,checked:{singers:true,times:true,breaks:true},
    spans:Array.from({length:32},(_,i)=>[4000+i*5000,7500+i*5000,[[1],[18],[20,23],[0]][i%4]])}
  assert.ok(edition204(film,releases,review).proof)
  for(const value of [null,{...review,id:kr.id},{...review,version:2},{...review,checked:{singers:false}}]){
    assert.deepEqual(edition204(film,releases,value),{issue:'review'})
  }
})

test('20.4 publishing distinguishes a rejected sheet from a missing one without exposing its contents',()=>{
  const dir=mkdtempSync(join(tmpdir(),'wav204-'))
  try{
    writeFileSync(join(dir,kr.id+'.json'),JSON.stringify({id:jp.id,privateText:'DO NOT EXPORT'}))
    const published=publicReviews200([kr,jp],{},dir,{markRejected:true})
    assert.deepEqual(published,{[kr.id]:null})
    assert.equal(edition204(kr,releases,published[kr.id]).issue,'review')
    assert.deepEqual(edition204(jp,releases,published[jp.id]),{})
  }finally{rmSync(dir,{recursive:true,force:true})}
})
