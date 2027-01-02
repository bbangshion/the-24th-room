import {test} from 'node:test'
import assert from 'node:assert/strict'
import {classify2041,empty2041,history2041,scanned2041,trend2041,total2041} from '../src/features/gravity/live2041.ts'
import {aggregate181,slotMs} from '../src/features/gravity/tally181.ts'
const start=Date.parse('2027-01-01T06:20:00Z')
const iso=t=>new Date(t).toISOString()
const at=ms=>start+ms
const short={id:'cosmo-poll-307',start:iso(start),end:iso(at(300000)),choices:[]}
const rows=[{polls:[short,{...short,id:'cosmo-poll-308',end:iso(at(5000000))}]}]
test('20.4.1 concert mode separates confirmed activity, schedules, and numbers alone',()=>{
 const first=scanned2041(empty2041(),at(30000),[307,308,330,330])
 const checked=classify2041(rows,first,at(40000))
 assert.equal(checked.windows.length,1)
 assert.equal(checked.windows[0].observed,true)
 assert.deepEqual(checked.unknown,[330])
 for(const state of [{...first,paused:true},{...first,failed:true},scanned2041(first,at(20000),[310])]){
  const pending=classify2041(rows,state,at(40000))
  assert.equal(pending.delayed,true)
  assert.equal(pending.windows[0].observed,false)
  assert.deepEqual(pending.unknown,[])
 }
 assert.equal(classify2041(rows,first,at(151000)).delayed,true)
 assert.equal(classify2041(rows,first,at(300000)).windows.length,0)
})
test('20.4.1 a five-minute offline interval reports only the unscanned blocks and retires the poll',()=>{
 const first=scanned2041(empty2041(),at(30000),[307])
 const resumed=scanned2041({...first,paused:true},at(330000),[307,330])
 assert.deepEqual(resumed.gap,{from:at(30200),to:at(240200)})
 assert.equal(resumed.gap.to-resumed.gap.from,210000)
 const result=classify2041(rows,resumed,at(335000))
 assert.equal(result.windows.length,0)
 assert.deepEqual(result.unknown,[330])
 assert.deepEqual(scanned2041(resumed,at(360000),[]).gap,resumed.gap)
 assert.equal(scanned2041(first,at(120000),[]).gap,undefined)
})
test('20.4.1 clock-aligned totals survive incomplete direct reads without mixing chart bins',()=>{
 const k={id:307,start,end:at(3600000)}
 const origin=start-1200000
 const wall=aggregate181({startDate:iso(start),endDate:iso(k.end),totalVoteCount:3,totalComoCount:14,revealedVoteCount:0,
  chartData:[2,1,0].map((n,i)=>({timestamp:iso(origin+i*slotMs),voteCount:n,totalTokenAmount:[10,4,0][i]}))},k,at(900000))
 const partial={...k,at:at(902000),block:7,votes:3,revealed:0,complete:false}
 assert.equal(total2041(partial,wall),wall)
 assert.equal(total2041({...partial,votes:4},wall).votes,4)
 const chart=trend2041(wall)
 assert.equal(chart.origin,origin)
 assert.equal(chart.cut,at(900000))
 assert.equal(chart.external,true)
 assert.deepEqual(chart.rows,[{n:2,c:10},{n:1,c:4}])
 const elapsed={...partial,como:14,bars:[{n:3,c:14},{n:0,c:0}]}
 assert.equal(total2041(elapsed,wall),elapsed)
 assert.equal(trend2041(elapsed).external,false)
 assert.equal(trend2041(elapsed).rows.length,1)
 assert.equal(trend2041({...elapsed,bars:[{n:2,c:10},{n:1,c:4}]}),undefined)
 assert.equal(trend2041({...elapsed,bars:[{n:2,c:10}]}),undefined)
 assert.equal(trend2041({...elapsed,bars:[{n:3,c:14},null]}),undefined)
})
test('20.4.1 roster history ignores date-only changes and changes to other polls',()=>{
 const add={pollId:short.id,added:[{title:'ShiOn',members:['S20']}],removed:[],at:iso(start)}
 const shifted={...add,at:iso(at(10000)),added:[]}
 const other={...add,at:iso(at(20000)),pollId:'cosmo-poll-306'}
 const removed={...add,at:iso(at(30000)),added:[],removed:add.added}
 const history=[removed,other,shifted,add]
 assert.equal(history2041(shifted,history),undefined)
 assert.deepEqual(history2041(add,history),{start,next:at(30000)})
 assert.equal(history2041(removed,history).next,undefined)
})
