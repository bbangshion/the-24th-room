import {describe,expect,it} from 'vitest'
import type {Video} from '../../src/data/model'
import {
 catalogue,clock,cue,emptyStudio,identical,mark,normalize,points,preview,startPair,
 type Cut,type Pair,type Studio
} from '../../src/features/same/same213'

const day='2027-01-02'
const song='Baby Flower'
function stage(id:string,title=song):Cut{
 return {id,title,date:'2026-06-11',members:[],kind:'stage',official:true,
  broadcast:{show:'M Countdown',cut:'stage',song:title}}
}
const a=stage('DFx9isenQx8')
const b:Cut={...stage('bscJoTwnLQI'),date:'2026-06-10',kind:'fancam',members:['S20'],
 broadcast:{song,show:'Show Champion',cut:'focus'}}
const c=stage('Jr_9d314mAQ')
const other=stage('otherFilm01','Other'),other2=stage('otherFilm02','Other')
const pair:Pair={a:a.id,b:b.id,point:'first'}

describe('21.3 Same Part',()=>{
 it('groups by song across dates, preferring the pilot cameras and excluding unavailable, alternate or encore cuts',()=>{
  const inputs:Video[]=[
   c,{...b,alternateIds:['aliasFilm01']},stage('aliasFilm01'),b,a,
   {...a,id:'futureCut01',date:'2027-01-03'},
   {...a,id:'absentCut01',unavailable:true},
   {...a,id:'encoreCut01',broadcast:{...a.broadcast,edition:'encore'}},
   {...a,id:'manualCut01',broadcast:undefined},
   {...a,id:'bad'},stage('singleCut01','Solo')
  ]
  const {groups,videos}=catalogue(inputs,day)
  expect([...groups.keys()]).toEqual([song])
  expect(groups.get(song)?.map(v=>v.id)).toEqual([a.id,b.id,c.id])
  expect([...videos.keys()]).toEqual([a.id,b.id,c.id])
 })
 it('handles empty or single-camera data and a fallback song',()=>{
  expect(startPair(catalogue([],day),null)).toBeNull()
  expect(startPair(catalogue([a],day),a.id)).toBeNull()
  expect(startPair(catalogue([other,other2],day),a.id)).toEqual({a:other.id,b:other2.id,point:'first'})
 })
 it('prioritizes an explicit valid video, otherwise restores a validated pair or opens the pilot',()=>{
  const db=catalogue([other,other2,b,c,a],day)
  const last:Pair={...pair,b:c.id,point:'last'}
  expect(startPair(db,null)).toEqual(pair)
  expect(startPair(db,'removed',last)).toEqual(last)
  expect(startPair(db,null,last)).toEqual(last)
  expect(startPair(db,b.id,last)).toEqual({a:b.id,b:a.id,point:'first'})
  expect(startPair(db,other2.id,last)).toEqual({a:other2.id,b:other.id,point:'first'})
  expect(identical(pair,{...pair})).toBe(true)
  expect(identical(pair,last)).toBe(false)
  expect(identical(pair,{...pair,point:'last'})).toBe(false)
  expect(identical(pair,{...pair,a:b.id,b:a.id})).toBe(false)
 })
 it('does not silently convert any preview lead-in into a confirmed viewing position',()=>{
  for(const film of [a,b,c])for(const p of points){
   expect(preview(film,p)).toBeGreaterThanOrEqual(0)
   expect(cue(emptyStudio,film,p)).toBeUndefined()
  }
  expect(preview(stage('Tx8nqRHhX1c'),'first')).toBeUndefined()
  expect(preview(stage(a.id,'Other'),'first')).toBeUndefined()
 })
 it('keeps zero and fractional marks separate per video, song and section without mutating prior saves',()=>{
  const original=mark(emptyStudio,a,'intro',0)
  const both=mark(mark(original,a,'first',23.46),b,'first',32.7)
  const corrected=mark(both,a,'first',24.01)
  expect(cue(both,a,'first')).toBe(23.46)
  expect(cue(corrected,a,'first')).toBe(24.01)
  expect(cue(corrected,stage(a.id,'Other'),'first')).toBeUndefined()
  expect(corrected.marks).toHaveLength(3)
  const erased=mark(corrected,a,'first')
  expect(cue(erased,a,'first')).toBeUndefined()
  expect(cue(erased,a,'intro')).toBe(0)
  expect(cue(erased,b,'first')).toBe(32.7)
  expect(emptyStudio.marks).toEqual([])
  for(const invalid of [-1,NaN,Infinity,3600])expect(mark(erased,b,'first',invalid)).toBe(erased)
 })
 it('rejects stale, mismatched and malformed positions when restoring the private register',()=>{
  const {videos}=catalogue([a,b,other,other2],day)
  const saved={id:a.id,song,at:38.1,point:'first'}
  const bad={...pair,b:other.id}
  const disk=JSON.parse(JSON.stringify({
   last:bad,pairs:[bad,{...pair,a:b.id},{...pair,b:'deleted'},{...pair,point:'ad'},null,pair],
   marks:[saved,{...saved,song:'Other'},{...saved,id:'deleted'},{...saved,point:'ad'},
    {...saved,at:4000},{...saved,at:'18'},null]
  })) as Studio
  expect(normalize(disk,videos)).toEqual({last:undefined,pairs:[pair],marks:[saved]})
  expect(normalize(null,videos).pairs).toEqual([])
  expect(normalize({last:pair,pairs:[],marks:[]},videos).last).toEqual(pair)
 })
 it('formats whole minutes and tenths consistently without rounding to the next boundary',()=>{
  expect([0,9.31,59.99,60,184.78].map(clock)).toEqual(['00:00.0','00:09.3','00:59.9','01:00.0','03:04.7'])
 })
})
