import {describe,expect,it} from 'vitest'
import {mvCues201} from '../../src/data/mvCues201'
import {archiveMVIds} from '../../src/data/pulseSources'
import {guide201,align201} from '../../src/features/media/sync201'
import {bits,distribution} from '../../src/features/media/mvParts197'
import {breakdown} from '../../src/features/media/partAnalysis199'
import {stage200} from '../../src/features/media/partCheck200'
import type {Anchor} from '../../src/features/media/partTiming198'

describe('21.5 edition-specific timing',()=>{
  it('keeps both singers when either shared start is confirmed or nudged',()=>{
    let shared=0
    for(const [id,{at,duration}] of Object.entries(mvCues201)){
      const g=guide201(id)!
      for(let i=1;i<g.order.length;i++){
        if(at[i]!==at[i-1])continue
        shared++
        const singers=bits([...g.order[i-1],...g.order[i]])
        for(const selected of [i-1,i])for(const shift of [-50,0,50]){
          const mark=at[i]+shift
          const points:Anchor[]=[[selected,mark]]
          const {source,live}=align201(id,g,duration,points)
          expect(source.map(c=>c[0])).toEqual(at.map((a,j)=>j===i-1||j===i?mark:a))
          expect(distribution(live,mark).mask).toBe(singers)
          expect(distribution(live,at[i+1]-1).mask).toBe(singers)
          expect(points).toEqual([[selected,mark]])
          expect(live.every(([t],k)=>!k||t>live[k-1][0])).toBe(true)
        }
        const a=at[i]-50,b=at[i]+50
        const split=align201(id,g,duration,[[i-1,a],[i,b]])
        expect(distribution(split.live,a).mask).toBe(bits(g.order[i-1]))
        expect(distribution(split.live,b).mask).toBe(bits(g.order[i]))
      }
    }
    expect(shared).toBe(5)
  })

  it('honours both local marks during a conflicting global shift and does not split the shared pair',()=>{
    const id='uqJ6GDJSyfY',g=guide201(id)!,{at,duration}=mvCues201[id]
    const points:Anchor[]=[[2,at[3]+3000],[36,at[36]-50]]
    const {source,live}=align201(id,g,duration,points,[],150)
    for(const [i,ms] of points)expect(source[i][0]).toBe(ms)
    expect(distribution(live,at[36]-50).mask).toBe(bits([...g.order[35],...g.order[36]]))
    expect(live.every(([ms],i)=>!i||ms>live[i-1][0])).toBe(true)
  })

  it('does not replace an incompatible edit with a whole-video estimate',()=>{
    const id='6q8UMVXhXsE',g=guide201(id)!,{duration}=mvCues201[id]
    expect(align201(id,g,duration).linked).toBe(true)
    expect(align201('QYJROwbyeHQ',g,duration).live).toEqual([])
    expect(align201(id,g,duration+1101).live).toEqual([])
    expect(align201(id,g,duration-1101).source).toEqual([])
    expect(align201(id,{order:g.order.slice(1),weights:g.weights.slice(1)},duration).source).toEqual([])
  })

  it('keeps each known silent interval empty and all member totals consistent through the full fine adjustment range',()=>{
    let credits=0,pauses=0,available=0
    for(const id of archiveMVIds){
      const guide=guide201(id)
      if(!guide){expect(stage200(id)).toBe('pending');continue}
      const {gaps,duration}=mvCues201[id]
      expect(stage200(id)).toBe('preview')
      credits+=guide.order.length
      pauses+=gaps.length
      available++
      for(const fine of [-3000,-50,0,50,3000]){
        const {live,offset}=align201(id,guide,duration,[],[],fine)
        expect(live.every(([t],i)=>t>=0&&t<=duration&&(!i||t>live[i-1][0]))).toBe(true)
        for(const [left,right] of gaps){
          const start=distribution(live,left+offset)
          expect(start.mask).toBe(0)
          expect(distribution(live,right+offset).total).toEqual(start.total)
        }
        const elapsed=breakdown(live,duration)
        const final=distribution(live,duration)
        expect(final.mask).toBe(0)
        expect(elapsed.totals.reduce((a,b)=>a+b,0)).toBe(duration)
        expect(final.total.slice(1)).toEqual(elapsed.time.slice(1))
        expect(final.sum).toBe(elapsed.time.slice(1).reduce((a,b)=>a+b,0))
      }
    }
    expect([archiveMVIds.length,available,credits,pauses]).toEqual([20,19,783,5])
  })
})
