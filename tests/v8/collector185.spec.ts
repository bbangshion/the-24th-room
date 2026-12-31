import {describe,it,expect,vi,afterEach} from 'vitest'
import {wallet} from '../../supabase/functions/objekt-wallet/index'
import {lookup185,bag185,diff185,matches185,historyAt185,recent185,exported185,nickname185} from '../../src/features/objekt/collector185'
import {prices185} from '../../src/features/objekt/prices185'
import {page184,candidates184,type Copy184} from '../../src/features/objekt/holdings184'
import type {Objekt} from '../../src/data/model'

const addr='0x'+'1'.repeat(40),site='https://bbangshion.github.io',base='https://abcdefghijklmnopqrst.supabase.co'
const req=(params:object)=>new Request(base+'/functions/v1/objekt-wallet',{method:'POST',headers:{origin:site,'content-type':'application/json'},body:JSON.stringify(params)})
const signal=new AbortController().signal
const user={address:addr,nickname:'테스트WAV',profileImageUrl:'https://bad.example/img',id:3456,userProfiles:[{artistId:'tripleS',image:{thumbnail:'https://resources.cosmo.fans/images/a.webp'}}]}
const cards=['101z','102z','103z','104z'].map(s=>({id:'divine02-chaewon-'+s,title:'Divine02 ChaeWon '+s})) as Objekt[]
const row=(i:number,n:number,send=true):Copy184=>({id:String(i),slug:cards[n].id,serial:i,transferable:send})
const asMap=(rows:Copy184[])=>new Map(rows.map(x=>[x.id,x]))
afterEach(()=>vi.unstubAllGlobals())
describe('18.5 COSMO public lookup and collector tools',()=>{
 it('matches exactly and returns a single photo without the remaining search results',async()=>{
  const send=vi.fn(async(url:URL)=>{
   expect(url.pathname).toBe('/api/v1/users/search')
   expect(url.searchParams.get('query')).toBe('테스트wav')
   return Response.json({results:[{...user,nickname:'테스트wav2'},user]})
  })
  const answer=await wallet(req({nickname:'@테스트wav'}),send as unknown as typeof fetch)
  expect(await answer.json()).toEqual({profile:{nickname:user.nickname,address:addr,photo:user.userProfiles[0].image.thumbnail}})
  expect(nickname185('0x'+'7'.repeat(64))).toBe(false)
  expect(recent185(['One','one','Two','a@b.com'],'@TWO')).toEqual(['TWO','One'])
 })
 it('never guesses a prefix, sends a device label, or forwards arbitrary URLs',async()=>{
  for(const results of [[{...user,nickname:'테스트WAV2'}],[user,user]]){
   const r=await wallet(req({nickname:user.nickname}),async()=>Response.json({results}))
   expect((await r.json()).profile).toBeNull()
  }
  const fn=vi.fn()
  for(const input of [{nickname:addr},{nickname:'abc',address:addr},{nickname:'@'}, {address:addr,at:'bad'}, {address:addr,url:'https://other.local'}, {slug:'../bad',range:'7d'}])
    expect((await wallet(req(input),fn)).status).toBe(400)
  expect(fn).not.toHaveBeenCalled()
  vi.stubGlobal('fetch',async()=>Response.json({profile:{nickname:'WAV2',address:addr}}))
  await expect(lookup185(base,'WAV',signal)).rejects.toThrow()
 })
 it('uses the end of a KST day and binds the time across all pages',async()=>{
  const at=historyAt185('2026-11-30','2026-12-31')
  expect(at).toBe('2026-11-30T14:59:59.999Z')
  for(const bad of ['2026-12-31','2026-11-31','2027-01-01'])expect(()=>historyAt185(bad,'2026-12-31')).toThrow()
  const read=vi.fn(async(url:URL)=>{
   expect(url.searchParams.get('at')).toBe(at)
   return Response.json(url.searchParams.has('cursor[id]')?{objekts:[{id:'72'}]}:{objekts:[{id:'71'}],nextCursor:{id:'71',receivedAt:'2026-11-29T03:00:00Z'}})
  })
  vi.stubGlobal('fetch',async(_url:URL,init:RequestInit)=>wallet(req(JSON.parse(String(init.body))),read as unknown as typeof fetch))
  expect((await candidates184(base,addr,signal,at)).map(r=>r.id)).toEqual(['71','72'])
  vi.stubGlobal('fetch',async()=>Response.json({address:addr,objekts:[]}))
  await expect(candidates184(base,addr,signal,at)).rejects.toThrow()
 })
 it('computes copy differences even for the same edition and does not export identity',()=>{
  const a=row(1,0),b=row(2,0),c=row(3,0)
  expect(diff185([a,b],[b,c])).toEqual({added:[c],removed:[a]})
  const saved=exported185([a,b],cards,Date.now())
  expect(JSON.stringify(saved)).not.toContain(addr)
  const local=page184(saved,addr,true).copies
  expect(local.length).toBe(2)
  expect(local[0].transferable).toBeUndefined()
  expect(bag185(cards,local).cards[0].tokens).toEqual(['1','2'])
 })
 it('only suggests duplicates the other side lacks, preserving one and excluding locks',()=>{
  const a=[row(1,0),row(2,0),row(3,1),row(4,3),row(5,3)]
  const b=[row(6,2),row(7,2,false),row(8,3)]
  const pair=(lock:string[])=>matches185(bag185(cards,a),bag185(cards,b),asMap(a),asMap(b),new Set(lock),new Set(),{})
  expect(pair([]).give.map(c=>c.tokens)).toEqual([['1']])
  expect(pair(['1']).give[0].tokens).toEqual(['2'])
  expect(pair(['1','2']).give).toHaveLength(0)
  expect(pair([]).take[0].tokens).toEqual(['6'])
  expect(pair([]).shared[0].item.id).toBe(cards[3].id)
 })
 it('keeps days without prices empty and constrains price windows',()=>{
  const point={date:'2026-12-30',floorUsd:1.25,medianUsd:3,listingCount:4}
  const data={slug:'abc',range:'7d',at:'2026-12-31T04:00:00Z',current:{total:0,sellers:0,floorPrice:null,medianPrice:null},
    points:[point,{...point,date:'2026-12-01'},{...point,date:'2026-12-29',floorUsd:-1},{...point,date:'2026-12-31',listingCount:0}]}
  const result=prices185(data,'abc','7d')
  expect(result.points).toEqual([point])
  expect(result.floor).toBeNull()
  expect(()=>prices185(data,'abc','90d')).toThrow()
 })
})
