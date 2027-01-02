import {describe,it,expect} from 'vitest'
import {acknowledge,decodeInbox,reconcile,freshInbox,indexRows,type Note} from '../../src/features/brief/inbox212'

const now=Date.parse('2027-01-02T03:00:00Z')
const a:Note={kind:'photo',id:'p',date:'2027-01-01',title:'Portrait',ids:['S20'],at:0}
const b:Note={...a,kind:'video',id:'abcdefghijk'}
const c:Note={...a,kind:'objekt',id:'card1'}

describe('21.2 personal briefing',()=>{
 it('seeds each source without alerts and only accepts a complete window',()=>{
  const rows=[a,b,b,c,{...c,id:'c2',date:'2027-01-03'}]
  expect(indexRows({schema:1,rows},now)).toEqual([a,b,c])
  expect(indexRows({schema:1,rows:[a,b]},now)).toBeNull()
  expect(indexRows({schema:1,rows:[...rows,{...a,ids:['S99']}]},now)).toBeNull()
  const first=reconcile(freshInbox(),[a],now)
  const loaded=reconcile(first,[a,b,c],now)
  expect(loaded.rows.some(r=>r.unread)).toBe(false)
  expect(decodeInbox('{"schema":1,"rows":[]}')).toEqual(freshInbox())
 })
 it('persists new items, distinguishes categories and guards against stale acknowledgements',()=>{
  const first=reconcile(freshInbox(),[a,b,c],now)
  const update=[a,b,c,{...a,id:'abcdefghijk'},{...c,id:'abcdefghijk'}]
  const unread=reconcile(first,update,now+1)
  const next=reconcile(decodeInbox(JSON.stringify(unread)),update,now+2)
  const extra=next.rows.filter(r=>r.unread)
  expect(extra.map(r=>r.kind)).toEqual(['photo','objekt'])
  expect(extra[0].unread).toBe(now+1)
  const read=acknowledge(next,[extra[0]],now+3)
  const changed=reconcile(read,[{...extra[1],title:'Correction'}],now+4)
  const protectedRow=acknowledge(changed,[extra[1]],now+5).rows.find(r=>r.unread)
  expect(protectedRow?.title).toBe('Correction')
  expect(protectedRow?.change).toBe('added')
 })
 it('keeps original times until a schedule change is read',()=>{
  const entry:Note={...a,kind:'event',time:'15:30'}
  const first=reconcile(freshInbox(),[entry],now)
  const second=reconcile(first,[{...entry,time:'16:00'}],now+1)
  const moved=reconcile(second,[{...entry,time:'17:00'}],now+2)
  expect(moved.rows[0].oldWhen).toBe('2027-01-01 15:30')
  const done=acknowledge(moved,moved.rows,now+3)
  expect(done.rows[0].oldWhen).toBeUndefined()
  expect(done.rows[0].unread).toBeUndefined()
 })
 it('preserves MV deltas across partial samples, rejects stale samples and ignores midnight alone',()=>{
  const mv:Note={...b,kind:'mv',count:99,at:now-3600000}
  const first=reconcile(freshInbox(),[mv,{...mv,id:'12345678901'}],now)
  const m={...mv,date:'2027-01-02',at:now}
  const second=reconcile(first,[m],now)
  expect(second.rows[0].unread).toBeUndefined()
  const update=reconcile(second,[{...m,count:144,at:now+1}],now+1)
  const next=reconcile(update,[{...m,count:155,at:now+2}],now+2)
  const last=reconcile(next,[m],now+3)
  expect(last.rows).toHaveLength(2)
  expect(last.rows[0]).toMatchObject({prior:99,count:155,change:'updated'})
 })
 it('keeps the published order for comparison and allows a final result after live counts stop',()=>{
  const vote:Note={...a,kind:'gravity',status:'sealed'}
  const first=reconcile(freshInbox(),[vote],now)
  const ranked:Note={...vote,at:now,ranks:[['A',1],['B',2]],status:'published'}
  const update=reconcile(first,[ranked],now)
  const read=acknowledge(update,update.rows,now+1)
  const final=reconcile(read,[{...vote,status:'result',ranks:[['B',1],['A',2]],result:'B'}],now+2)
  expect(final.rows[0]).toMatchObject({before:ranked.ranks,result:'B',change:'updated'})
 })
})
