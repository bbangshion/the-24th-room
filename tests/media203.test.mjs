import test from 'node:test'
import assert from 'node:assert/strict'
import {stageKey,groupClips203,stageUpdates203,acknowledge203,readFollows203} from '../src/features/media/stage203.ts'

const base={date:'2026-06-20',show:'MBC',song:'Baby Flower',seen:[]}
const clip=(id,member='',overrides={})=>({
  date:base.date,id,broadcast:{show:base.show,song:base.song,cut:member?'focus':'stage'},
  members:member?[member]:[],...overrides
})
const main=clip('stage000001')
const extra=clip('extra000001','S10')
const shion=clip('shion000001','S20')
const saved=acknowledge203(base,[main])
const list=(rows,s=saved)=>stageUpdates203([s],groupClips203(rows),['S20'])[0]

test('20.3 watch full group regardless of active filters and sort, with favorites first',()=>{
  const source=[main,extra]
  const all=groupClips203(source)
  const initial=acknowledge203(base,all.get(stageKey(base)))
  assert.deepEqual(list([extra,main],initial).fresh,[])
  const row=list([extra,extra,shion,main,clip('other000001','S20',{date:'2026-06-21'})])
  assert.deepEqual(row.fresh.map(v=>v.id),[shion.id,extra.id])
  assert.deepEqual(row.fresh,list([main,shion,extra]).fresh)
})
test('20.3 reading is explicit and endures a missing listing or duplicate upload',()=>{
  assert.equal(list([]).clips.length,0)
  assert.deepEqual(list([main,shion]).fresh,[shion])
  assert.deepEqual(list([main,{...extra,unavailable:true}]).fresh,[])
  assert.deepEqual(list([{...main,id:'mirror00001',alternateIds:[main.id]}]).fresh,[])
  const read=acknowledge203(saved,[shion])
  assert.deepEqual(list([main,shion],read).fresh,[])
  assert.deepEqual(list([main,extra,shion],read).fresh,[extra])
})
test('20.3 reject damaged follows, dedupe saved rows and keep distinct songs',()=>{
  const second={...saved,song:'Dream Drip'}
  assert.deepEqual(readFollows203(null),[])
  assert.deepEqual(readFollows203([saved,null,saved,{},second,{...saved,seen:['broken']}]),[saved,second])
  assert.notEqual(stageKey(saved),stageKey(second))
})
