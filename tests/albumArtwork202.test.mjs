import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {albumArtwork,filmArtwork} from '../src/data/albumArtwork.ts'
import {musicIndex196} from '../src/data/musicIndex196.ts'

const json=file=>JSON.parse(readFileSync(file,'utf8'))
const built=process.env.WAV_VERIFY_MV_BUILD==='true'
const base=built?'dist/':'public/'
const expected=json('tests/data/albumArtwork202.json')
const cover=key=>'media/albums/'+key+'.webp'
const hash=path=>createHash('sha256').update(readFileSync(base+path)).digest('hex')

test('20.2 artwork files match the reviewed covers for all 20 video IDs',()=>{
  const films=built?json('dist/data/music-videos.json'):
    musicIndex196(json('public/data/videos.json').items,json('src/data/core.json').releases)
  const byId=new Map(films.map(f=>[f.id,f]))
  const checked=new Set()
  for(const [key,{videos,sha256}] of Object.entries(expected)){
    assert.equal(hash(cover(key)),sha256,'Check the artwork file for '+key)
    for(const id of videos){
      const film=byId.get(id)
      assert.ok(film&&!checked.has(id),'Missing or duplicate music video '+id)
      assert.equal(filmArtwork(film),cover(key),film.title)
      assert.equal(albumArtwork(film.album),cover(key),film.title)
      checked.add(id)
    }
  }
  assert.equal(checked.size,20)
})

test('20.2 Baby Flower keeps distinct editions and corrects the old local file',()=>{
  const kr=cover('love-pop-pt1'),jp=cover('baby-flower-jp')
  assert.equal(albumArtwork('baby-flower'),kr)
  assert.equal(albumArtwork('baby-flower-jp'),jp)
  assert.equal(hash(cover('baby-flower')),hash(kr),'Wrong legacy Baby Flower image')
  assert.notEqual(hash(kr),hash(jp))
  assert.notEqual(hash(kr),hash(cover('see-you')))
  for(const album of ['baby-flower','baby-flower-jp','see-you','']){
    assert.equal(filmArtwork({id:'6q8UMVXhXsE',album}),kr)
    assert.equal(filmArtwork({id:'QYJROwbyeHQ',album}),jp)
  }
  assert.equal(filmArtwork({id:'other',album:''}),'media/hero-640.webp')
})
