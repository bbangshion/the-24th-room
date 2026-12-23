import test from 'node:test'
import assert from 'node:assert/strict'
import {owners,includeSecretBase,uploads} from '../scripts/lib/secretBase.mjs'
import core from '../src/data/core.json' with {type:'json'}
import {channel} from '../content/curation.mjs'
test('SecretBase: all members, season and re-sync',()=>{
 const items=includeSecretBase([],core.members,'2026-12-23')
 assert.equal(new Set(items.flatMap(x=>x.members)).size,24)
 assert.equal(includeSecretBase(items,core.members,'2026-12-23').length,items.length)
 assert.deepEqual(owners('S22 S20 시온 | SecretBase season2',core.members),['S20','S22'])
 assert.deepEqual(owners('SecretBase Sullin 설린',core.members),['S22'])
})
test('official uploads only with pagination and offline mode',async()=>{
 let n=0
 const result=await uploads('test',async()=>({ok:true,json:async()=>({nextPageToken:n++?'':'two',items:[{snippet:{videoOwnerChannelId:n===1?channel:'other',title:'S12 SecretBase season2'},status:{privacyStatus:'public'},contentDetails:{videoId:'abcdefghijk',videoPublishedAt:'2026-12-22T21:00:00Z'}}]})}))
 assert.equal(n,2);assert.equal(result.length,1);assert.equal(result[0].date,'2026-12-23')
 assert.deepEqual(await uploads(''),[])
})
