import {expect,it} from 'vitest'
import {readCabinet,mergeShelf} from '../../src/features/issues/cabinet164'
import {printPdf} from '../../src/features/issues/printPdf'

it('16.4 restores edits per member and keeps bound copies in older backups',()=>{
  const entry={title:'Pink',page:15,touched:28,opened:true,bound:false,order:['a','b']}
  const key='2026-12.S21'
  const older=readCabinet({[key]:{...entry,page:0,touched:1,bound:true}})
  const result=mergeShelf(older,readCabinet({[key]:entry}))
  expect(result[key]).toEqual({...entry,bound:true})
  for(const row of [{page:16},{page:-1},{order:['a','a']},{order:['https://example.org']},{title:'x'.repeat(37)}]){
    expect(()=>readCabinet({[key]:{...entry,...row}})).toThrow()
  }
  expect(()=>readCabinet({'2026-13.S25':entry})).toThrow()
})
it('16.4 prints the right trim and byte offsets for an entire volume',async()=>{
  const data=await printPdf(Array.from({length:16},()=>new Blob(['jpeg'],{type:'image/jpeg'}))).arrayBuffer()
  const txt=new TextDecoder('latin1').decode(data)
  expect(txt.match(/\/MediaBox \[0 0 576 720\]/g)?.length).toBe(16)
  const start=+txt.split('startxref\n')[1].split('\n')[0]
  expect(txt.slice(start,start+4)).toBe('xref')
  const xref=txt.slice(start).split('\n').slice(3,53)
  xref.forEach((row,i)=>expect(txt.slice(+row.slice(0,10)).startsWith(i+1+' 0 obj\n')).toBe(true))
})
