import {describe,it,expect} from 'vitest'
import {Quality} from '../../src/features/haus/quality'
import {firstCams,link17,offset17,playAt,stages17} from '../../src/features/desktop/model17'
import type {Video} from '../../src/data/model'

const cam = (num:number,cut='focus',edition='')=>({
 id:String(num).padStart(11,'0'), date:'2026-01-03', members:['S'+String(num).padStart(2,'0')],
 broadcast:{cut,edition,show:'Test show',song:'Test song'}
} as Video)

describe('17.0 replay',()=>{
 it('groups only available matching performances, prioritizes favorite close-ups and limits the grid',()=>{
  const a=cam(1,'stage'),b=cam(2,'group'),c=cam(3),d=cam(4),e=cam(5)
  const rows=stages17([c,d,b,a,e,c,cam(6,'stage','Special'),{...cam(7),unavailable:true},{...cam(8),id:'??'}])
  expect(rows).toHaveLength(2)
  const show=rows.find(v=>v.items.length===5)!.items
  expect(show.map(r=>r.id)).toEqual([a.id,b.id,c.id,d.id,e.id])
  expect(firstCams(show,'',[],['S04'])).toEqual([a.id,d.id])
  expect(firstCams(show,'',[a.id,a.id,'?',b.id,c.id,d.id,e.id],[])).toEqual([a.id,b.id,c.id,d.id])
 })
 it('limits time corrections, retains a tenth of a second and keeps cues linkable',()=>{
  expect([offset17(-140),offset17(-1.26),offset17('bad'),offset17(198)]).toEqual([-120,-1.3,0,120])
  expect(playAt(0,-1)).toBe(0)
  expect(playAt(5,-1.2)).toBe(3.8)
  const a=cam(1),b=cam(2)
  const link=link17({key:'private',title:'local',name:'show',ids:[a.id,b.id],main:b.id,at:15})
  const params=new URLSearchParams(link.split('?')[1])
  expect([params.get('video'),params.get('cams'),params.get('at')]).toEqual([b.id,a.id+','+b.id,'15'])
  expect(link).not.toContain('local')
 })
})

describe('17.0 pixel budgets',()=>{
 it('recovers static detail on 1x screens, and applies mobile limits even if a saved PC profile is ultra',()=>{
  const q=new Quality()
  for(let n=0;n<85;n++)q.sample(1/30)
  expect(q.profile(1366,768,1,false,true,false,false,'sharp').ratio).toBeLessThan(1)
  expect(q.profile(1366,768,1,false,true,false,true,'sharp').ratio).toBe(1)
  expect(q.profile(412,915,3,true,true,false,false,'ultra')).toEqual(q.profile(412,915,3,true,true,false,false))
  q.reset()
  expect(q.fps).toBe(0)
 })
 it('caps pixel count for 4K and separates the four detail presets',()=>{
  const q=new Quality()
  const pixels=(['eco','balanced','sharp','ultra'] as const).map(level=>3840*2160*q.profile(3840,2160,2,false,level!=='eco',false,false,level).ratio**2)
  expect(pixels[0]).toBeLessThan(pixels[1])
  expect(pixels[1]).toBeLessThan(pixels[2])
  expect(pixels[2]).toBeLessThan(pixels[3])
  expect(pixels[3]).toBeLessThanOrEqual(4300001)
 })
})
