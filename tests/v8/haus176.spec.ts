import {it,expect} from 'vitest'
import {seoulSun,hm} from '../../src/features/haus/solar176'
import {fitPhoto,formats} from '../../src/features/haus/camera176'
import {destination,advance} from '../../src/features/haus/podong176'
import {bounds,radius} from '../../src/features/haus/motion'
import {emblems} from '../../src/features/haus/signature176'
import {cueAt,tone176,type StageOptions} from '../../src/features/haus/arenaSeats'

it('changes the room light across the solstices on a Seoul clock',()=>{
 const winter=seoulSun(Date.parse('2026-12-20T21:00Z')),summer=seoulSun(Date.parse('2026-06-20T21:00Z'))
 expect([hm(winter.minute),winter.light,summer.light]).toEqual(['06:00','night','dawn'])
 expect(winter.rise-summer.rise).toBeGreaterThan(125)
 expect(summer.set-winter.set).toBeGreaterThan(130)
 for(const y of [2026,2028]){
   const noon=Date.UTC(y,1,28,15)
   const {rise,set}=seoulSun(noon)
   for(const [minute,label] of [[0,'night'],[rise,'dawn'],[720,'day'],[set,'dusk'],[1380,'night']] as const)
     expect(seoulSun(noon+minute*60000).light).toBe(label)
 }
})
it('uses centered sub-frusta for portrait and desktop photos within GPU limits',()=>{
 for(const [x,y] of [[360,736],[1280,720],[320,480],[2400,952]])for(const format of formats){
   const {w,h,fullW,fullH,left,top}=fitPhoto(x,y,{format,edge:3840})
   expect(w*h).toBeLessThanOrEqual(8294400)
   expect(Math.max(w,h)).toBeLessThanOrEqual(3840)
   expect(Math.abs(fullW*y/fullH/x-1)).toBeLessThan(.001)
   expect(Math.abs(w+2*left-fullW)).toBeLessThanOrEqual(1)
   expect(Math.abs(h+2*top-fullH)).toBeLessThanOrEqual(1)
 }
 const wide=fitPhoto(390,720,{format:'16:9',edge:3840})
 expect([wide.w,wide.h]).toEqual([3840,2160])
 const mobile=fitPhoto(1536,810,{format:'4:5',edge:3840},1600)
 expect([mobile.w,mobile.h]).toEqual([1280,1600])
})
it('routes Podong around a desk without passing through it, then stops',()=>{
 const nav=bounds(5,5,[{x:0,z:0,w:1,d:1}])
 const p={x:0,z:1.66},goal={x:0,z:-1.72},route=nav.route(p,goal)
 expect(route.length).toBeGreaterThan(1)
 for(let i=0;i<500&&route.length;i++){
   advance(p,route,1/48,nav)
   expect(Math.hypot(Math.max(0,Math.abs(p.x)-.5),Math.max(0,Math.abs(p.z)-.5))).toBeGreaterThanOrEqual(radius-.0001)
 }
 expect(route).toHaveLength(0)
 expect(Math.hypot(p.x-goal.x,p.z-goal.z)).toBeLessThan(.03)
 expect(advance(p,route,.05,nav)).toBe(0)
 const nearby=destination({...goal,yaw:Math.PI,pitch:0},nav)
 expect(nav.route(goal,nearby)).toHaveLength(1)
})
it('gives each exhibition room a distinct engraved plate',()=>{
 expect(new Set(Object.values(emblems)).size).toBe(24)
})
it('disables simulated laser and pulsing cues in calm mode while preserving normal cues',()=>{
 const o={tone:'show',opened:0,media:false} as StageOptions
 expect(cueAt(o,2600).rise).toBeGreaterThan(0)
 o.tone='calm'
 expect(cueAt(o,2600).rise).toBe(0)
 expect(cueAt(o,2100).pulse).toBe(cueAt(o,2600).pulse)
 expect(tone176('unknown')).toBe('show')
})

import {cpuRatio} from '../../src/features/haus/quality'
it('keeps a separate CPU pixel budget for movement, still frames and explicit ultra mode',()=>{
 const moving=cpuRatio(1,1920,1080,'sharp',false)
 const still=cpuRatio(1,1920,1080,'sharp',true)
 expect(moving).toBeLessThan(still)
 expect(still).toBeLessThan(1)
 expect(cpuRatio(1,1920,1080,'ultra',true)).toBe(1)
 expect(cpuRatio(.8,390,644,'balanced',false)).toBe(.8)
})
