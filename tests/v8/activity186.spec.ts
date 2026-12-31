import {describe,it,expect} from 'vitest'
import type {Activity,Video} from '../../src/data/model'
import {kstMinute,started,recent186,onThisDay186,upcoming186} from '../../src/features/archive/activity186'

const date='2026-12-31', before=date+'T20:49', after=date+'T20:50'
const show:Activity={date,id:'mbc',type:'broadcast',title:'MBC',members:[],time:'20:50',status:'announced',source:'https://www.imbc.com/'}
const clip:Video={date,id:'qyDSwAdCwDY',title:'OOTD',kind:'official',members:[],official:true,channel:'tripleS official',published:'2026-12-31T09:00:01Z'}

describe('18.6 recent activity',()=>{
  it('moves a scheduled broadcast as it starts in Seoul and keeps the daily clip',()=>{
    expect(kstMinute(Date.parse('2026-12-31T11:50Z'))).toBe(after)
    expect(kstMinute(Date.parse('2026-12-31T15:00Z'))).toBe('2027-01-01T00:00')
    expect(upcoming186([show],before)).toEqual([show])
    expect(recent186([show],[clip],before).map(x=>x.id)).toEqual(['clips-'+date])
    expect(upcoming186([show],after)).toEqual([])
    expect(recent186([show],[clip],after).map(x=>x.id)).toEqual(['mbc','clips-'+date])
  })
  it('respects local event dates, date-only notices and missing broadcast times',()=>{
    expect(started({...show,localDate:true},after)).toBe(false)
    expect(started({...show,time:undefined,status:'confirmed'},after)).toBe(false)
    expect(started({...show,time:undefined,type:'notice',status:'confirmed'},after)).toBe(true)
    expect(started({...show,time:undefined},'2027-01-01T00:00')).toBe(true)
  })
  it('drops cancelled or postponed notices, film inferences and duplicated sources',()=>{
    const cancelled:Activity={...show,status:'cancelled'}
    const postponed:Activity={...show,id:'later',status:'postponed'}
    expect(upcoming186([cancelled,postponed],before)).toEqual([])
    expect(recent186([show,cancelled,postponed,{...show,id:'fs-film-0'}],[],after)).toEqual([])
    const videoEvent={...show,source:'https://www.youtube.com/watch?v='+clip.id}
    expect(recent186([videoEvent,{...show,title:'ＭＢＣ  ',id:'copy'}],[clip],after)).toEqual([videoEvent])
  })
  it('accepts only released videos from the group and represents each upload day once',()=>{
    const signal:Video={...clip,id:'signal',kind:'signal',published:date+'T08:00Z'}
    const unavailable=[{...clip,channel:'Another artist'},{...clip,unavailable:true},{...clip,official:false},{...clip,published:date+'T12:00Z'}]
    expect(recent186([],unavailable,before)).toEqual([])
    expect(recent186([],[...unavailable,clip,signal],before)).toEqual([{date,id:'clips-'+date,time:'17:00',video:signal}])
  })
  it('uses past years only when showing this day',()=>{
    const rows=onThisDay186([show,{...show,date:'2024-12-31',id:'past'}],[clip,{...clip,date:'2025-12-31',published:undefined}],after)
    expect(rows.map(x=>x.date)).toEqual(['2025-12-31','2024-12-31'])
  })
})
