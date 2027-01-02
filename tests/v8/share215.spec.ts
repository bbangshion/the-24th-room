import {describe,it,expect} from 'vitest'
import {mvCues201} from '../../src/data/mvCues201'
import {bits,distribution,type Cut} from '../../src/features/media/mvParts197'
import {guide201,align201,duration201} from '../../src/features/media/sync201'
import {shares215} from '../../src/features/media/share215'

describe('21.5 whole-song shares',()=>{
 it('counts the time of each duet partner and excludes group and silence',()=>{
  const cuts:Cut[]=[[500,bits([1,2]),1],[1500,bits([2]),2],[2500,1,3],[3000,0,4]]
  const result=shares215(cuts,4000)!
  expect(result.group).toBe(500)
  expect(result.sum).toBe(3000)
  expect(result.singers.map(s=>[s.n,s.ms,s.units])).toEqual([[2,2000,667],[1,1000,333]])
 })
 it('retains exact milliseconds and assigns the remaining tenth deterministically',()=>{
  const result=shares215([[0,bits([20,23,12]),1],[1001,0,2]],1001)!
  expect(result.singers.map(s=>[s.n,s.ms,s.units])).toEqual([[12,1001,334],[20,1001,333],[23,1001,333]])
 })
 it('leaves a blank sheet for incomplete, out of range or unnamed recordings',()=>{
  const samples:Cut[][]=[[],[[10,2,1]],[[50,2,1],[1001,0,2]],[[50,1,1],[90,0,2]],
   [[80,2,1],[80,4,2],[90,0,3]],[[1.5,2,1],[40,0,2]],[[0,2**25,1],[50,0,2]]]
  for(const rows of samples)expect(shares215(rows,1000)).toBeNull()
  expect(shares215([[0,2,1],[40,0,2]],NaN)).toBeNull()
 })
 it('matches the end position, to the millisecond, for all timed editions',()=>{
  expect(Object.keys(mvCues201)).toHaveLength(19)
  for(const id of Object.keys(mvCues201)){
   const duration=duration201(id)!
   const {live}=align201(id,guide201(id),duration)
   const snapshot=JSON.stringify(live)
   const result=shares215(live,duration)!
   const end=distribution(live,duration)
   expect(result.singers.reduce((s,x)=>s+x.units,0)).toBe(1000)
   expect(result.singers.reduce((s,x)=>s+x.ms,0)).toBe(end.sum)
   for(const {n,ms,units} of result.singers){
    expect(ms).toBe(end.total[n])
    expect(Math.abs(units-1000*ms/end.sum)).toBeLessThan(1)
   }
   expect(JSON.stringify(live)).toBe(snapshot)
  }
 })
})
