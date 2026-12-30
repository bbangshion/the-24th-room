import {test,expect} from 'vitest'
import {combine,mergeVolumes,emptyMonth,emptyVolume,validateVolume} from '../../src/features/issues/personalLog'
import {decodeBooks,deskNumber} from '../../src/features/haus/press'
import {parseSky} from '../../src/features/haus/seoulSky'

test('month and calendar-year totals separate the boundary and merge without double counting',()=>{
  const volume=emptyVolume()
  volume.months['2026-12']={...emptyMonth(),people:{S21:4},note:'one'}
  volume.months['2026-11']={...emptyMonth(),people:{S21:2,S12:1}}
  volume.months['2027-01']={...emptyMonth(),people:{S19:9}}
  expect(combine(mergeVolumes(volume,volume),'2026').people).toEqual({S21:6,S12:1})
  expect(combine(volume,'2026-12').note).toBe('one')
  expect(combine(volume,'2025').people).toEqual({})
  expect(()=>validateVolume({...volume,looks:{'S99/photo/unknown':'red'}})).toThrow()
  expect(()=>validateVolume({months:{'2026-11':{...emptyMonth(),people:{S21:-2}}},notes:{}})).toThrow()
})
test('reading table excludes unopened, bound and unreleased issues',()=>{
  const file=decodeBooks(JSON.stringify({0:{opened:true,touched:600},1:{opened:true,bound:true,touched:700},2:{opened:true,touched:800}}))
  expect(deskNumber(file,'2027-01-05')).toBe(0)
  expect(deskNumber(file,'2027-01-12')).toBe(2)
})
test('Seoul only uses a recent, validated weather record',()=>{
  const now=Date.now(),current={time:Math.floor(now/1000),is_day:1,temperature_2m:5,weather_code:61,precipitation:0.4}
  expect(parseSky({current},now)?.wet).toBe(true)
  expect(parseSky({current},now+3700000)).toBeUndefined()
  expect(parseSky({current:{...current,is_day:4}})).toBeUndefined()
})
