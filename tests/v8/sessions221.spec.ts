import {describe,expect,it} from 'vitest'
import {members} from '../../src/data/catalog'
import type {MemberId} from '../../src/data/model'
import {
  absorb221,alertMember221,emptyLive,maxAge,readNotes221,sample221,state221,
  type LiveState221
} from '../../src/features/desk221/sessions221'

const now=Date.parse('2027-03-02T12:00:00Z')
const day=86_400_000
const all=members.map(m=>m.id)
const feed=(ms=0)=>({
  version:1,group:'tripleS',complete:true,
  checkedAt:new Date(now+ms).toISOString(),members:['S01']
})
const observe=(prev:LiveState221,ms:number,...ids:MemberId[])=>absorb221(prev,{at:now+ms,ids})
const first=()=>observe(emptyLive(),0,'S01')
function status(state:LiveState221,id:MemberId,at=state.at){
  const row=state.rows.find(x=>x.id===id)
  expect(row).toBeDefined()
  return state221(row!,state,at)
}

describe('Complete tripleS session readings',()=>{
  it('accepts explicit empty lists and all 24 members, preserving the observation time',()=>{
    expect(sample221({...feed(),members:[]},now)).toEqual({at:now,ids:[]})
    expect(sample221({...feed(),members:all},now)).toEqual({at:now,ids:all})
    expect(sample221({...feed(),checkedAt:'2027-03-02T12:00:00.123456Z'},now)).toEqual({at:now+123,ids:['S01']})
  })

  it('rejects incomplete data, duplicate or unknown identities and invalid timestamps',()=>{
    const invalid=[
      null,'offline',{}, {...feed(),group:'other'}, {...feed(),version:2}, {...feed(),complete:false},
      {...feed(),members:null}, {...feed(),members:['S01','S01']}, {...feed(),members:['S01','S25']},
      {...feed(),members:['S1']}, {...feed(),members:[...all,'S01']},
      {...feed(),checkedAt:'2027-02-30T12:00:00Z'}, {...feed(),checkedAt:'2027-03-02T12:00:00'},
      {...feed(),checkedAt:'not a date'}
    ]
    for(const input of invalid)expect(sample221(input,now)).toBeNull()
  })

  it('applies the freshness and five-second clock skew limits at intake and display',()=>{
    expect(maxAge).toBe(100_000)
    expect(sample221(feed(-maxAge),now)?.at).toBe(now-maxAge)
    expect(sample221(feed(-maxAge-1),now)).toBeNull()
    expect(sample221(feed(5000),now)?.at).toBe(now+5000)
    expect(sample221(feed(5001),now)).toBeNull()
    const s=first()
    expect(status(s,'S01',now-5000)).toBe('live')
    expect(status(s,'S01',now-5001)).toBe('unknown')
    expect(status(s,'S01',now+maxAge)).toBe('live')
    expect(status(s,'S01',now+maxAge+1)).toBe('unknown')
  })
})

describe('Session changes are tracked per member',()=>{
  it('needs separate missing readings at least 30 seconds apart for an estimated end',()=>{
    const absent=observe(first(),10_000)
    expect(status(absent,'S01')).toBe('pending')
    expect(observe(absent,10_000)).toBe(absent)
    const early=observe(absent,39_999)
    expect(status(early,'S01')).toBe('pending')
    expect(early.rows[0].miss).toBe(now+10_000)
    const ended=observe(early,40_000)
    expect(status(ended,'S01')).toBe('ended')
    expect(ended.rows[0].ended).toBe(now+40_000)
    expect(observe(ended,75_000).rows[0].ended).toBe(now+40_000)
  })

  it('discards an interrupted absence after errors or out-of-order samples',()=>{
    const pending=observe(first(),10_000)
    for(const interrupted of [absorb221(pending,null),observe(pending,9000,'S20')]){
      expect(interrupted.at).toBe(pending.at)
      expect(interrupted.rows.map(x=>x.id)).toEqual(['S01'])
      expect(interrupted.rows[0].miss).toBeUndefined()
      expect(status(interrupted,'S01')).toBe('unknown')
      expect(observe(interrupted,10_000)).toBe(interrupted)
      const resumed=observe(interrupted,45_000)
      expect(status(resumed,'S01')).toBe('pending')
      expect(status(observe(resumed,75_000),'S01')).toBe('ended')
    }
  })

  it('does not bridge a stale polling gap and expires old history after 24 hours',()=>{
    const pending=observe(first(),10_000)
    const resumed=observe(pending,10_000+maxAge+1)
    expect(status(resumed,'S01')).toBe('pending')
    expect(resumed.rows[0].miss).toBe(resumed.at)
    expect(observe(resumed,day+1).rows).toEqual([])
  })

  it('lets a member return while independently tracking other participants',()=>{
    const both=observe(emptyLive(),0,'S01','S20')
    const changed=observe(both,20_000,'S20','S23')
    expect(status(changed,'S01')).toBe('pending')
    expect(status(changed,'S20')).toBe('live')
    expect(status(changed,'S23')).toBe('live')
    const later=observe(changed,50_000,'S23')
    expect(status(later,'S01')).toBe('ended')
    expect(status(later,'S20')).toBe('pending')
    const back=observe(later,60_000,'S01','S20','S23')
    expect(back.rows).toEqual(['S01','S20','S23'].map(id=>({id,seen:now+60_000})))
    for(const id of back.rows.map(x=>x.id))expect(status(back,id)).toBe('live')
  })
})

describe('Captured alerts and private history',()=>{
  it('extracts the exact member from the captured notification with or without its prefix',()=>{
    const alert='SeoYeon이 WAV 여러분을 기다리고 있어요 💗'
    expect(alertMember221(alert)).toBe('S01')
    expect(alertMember221('Cosmo Live: tripleS '+alert)).toBe('S01')
    expect(alertMember221('서아가 WAV 여러분을 기다리고 있어요')).toBe('S23')
    for(const text of ['Someone이 WAV 여러분을 기다리고 있어요 💗','SeoYeon','Forwarded '+alert,alert+' https://example.com']){
      expect(alertMember221(text)).toBeUndefined()
    }
  })

  it('keeps only one valid entry per member, strips extra fields and rejects stale or future times',()=>{
    const read=(value:unknown)=>readNotes221(JSON.stringify(value),now)
    const valid={id:'S01',at:now,kind:'alert'}
    const edge={id:'S20',at:now-day+1,kind:'closed'}
    expect(read([{...valid,text:'private'}, {...valid,at:now-1,kind:'observed'},edge,
      {...valid,id:'S23',at:now-day}, {...valid,id:'S24',at:now+1}, {...valid,id:'S12',at:now-0.5},
      {...valid,id:'S10',kind:'invalid'}, {...valid,id:'S00'},null])).toEqual([valid,edge])
    const allNotes=all.map(id=>({id,at:now,kind:'observed'}))
    expect(read([...allNotes,...allNotes])).toEqual(allNotes)
    for(const bad of [null,'','{','{}','false','[null,1]'])expect(readNotes221(bad,now)).toEqual([])
  })
})
