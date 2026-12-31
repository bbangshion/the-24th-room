import {describe,expect,it,vi,afterEach} from 'vitest'
import {wallet} from '../../supabase/functions/objekt-wallet/index'
import {confirm184,verified184,page184,unique184,candidates184} from '../../src/features/objekt/holdings184'
import {objektAddress} from '../../src/features/live/base181'

const address='0x'+'5'.repeat(40),other='0x'+'4'.repeat(40)
const site='https://bbangshion.github.io'
const host='https://abcdefghijklmnopqrst.supabase.co'
const account={owner:address,block:77536536,total:182,at:0,como:69}
const row={id:'6846252',tokenId:'6846252',serial:174,artist:'triples',slug:'atom01-yooyeon-100z',collectionId:'Atom01 YooYeon 100Z'}
const reply=(id:number,to=address)=>({id,jsonrpc:'2.0',result:'0x'+'0'.repeat(24)+to.slice(2)})
const req=(body:unknown,origin=site)=>new Request(host+'/functions/v1/objekt-wallet',{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify(body)})
afterEach(()=>vi.unstubAllGlobals())
describe('18.4 current wallet',()=>{
 it('keeps opaque ids exact, separates duplicates, and does not invent a match for inconsistent records',()=>{
  const file={objekts:[row,row,{...row,id:'2',tokenId:'3'},{...row,id:'8',tokenId:'8',artist:'other'},{...row,id:'10',tokenId:'10',collectionId:'Wrong'}]}
  const rows=unique184(page184(file,address,true).copies)
  expect(rows).toEqual([{id:row.id,slug:row.slug,serial:174},{id:'8',slug:'other'},{id:'10'}])
  expect(unique184([...rows,{id:row.id,slug:'different'}])[0]).toEqual({id:row.id})
  expect(()=>page184({...file,address:other},address)).toThrow()
  expect(()=>page184(file,address)).toThrow()
  expect(()=>page184({...file,address,nextCursor:{id:5}},address)).toThrow()
 })
 it('does not count a transfer out, RPC error, missing or duplicated response',()=>{
  const items=['6','9','10','11'].map(id=>({id}))
  expect(verified184(account,items,[reply(2),reply(1,other),{id:4,jsonrpc:'2.0',error:{code:3}}]))
    .toEqual({held:[{id:'9'}],missed:2})
  expect(()=>verified184(account,items,[reply(1),reply(1)])).toThrow()
  expect(()=>verified184(account,items,[reply(7)])).toThrow()
 })
 it('matches 182 older tokens at one block without checking any recent history',async()=>{
  const rows=Array.from({length:182},(_,i)=>({id:String(6500000+i)}))
  const read=vi.fn(async(_url:URL,init:RequestInit)=>{
    const list=JSON.parse(String(init.body))
    expect(list.length).toBeLessThanOrEqual(20)
    for(const request of list){
      expect(request.method).toBe('eth_call')
      expect(request.params[0].to).toBe(objektAddress)
      expect(request.params[0].data).toMatch(/^0x6352211e[0-9a-f]{64}$/)
      expect(request.params[1]).toBe('0x'+account.block.toString(16))
    }
    return Response.json(list.map((x:{id:number})=>reply(x.id)).reverse())
  })
  vi.stubGlobal('fetch',read)
  const done:number[]=[]
  const result=await confirm184(account,[...rows,rows[3]],new AbortController().signal,x=>done.push(x.length))
  expect(result.confirmed).toEqual(rows)
  expect(done).toEqual([20,40,60,80,100,120,140,160,180,182])
  expect(read).toHaveBeenCalledTimes(10)
 })
 it('keeps imports and cursor lookups bound to one public address and strips extra fields',async()=>{
  const next={id:'12',receivedAt:'2026-12-09 05:01:02.000123+00'}
  const upstream=vi.fn(async(url:URL)=>{
    expect(url.origin+url.pathname).toBe('https://objekt.top/api/v1/objekts/owned-by/'+address)
    if(!url.search)return Response.json({objekts:[{...row,nickname:'not published',frontImage:'https://invalid.example'}],nextCursor:next})
    expect(url.searchParams.get('cursor[id]')).toBe(next.id)
    expect(url.searchParams.get('cursor[receivedAt]')).toBe(next.receivedAt)
    return Response.json({objekts:[{...row,id:'402',tokenId:'402'}]})
  })
  vi.stubGlobal('fetch',async(url:URL,init:RequestInit)=>{
    expect(url.pathname).toBe('/functions/v1/objekt-wallet')
    const response=await wallet(req(JSON.parse(String(init.body))),upstream as unknown as typeof fetch)
    expect(response.headers.get('access-control-allow-origin')).toBe(site)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.clone().text()).not.toMatch(/nickname|frontImage|invalid\.example/)
    return response
  })
  const result=await candidates184(host,address,new AbortController().signal)
  expect(result.map(x=>x.id)).toEqual([row.id,'402'])
  expect(upstream).toHaveBeenCalledTimes(2)
 })
 it('refuses unsupported inputs and cancels in-flight verification',async()=>{
  const read=vi.fn()
  for(const body of [{address:'0x'+'1'.repeat(64)},{address,endpoint:'invalid'},{address,nickname:'private'},{address,cursor:'bad'}]){
    expect((await wallet(req(body),read)).status).toBe(400)
  }
  expect((await wallet(req({address},'https://invalid.example'),read)).status).toBe(403)
  expect(read).not.toHaveBeenCalled()
  const ctrl=new AbortController(),onUpdate=vi.fn()
  vi.stubGlobal('fetch',async()=>{ctrl.abort();return Response.json([reply(1)])})
  await expect(confirm184(account,[row],ctrl.signal,onUpdate)).rejects.toThrow()
  expect(onUpdate).not.toHaveBeenCalled()
 })
})
