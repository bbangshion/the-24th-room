import {test} from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {available,ordered,quality,similar,monthly164} from '../scripts/lib/monthly164.mjs'

const shot={id:'member-print',members:['S21'],kind:'photo',date:'2026-12-20',source:'https://example.org',image:'media/s.webp',original:'https://cdn.publishingkit.net/eligible.jpeg'}
const day='2026-12-30'
test('16.4 solo archives only and the most recent unseen cuts have priority',()=>{
  assert.equal(available(shot,day),true)
  for(const patch of [{members:[]},{members:['S21','S01']},{date:'2027-01-01'},{unavailable:true},{original:'https://example.com/a'},{sameAs:'other'}]){
    assert.equal(available({...shot,...patch},day),false)
  }
  const rows=[{...shot,id:'old',date:'2026-09-24'},{...shot,id:'recent',date:day},shot]
  assert.deepEqual(ordered(rows,'2026-12',['recent']).map(x=>x.id),[shot.id,'old','recent'])
})
test('16.4 reject thumbnails and blank images and suppress re-encoded duplicate photographs',async()=>{
  const sample=(width,height)=>sharp({create:{width,height,channels:3,background:'white'}}).png().toBuffer()
  assert.equal(await quality(await sample(420,640)),undefined)
  assert.equal(await quality(await sample(850,1280)),undefined)
  const stripes=Buffer.from(Array.from({length:820*1320},(_,i)=>Math.floor((i%820)/30)%2?243:30))
  const raw=sharp(stripes,{raw:{width:820,height:1320,channels:1}})
  const data=await raw.clone().png().toBuffer()
  const first=await quality(data)
  const small=await quality(await raw.clone().jpeg({quality:90}).toBuffer())
  assert.ok(first&&small&&similar(first.sig,small.sig))
  const root=await mkdtemp(join(tmpdir(),'wav164-'))
  try{
    const archive={photos:[shot,{...shot,id:'reprint'}],objekts:[]}
    const out=await monthly164({archive,day,root,load:async()=>data})
    assert.equal(out.months['2026-12'].S21.length,1)
    assert.equal(out.months['2026-12'].S01.length,0)
    const path=join(root,'data/monthly164.json')
    const before=await readFile(path,'utf8')
    await monthly164({archive,day,root,load:async()=>{throw Error('offline')}})
    assert.equal(await readFile(path,'utf8'),before)
  }finally{await rm(root,{recursive:true,force:true})}
})
