import {describe,it,expect} from 'vitest'
import type {Photo} from '../../src/data/model'
import {archiveCuts,concept,combineCuts,emptyBook,decodeBook,keyFor,matching,sameCombo,parseTime,displayTime} from '../../src/features/lookbook/book214'

describe('MY Lookbook 21.4',()=>{
 it('covers 24 members with distinct keys, composes all tags and respects MY FOUR',()=>{
  expect(new Set(concept.map(c=>c.member)).size).toBe(24)
  expect(new Set(concept.map(c=>c.key)).size).toBe(72)
  const filter={member:'four',tags:['blonde','braids']}
  expect(concept.filter(c=>matching(c,filter,['S20']))).toHaveLength(3)
  expect(concept.filter(c=>matching(c,filter,['S11']))).toHaveLength(0)
  expect(sameCombo(filter,{...filter,tags:['braids','blonde']})).toBe(true)
 })
 it('preserves the existing tag and does not infer video links',()=>{
  const key=keyFor('S20',3)
  const book=emptyBook()
  book.edits[key]={tags:['#내 태그'],note:'내 기록'}
  const before={[key]:'pink'}
  expect(combineCuts(before,book,new Map()).find(c=>c.key===key)?.tags).toEqual(['#내 태그','pink'])
  expect(before[key]).toBe('pink')
  expect(decodeBook(JSON.stringify(book))).toEqual(book)
  expect(book.edits[key].scene).toBeUndefined()
 })
 it('keeps an album portrait and does not guess which member a group portrait is for',()=>{
  const photo:Photo={kind:'photo',source:'album',id:'myphoto',title:'My photo',members:['S20'],image:'sample.webp'}
  const group={...photo,id:'group',members:['S20','S12']} as Photo
  const result=archiveCuts([photo,group],[],[],['myphoto','group'],{},emptyBook())
  expect([...result.keys()]).toEqual(['S20/photo/myphoto'])
 })
 it('checks exact timestamps and blocks malformed saved data',()=>{
  expect(parseTime('01:12')).toBe(72)
  expect(parseTime(displayTime(3666))).toBe(3666)
  for(const bad of ['-1','1:60','86400',''])expect(parseTime(bad)).toBeNull()
  expect(decodeBook('oops')).toBeNull()
  const b=emptyBook()
  b.edits[keyFor('S23',2)]={tags:['braids'],note:'',scene:{video:'bscJoTwnLQI',at:-1}}
  expect(decodeBook(JSON.stringify(b))).toBeNull()
 })
})
