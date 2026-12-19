import test from 'node:test'
import assert from 'node:assert/strict'
import {officialChannel,fetchOfficialViews} from '../src/data/pulseSources.ts'
test('Scheduled collection accepts only verified public rows without relaxing the default live collector',async()=>{
 const ids=['eznv4iznl_w','uqJ6GDJSyfY','6q8UMVXhXsE']
 const row={id:ids[0],snippet:{title:'Dream Drip Official MV',channelId:officialChannel},status:{privacyStatus:'public'},statistics:{viewCount:'43'}}
 const get=async()=>Response.json({items:[row,{...row,id:ids[1],status:{privacyStatus:'private'}}]})
 const now=new Date()
 await assert.rejects(fetchOfficialViews(ids,'fixture',now,get))
 const result=await fetchOfficialViews(ids,'fixture',now,get,true)
 assert.deepEqual(result.value.map(x=>x.id),[ids[0]])
 await assert.rejects(fetchOfficialViews(ids,'fixture',now,async()=>Response.json({items:[]}),true))
})
