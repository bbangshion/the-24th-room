import {retryImage} from '../../src/components/retry173'
import {describe,it,expect,vi} from 'vitest'
import {cadence,FrameClock,intervalForStreet,releaseAfter} from '../../src/features/haus/power173'
import {Quality} from '../../src/features/haus/quality'

describe('17.3 HAUS frame pacing',()=>{
 it('leaves desktop high refresh opt-in, caps touch, and responds to long sessions',()=>{
  expect(cadence(0,false,false,false,0)).toBe(60)
  expect(cadence(120,false,false,false,0)).toBe(120)
  expect(cadence(120,true,false,false,0)).toBe(60)
  expect(cadence(0,true,false,true,0)).toBe(30)
  expect(cadence(0,true,true,false,1)).toBe(30)
  expect(cadence(0,true,false,false,2)).toBe(30)
 })
 it('does not halve 60 FPS on 144 Hz or run catch-up frames after idle',()=>{
  for(const hz of [30,60,90,120,144,165]){
   for(const cap of [30,60,120]){
    const c=new FrameClock()
    let count=0
    for(let i=0;i<hz*10;i++)if(c.due(i*1000/hz,cap,i>0))count++
    expect(Math.abs(count-10*Math.min(cap,hz))).toBeLessThanOrEqual(1)
    expect(c.due(20000,cap,false)).toBe(true)
    expect(c.due(20001,cap,true)).toBe(false)
   }
  }
 })
 it('distinguishes an intentional 30 Hz limit from dropped frames',()=>{
  const a=new Quality(),b=new Quality()
  for(let i=0;i<120;i++){a.sample(1/30,30);b.sample(1/30,60)}
  expect(a.scale).toBe(1)
  expect(b.scale).toBeLessThan(1)
 })
 it('stops background street updates before releasing room resources',()=>{
  expect(intervalForStreet(0,true,false,0,true)).toBeGreaterThan(0)
  expect(intervalForStreet(2800,true,true,0,true)).toBe(0)
  expect(intervalForStreet(6000,true,false,0,true)).toBe(0)
  expect(intervalForStreet(20000,false,false,0,true)).toBe(0)
  expect([releaseAfter(true,true),releaseAfter(true,false),releaseAfter(false,false)]).toEqual([30000,60000,180000])
 })
})

it('17.3 batches image retries and waits for a visible, online tab',()=>{
 vi.useFakeTimers()
 const tab=Object.assign(new EventTarget(),{hidden:false})
 const network={onLine:true}
 const screen=Object.assign(new EventTarget(),{setTimeout:globalThis.setTimeout})
 vi.stubGlobal('navigator',network)
 vi.stubGlobal('document',tab)
 vi.stubGlobal('window',screen)
 const reset=vi.fn(),stops=Array.from({length:80},()=>retryImage(()=>reset(),0))
 try{
  expect(vi.getTimerCount()).toBe(1)
  tab.hidden=true
  tab.dispatchEvent(new Event('visibilitychange'))
  vi.advanceTimersByTime(3000)
  expect(reset).not.toHaveBeenCalled()
  network.onLine=false
  tab.hidden=false
  tab.dispatchEvent(new Event('visibilitychange'))
  expect(vi.getTimerCount()).toBe(0)
  stops.pop()!()
  network.onLine=true
  screen.dispatchEvent(new Event('online'))
  expect(reset).toHaveBeenCalledTimes(79)
  expect(vi.getTimerCount()).toBe(0)
  const final=retryImage(()=>reset(),2)
  expect(vi.getTimerCount()).toBe(0)
  final()
 }finally{
  for(const stop of stops)stop()
  vi.unstubAllGlobals()
  vi.useRealTimers()
 }
})
