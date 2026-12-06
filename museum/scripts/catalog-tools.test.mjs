import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { buildSnapshot, colourBand, compareCandidate, isOriginalReference, ownerForSlug, validateSnapshot } from './catalog-tools.mjs'

const reference=fileURLToPath(new URL('../public/objekt/catalog/',import.meta.url))
const cli=fileURLToPath(new URL('./catalog-tools.mjs',import.meta.url))
const baseline=validateSnapshot(reference)
const {manifest,rows}=baseline
const rawPath=process.env.WAV_SNAPSHOT_TEST_INPUT
const original=rawPath?readFileSync(resolve(rawPath)):null
const fixture=rows.map(row=>({
  artist:'triples',id:row.id,slug:row.slug,collectionId:row.officialCode,collectionNo:row.number,
  member:row.officialCode.slice(row.season.length+1,-row.number.length-1),
  members:row.relatedMemberIds.map(id=>manifest.members[id].name),season:row.season,class:row.className,
  createdAt:row.createdAt,originalFrontImage:row.frontUrl,originalBackImage:row.backUrl,backgroundColor:row.background,
}))
const raw=original?JSON.parse(original):{collections:fixture}
const reviewedAt=manifest.reviewedAt
const options={reviewedAt,inputHash:manifest.input.sha256,inputOrigin:manifest.input.origin}
const rawCount=manifest.counts.total

test('every original code, owner, media reference and KST date matches its normalized record',()=>{
  if(original)assert.equal(createHash('sha256').update(original).digest('hex'),manifest.input.sha256)
  assert.equal(Object.keys(manifest.members).length,25)
  assert.equal(rows.length,rawCount)
  for(const source of raw.collections){
    const row=baseline.indexes.id.get(source.id)
    assert(row)
    assert.deepEqual([row.slug,row.officialCode,row.createdAt,row.frontUrl,row.backUrl],[
      source.slug,source.collectionId,source.createdAt,source.originalFrontImage || null,source.originalBackImage || null,
    ])
    assert([row.memberId,'group'].includes(ownerForSlug(row.slug,manifest)))
    assert.equal(row.catalogDate,new Date(Date.parse(row.createdAt)+32_400_000).toISOString().slice(0,10))
  }
  assert.equal(manifest.counts.back,rows.filter(row=>row.backUrl).length)
})
test('compiling equivalent records preserves the exact data and index bytes',()=>{
  const result=buildSnapshot(raw,options)
  for(const [name,content] of Object.entries(result.files))assert.equal(content,readFileSync(join(reference,name),'utf8'))
  assert.equal(colourBand('#000000'),'black')
  assert.equal(colourBand('#FFFFFF'),'white')
  assert.equal(colourBand('#FF0000'),'red')
  assert.equal(colourBand('#0000FF'),'blue')
  assert.equal(colourBand(null),'unknown')
})
test('only reviewed original HTTPS media path patterns enter the public index',()=>{
  const cloud='https://imagedelivery.net/qQuMkbHJ-0s6rwu8vup_5w/4da6881b-125c-423d-bdc7-b0f46856a04a/original'
  assert.equal(isOriginalReference(cloud,'front'),true)
  for(const link of [cloud.replace('https:','http:'),cloud.replace('imagedelivery.net','imagedelivery.net.invalid'),
    cloud.replace('imagedelivery.net','imagedelivery.net@invalid.example'),cloud.replace('qQuMkbHJ-0s6rwu8vup_5w','unreviewed'),
    cloud+'?test=1',cloud+'#foo','javascript:void(0)','https://media.objekt.top/unused.webp']){
    assert.equal(isOriginalReference(link,'front'),false)
  }
  const index=raw.collections.findIndex(row=>row.originalFrontImage)
  const bad={...raw.collections[index],originalFrontImage:'https://unreviewed.invalid/foo.webp'}
  const candidate=buildSnapshot({collections:raw.collections.with(index,bad)},options)
  assert.equal(candidate.indexes.id.get(bad.id).frontUrl,null)
  assert.throws(()=>compareCandidate(baseline,candidate),/loses original media references/)
})
test('exact duplicates are deduplicated and conflicting identity or malformed dates fail safely',()=>{
  const source=raw.collections[0]
  const result=buildSnapshot({collections:[...raw.collections,source]},options)
  assert.equal(result.manifest.counts.total,rawCount)
  assert.equal(result.report.input.exactDuplicateRowsDeduplicated,1)
  assert.throws(()=>buildSnapshot({collections:[...raw.collections,{...source,slug:'conflicting-artwork'}]},options),
    /Conflicting duplicate id/)
  assert.throws(()=>buildSnapshot({collections:[{...source,createdAt:'2026-02-31T00:00:00.000Z'},...raw.collections.slice(1)]},options),
    /invalid createdAt/)
})
test('comparison protects established identities, records and chronology through candidate updates',()=>{
  const same=buildSnapshot(raw,options)
  assert.deepEqual(compareCandidate(baseline,same),{previous:rawCount,added:0,updated:0,removed:0})
  assert.throws(()=>compareCandidate(baseline,buildSnapshot({collections:raw.collections.slice(1)},options)),/smaller/)
  const source=raw.collections.find(row=>row.id===rows[0].id)
  const nextTime=new Date(Date.parse(rows[0].createdAt)+60_000).toISOString()
  const clone={...source,id:'aaaaaaaa-0000-4000-8000-000000000001',slug:source.slug.split('-').slice(0,-1).join('-')+'-9999z',
    collectionNo:'9999Z',collectionId:source.season+' '+source.member+' 9999Z',createdAt:nextTime}
  const update=buildSnapshot({collections:[...raw.collections,clone]},options)
  assert.deepEqual(compareCandidate(baseline,update),{previous:rawCount,added:1,updated:0,removed:0})
  const [primary,...rest]=raw.collections
  assert.throws(()=>compareCandidate(baseline,buildSnapshot({collections:[{...primary,slug:'changed-artwork'},...rest]},options)),
    /stable artwork references/)
  const prior=rows.find(row=>row.createdAt<rows[0].createdAt).createdAt
  const stale=new Date(Date.parse(prior)-1000).toISOString()
  const staleRecords=raw.collections.map(row=>row.createdAt===rows[0].createdAt?{...row,createdAt:stale}:row)
  assert.throws(()=>compareCandidate(baseline,buildSnapshot({collections:staleRecords},options)),/older/)
})
test('CLI verifies candidates and protects the existing snapshot from overwrite and path aliases',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'room-objekt-'))
  try {
    const input=join(tmp,'sources.json'), out=join(tmp,'candidate'), audit=join(tmp,'audit.json')
    writeFileSync(input,JSON.stringify(raw))
    const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'})
    const generated=run('--input',input,'--previous',reference,'--output',out,'--report',audit,'--reviewed-at',reviewedAt)
    assert.equal(generated.status,0,generated.stderr)
    assert.match(generated.stdout,/Review required/)
    assert.equal(readdirSync(out).length,26)
    assert.equal(JSON.parse(readFileSync(audit)).comparison.added,0)
    assert.equal(run('--input',input,'--output',out).status,1)
    assert.match(run('--from-api','--output',join(tmp,'api')).stderr,/requires an existing verified catalog/)
    assert.match(run('--input',input,'--previous',out,'--output',join(out,'nested')).stderr,/outside the previously verified/)
    if(process.platform!=='win32'){
      const alias=join(tmp,'alternate')
      symlinkSync(out,alias,'dir')
      assert.match(run('--input',input,'--previous',out,'--output',join(alias,'nested')).stderr,/outside the previously verified/)
    }
    assert.equal(execFileSync(process.execPath,[cli,'--verify',out],{encoding:'utf8'}).trim(),
      `Verified ${rawCount} unique artworks across 25 shards.`)
    writeFileSync(join(out,'s01.json'),'[]\n')
    assert.match(run('--verify',out).stderr,/length or checksum/)
  } finally { rmSync(tmp,{recursive:true,force:true}) }
})
