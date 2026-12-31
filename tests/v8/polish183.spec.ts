import {describe,it,expect} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import {match183,names183,nick183,name183,profiles183,tokens183} from '../../src/features/objekt/account183'
import type {Objekt} from '../../src/data/model'
import {L} from '../../src/i18n/inline183'
import {H} from '../../src/features/haus/copy173'

const addr='0x'+'B'.repeat(40)
const record=(id:number,name='Divine02 ChaeWon 325Z',artist='tripleS')=>({name:name+' #'+id,attributes:[{trait_type:'Artist',value:artist}]})
describe('18.3 collection and copy',()=>{
 it('uses device names only, deduplicates aliases, rejects hashes and null addresses',()=>{
  expect(nick183(' @WAV21 ')).toBe('wav21')
  expect(name183('0x'+'1'.repeat(22))).toBe(false)
  expect(name183('시온이')).toBe(true)
  expect(profiles183([{name:'WAV21',address:addr},{name:'@Wav21',address:addr},{name:'X',address:'0x'+'0'.repeat(40)},null,{name:42}])).toEqual([{name:'WAV21',address:addr.toLowerCase()}])
 })
 it('joins confirmed tokens only to exact editions, without guessing from member names',()=>{
  const a={id:'divine02-chaewon-325z',title:'Divine02 ChaeWon 325Z'} as Objekt
  const ids=['11','12','13','14','15','16']
  const names=names183([record(11),record(12),record(13,undefined,'other'),record(14,'Different'),record(15),record(15,'Different'),record(181)],ids)
  expect(names.has('181')).toBe(false)
  expect(names.has('15')).toBe(false)
  expect(match183([a],ids,names)).toEqual({cards:[{item:a,tokens:['11','12']}],other:1,unmatched:['14','15','16']})
  expect(match183([{...a,title:'Wrong'}],['11'],names).cards).toEqual([])
  expect(names183([{name:'Divine02 ChaeWon 325Z',attributes:[]}],ids).size).toBe(0)
  const account={owner:addr,block:82000000,at:10,como:1,total:1}
  expect(tokens183({account,checked:['11','11']})).toEqual(['11'])
  expect(()=>tokens183({account,checked:['11','12']})).toThrow()
 })
 it('keeps decorative separators out of prose, action labels and inline HAUS titles',()=>{
  expect(H('입구 · 안내')).toBe('입구 안내')
  expect(L('두 장 · 1.25 COMO','two','二')).toBe('두 장 1.25 COMO')
  const paths=readdirSync('src',{recursive:true,encoding:'utf8'}).filter(p=>p.endsWith('.tsx'))
  const bad=[]
  for(const f of paths){
   const s=readFileSync('src/'+f,'utf8')
   // No visible outbound arrows or dot-separated JSX. Translation keys, saved identifiers,
   // directional controls and numeric changes are intentionally outside this rule.
   if(/↗|\}\s*·\s*\{|L\('[^'\n]*·|[^\s>] +→<\/(?:button|a)>/u.test(s))bad.push(f)
  }
  expect(bad).toEqual([])
 })
})
