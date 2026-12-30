import { expect, test } from 'vitest'
import { decodeBooks, lastPage, record, schedule, shelfMask, weekFor } from '../../src/features/haus/press'
import { issueDate, issueMember, order } from '../../src/features/issues/model'
import { kstDay } from '../../src/app/dates'
import { symbolFor } from '../../src/features/issues/model'

test('KST deliveries and member previews share the existing magazine calendar',()=>{
  expect(schedule('2026-12-27')).toBe(-1)
  expect(schedule(kstDay(new Date('2027-01-03T14:59:59Z')))).toBe(0)
  expect(schedule(kstDay(new Date('2027-01-03T15:00:00Z')))).toBe(1)
  expect(weekFor(24,'S21')).toBe(24)
  expect(weekFor(24,'S21','0')).toBe(0)
  expect(weekFor(2,'S19','25')).toBe(1)
  expect(weekFor(2,'S19','0')).toBe(1)
  expect(weekFor(0,'S12')).toBe(3)
  expect(new Set(order.map(symbolFor)).size).toBe(24)
  expect(symbolFor('S21')).toBe('🍓')
  for (let i=0;i<48;i++) {
    expect(schedule(issueDate(i))).toBe(i)
    expect(issueMember(i)).toBe(order[i%24])
    expect(weekFor(i,issueMember(i))).toBe(i)
  }
})

test('unreleased copies cannot be bound, missed weeks stay available, new volumes keep the collection',()=>{
  const early=record(undefined,{opened:true,bound:true,page:lastPage,marks:[2]},false)
  expect(early).toMatchObject({page:0,opened:false,bound:false,marks:[2]})
  const read=record(early,{opened:true,bound:true,page:1},true)
  expect(read.bound).toBe(false)
  const bound=record(read,{page:lastPage,bound:true},true)
  expect(record(bound,{page:1},true).bound).toBe(true)
  const file=Object.fromEntries(Array.from({length:24},(_,i)=>[i,bound]))
  expect(shelfMask(file,22)).toBe(0x7fffff)
  expect(shelfMask({...file,24:read},24)).toBe(0xffffff)
  expect(shelfMask({24:bound},23)).toBe(0)
})
test('bad device records cannot generate spurious spines, bookmarks or oversized notes',()=>{
  expect(decodeBooks('[')).toEqual({})
  const books=decodeBooks(JSON.stringify({a:42,1:{page:28,marks:[0,0,1,-1,'3',9],bound:true,notes:{1:'x'.repeat(441),2:[3],12:'z'}}}))
  expect(books).toEqual({1:{page:0,marks:[0,1],bound:false,opened:false,notes:{1:'x'.repeat(400)}}})
})
