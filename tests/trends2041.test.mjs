import test from 'node:test'
import assert from 'node:assert/strict'
import {combine,hour,minute,pace,projection,trend2041,livePace2041} from '../src/features/pulse15/metrics.ts'

const now=Date.parse('2027-01-02T00:00:00.000Z')
const at=ago=>new Date(now-ago*minute).toISOString()
const row=(ago,views=999900-ago*60)=>({id:'uqJ6GDJSyfY',title:'tripleS Andless Official MV',views,at:at(ago)})
const fresh=items=>pace(items,at(0),true)

test('20.4.1 an interrupted minute feed cannot borrow growth from the previous hour',()=>{
 for(const list of [[row(60),row(0)],[row(60),row(30),row(0)],[row(60),row(55),row(11),row(0)],[row(11),row(0)]]){
  const stats=fresh(list)
  assert.equal(stats.interruption,'gap')
  assert.equal(stats.rate,null)
  assert.equal(stats.eta,null)
  assert.equal(stats.comparison,null)
  assert.equal(projection(stats,now+12000),null)
 }
 const restart=fresh([row(150),row(1),row(0)])
 assert.equal(restart.rate,3600)
 assert.equal(projection(restart,now+12000),null)
 assert.equal(restart.eta,null)
})
test('20.4.1 correction and gap each start a new path with the previous reading retained',()=>{
 const list=combine([row(60),row(55),row(10,999999),row(5,999100),row(0)],now)
 const trend=trend2041(list)
 assert.deepEqual(trend.runs.map(r=>r.length),[2,1,2])
 assert.deepEqual(trend.runs.flat(),list)
 assert.equal(trend.gaps[0].before.at,at(55))
 assert.equal(trend.gaps[0].after.at,at(10))
 assert.deepEqual(trend.corrections,[{before:row(10,999999),after:row(5,999100)}])
 const stats=fresh(list)
 assert.equal(stats.interruption,'correction')
 assert.equal(stats.rate,null)
 assert.equal(stats.eta,null)
 assert.equal(projection(stats,now+12000),null)
})
test('20.4.1 resumes after clean five-minute history and gates speed by the individual reading',()=>{
 const clean=Array.from({length:13},(_,i)=>row(60-i*5))
 const stats=fresh([row(140,999999),...clean])
 assert.equal(stats.rate,3600)
 assert.equal(stats.eta,now+100000)
 assert.equal(projection(stats,now+3500),999903)
 assert.equal(livePace2041(stats,now+3500).rate,3600)
 assert.equal(livePace2041(stats,now+100000).eta,null)
 for(const t of [now-1,now+2*minute,now+hour]){
  const display=livePace2041(stats,t)
  assert.equal(display.rate,null)
  assert.equal(display.comparison,null)
  assert.equal(display.eta,null)
  assert.equal(projection(stats,t),null)
 }
})
test('20.4.1 no day comparison if yesterday has a sampling gap',()=>{
 const clean=Array.from({length:13},(_,i)=>row(60-i*5))
 const old=Array.from({length:13},(_,i)=>row(25*60-i*5))
 assert.equal(fresh([...old,...clean]).comparison,0)
 old.splice(5,1)
 assert.equal(fresh([...old,...clean]).comparison,null)
 assert.equal(trend2041([row(7.5),row(0)]).gaps.length,0)
 assert.equal(trend2041([row(8),row(0)]).gaps.length,1)
})
