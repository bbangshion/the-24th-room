import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { test } from 'node:test'
import { rooms } from '../src/registry.js'
import { museumRoute } from '../src/museum-entry.js'

const root = new URL('../', import.meta.url)
const data = async name => JSON.parse(await readFile(new URL(name, root), 'utf8'))

test('the official contact sheet identifies a distinct original post for each room', async () => {
  const {from,through,posts} = await data('src/exhibition/official-portraits.json')
  assert.deepEqual(Object.keys(posts),rooms.map(room=>room.id))
  assert.equal(from,'2026-10-12')
  assert.equal(through,'2026-10-14')
  assert.equal(new Set(Object.values(posts).map(post=>post.id)).size,rooms.length)
  for (const [i,room] of rooms.entries()) {
    const post = posts[room.id]
    assert.match(post.id,/^\d{19}$/)
    assert.equal(post.url,'https://x.com/triplescosmos/status/'+post.id)
    const date = new Date(Number((BigInt(post.id) >> 22n) + 1288834974657n))
    assert.equal(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(date),post.publishedKst)
    assert.equal(post.publishedKst,'2026-10-'+(12+Math.floor(i/8)))
  }
})

test('the current and historical portrait routes cover exactly the 24 rooms', () => {
  for (const route of ['portraits','portraits/assemble24',...rooms.flatMap(({id})=>['portraits/'+id,'portraits/assemble24/'+id])]) {
    assert.equal(museumRoute(route),route)
  }
  for (const route of ['portraits/s00','portraits/s25','portraits/group','portraits/assemble24/group','portraits/assemble24/s12/extra']) {
    assert.equal(museumRoute(route),null)
  }
})

test('each archived ASSEMBLE24 photo has a credited original and sized AVIF and WebP variants', async () => {
  const archive = await data('src/portraits.json')
  assert.deepEqual(Object.keys(archive).sort(),rooms.map(room=>room.id))
  const paths = []
  for (const [id,photo] of Object.entries(archive)) {
    assert.match(photo.source,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
    assert.equal(photo.licenseUrl,'https://creativecommons.org/licenses/by/3.0/')
    assert.match(photo.event,/2024-05-08/)
    assert.equal(photo.variants.length,2)
    for (const {width,avif,webp} of photo.variants) {
      assert.ok(width<=photo.width)
      for (const path of [avif,webp]) {
        assert.ok(path.startsWith('portraits/'+id+'-'))
        paths.push(path)
      }
    }
  }
  assert.equal(new Set(paths).size,96)
  const variants = await Promise.all(paths.map(path=>stat(new URL('public/'+path,root))))
  assert.ok(variants.every(file=>file.size>0))
})
