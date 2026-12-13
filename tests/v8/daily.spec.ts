import { describe,it,expect } from 'vitest'
import { dailyPlan,dailySeed,dayInSeoul,grade,levels } from '../../supabase/functions/_shared/daily'
import { units } from '../../supabase/functions/_shared/bank'
import { invite, invitation } from '../../src/features/daily/codec'
import { validAttempt } from '../../src/features/daily/session'
import { archiveEndpoint } from '../../supabase/functions/super-task/index'
const day='2026-12-13', instant=Date.parse(day+'T02:00:00Z')
const device=crypto.randomUUID()
const env=(key:string)=>({WAV_SIGNING_KEY:'test'.repeat(12),SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test'} as Record<string,string>)[key]
const post=(data:object)=>new Request('https://example.test/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
const action={day,level:'normal',device}
describe('one daily challenge',()=>{
  it('resets at Seoul midnight and rejects impossible dates',()=>{
    expect(dayInSeoul(Date.parse('2026-12-12T14:59:59.999Z'))).toBe('2026-12-12')
    expect(dayInSeoul(Date.parse('2026-12-12T15:00:00Z'))).toBe(day)
    expect(()=>dailySeed('2026-02-30','normal')).toThrow()
    expect(dailySeed(day,'normal')).not.toBe(dailySeed(day,'advanced'))
    expect(dailySeed(day,'normal')).not.toBe(dailySeed('2026-12-14','normal'))
  })
  it('repeats across clients and has unambiguous answers for a year on both levels',()=>{
    for(let i=0;i<366;i++)for(const level of levels){
      const date=dayInSeoul(instant+86400000*i), plan=dailyPlan(date,level)
      expect(plan).toEqual(dailyPlan(date,level))
      expect(plan).toHaveLength(5)
      expect(grade(plan,plan.map(q=>q.answer)).score).toBe(100)
      for(const q of plan){
        if(q.type==='number'&&level==='advanced'){
          const n=Number(q.choices[q.answer[0]].slice(1))
          expect(q.clue.map(id=>Number(id.slice(1)))).toEqual([n-1,n+1])
          expect(q.choices.some(id=>q.clue.includes(id))).toBe(false)
        }
        if(q.type==='unit'){
          const correct=q.choices.filter(id=>q.clue.every(name=>units.find(u=>u.name===name)?.ids.includes(id)))
          expect(correct).toEqual([q.choices[q.answer[0]]])
          expect(q.clue).toHaveLength(level==='advanced'?2:1)
        }else if(!('clue' in q)){
          const dates=q.answer.map(n=>q.choices[n].day)
          expect(dates).toEqual([...new Set(dates)].sort())
          expect(dates).toHaveLength(level==='advanced'?4:3)
          expect(q.choices.some(m=>m.kind===q.type)).toBe(true)
          expect(q.choices.some(m=>m.kind==='release')).toBe(true)
        }
      }
    }
  })
  it('validates ordering permutations and persisted device keys',()=>{
    const plan=dailyPlan(day,'advanced'),key=plan.map(q=>q.answer)
    expect(()=>grade(plan,[...key.slice(0,4),[0,0,2,3]])).toThrow()
    expect(()=>grade(plan,[[-1],...key.slice(1)])).toThrow()
    expect(()=>grade(plan,key.slice(1))).toThrow()
    expect(validAttempt({...action,picks:[]},day)).toBe(true)
    expect(validAttempt({...action,picks:[],device:'invalid'},day)).toBe(false)
  })
  it('round-trips URL-safe lz-string invitations and rejects trailing data',()=>{
    for(const level of levels){
      const token=invite(day,level)
      expect(invitation(new URLSearchParams(new URLSearchParams({challenge:token}).toString()).get('challenge'))).toEqual({day,level})
      expect(invitation(token+'a')).toBeUndefined()
    }
    for(const bad of ['d1-','d1-'+'a'.repeat(60),null,'v2-abc','d1-$$%$ab'])expect(invitation(bad)).toBeUndefined()
  })
  it('binds signatures to day, device and mode, never trusts a claimed score',async()=>{
    let calls=0
    const db:typeof fetch=async(_,init)=>{
      calls++
      const data=JSON.parse(String(init?.body))
      expect(data.points).toBe(100)
      expect(data.who).toMatch(/^[a-f0-9]{64}$/)
      expect(String(init?.body)).not.toContain(device)
      return Response.json({me:{score:100}})
    }
    const begin=await archiveEndpoint(post({...action,action:'start'}),env,db,instant)
    const {ticket}=await begin.json()
    const data={...action,action:'submit',ticket,nickname:'',picks:dailyPlan(day,'normal').map(q=>q.answer)}
    for(const change of [{day:'2026-12-12'},{device:crypto.randomUUID()},{level:'advanced'},{score:100},{picks:[]},{ticket:'0'.repeat(64)},{nickname:'<bad>'}]){
      const res=await archiveEndpoint(post({...data,...change}),env,db,instant)
      expect([400,403]).toContain(res.status)
    }
    expect(calls).toBe(0)
    expect((await archiveEndpoint(post(data),env,db,instant)).status).toBe(200)
    expect(calls).toBe(1)
    expect((await archiveEndpoint(post(data),env,async()=>Response.json({limited:true}),instant)).status).toBe(429)
    expect((await archiveEndpoint(post(data),env,async()=>Response.json([]),instant)).status).toBe(503)
  })
})

