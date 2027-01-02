import {describe,it,expect} from 'vitest'
import {latestStamp2204,selectStamp2204} from '../../src/components/updateClock2204'
import {kstTimestamp} from '../../src/app/dates'

const synced='2027-01-02T10:28:00Z'
const measured='2027-01-02T11:29:14.000Z'
const issued='2027-01-02T11:28:30.000Z'
const now=Date.parse('2027-01-02T11:29:45.000Z')
const future='2027-01-02T11:29:46.000Z'

describe('Desktop last updated source and measurement time',()=>{
  it('switches a 19:28 archive to a 20:29 KST reading without turning polling into an update',()=>{
    const row={mv:measured,chart:issued}
    const display=selectStamp2204(now,synced,row)
    expect(display).toEqual({at:measured,source:'mv'})
    expect(kstTimestamp(display?.at)).toBe('2027.01.02 20:29 KST')
    expect(selectStamp2204(now+600000,synced,row)).toEqual(display)
  })
  it('compares publication, track and archive stamps and restores the archive after unmount',()=>{
    expect(selectStamp2204(now,synced,{mv:synced,chart:issued})).toEqual({at:issued,source:'chart'})
    expect(selectStamp2204(now,synced,{chart:issued,track:measured})).toEqual({at:measured,source:'track'})
    expect(selectStamp2204(now,measured,{mv:issued})).toEqual({at:measured,source:'archive'})
    expect(selectStamp2204(now,synced,{})).toEqual({at:synced,source:'archive'})
  })
  it('ignores future and malformed readings without hiding the remaining valid row',()=>{
    expect(latestStamp2204(now,synced,future,measured,undefined)).toBe(measured)
    expect(selectStamp2204(now,future,{chart:future,mv:issued})).toEqual({at:issued,source:'mv'})
    expect(selectStamp2204(now,future,{chart:'2026-02-31T09:00:00Z',track:'invalid'})).toBeUndefined()
    expect(selectStamp2204(now,undefined,{})).toBeUndefined()
    expect(selectStamp2204(NaN,synced,{mv:measured})).toBeUndefined()
  })
})
