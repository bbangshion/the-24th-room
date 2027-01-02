import test from 'node:test'
import assert from 'node:assert/strict'
import {age204, schedule204} from '../src/features/live/readingAge204.ts'
const now=Date.parse('2027-01-01T16:00:00Z')
const iso=ms=>new Date(now-ms).toISOString()
const data={syncedAt:iso(7*3600000),sources:[{label:'공식 일정 · WAV ARCHIVE',status:'ok'}]}
test('20.4 reading times are independent of an HTTP refresh and vary by source',()=>{
  assert.equal(age204('mv',iso(120000),now),'delayed')
  assert.equal(age204('chain',iso(120000),now),'recent')
  assert.equal(age204('chart',iso(180000),now),'delayed')
  assert.equal(age204('schedule',iso(180000),now),'recent')
  assert.equal(schedule204(data,'live',now).state,'delayed')
})
test('20.4 missing, invalid and future timestamps cannot certify freshness',()=>{
  for(const input of [undefined,'invalid',iso(-1)])assert.equal(age204('mv',input,now),'unknown')
  assert.equal(schedule204({...data,sources:[]},'live',now).state,'unknown')
  assert.equal(schedule204(data,'fallback',now).state,'unknown')
})
test('20.4 a schedule kept by the collector has no inferred observation time',()=>{
  const held={...data,syncedAt:iso(0),sources:[{label:'공식 일정',status:'retained'}]}
  assert.deepEqual(schedule204(held,'live',now),{at:undefined,state:'retained'})
  assert.deepEqual(schedule204(data,'retained',now),{at:data.syncedAt,state:'retained'})
})
