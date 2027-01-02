import {expect,test} from 'vitest'
import {fourArchive,withAtLeast,personalPhotos,readPriorities} from '../../src/features/brief/fourArchive212'
import type {Video,Photo,MemberId} from '../../src/data/model'

const four:MemberId[]=['S23','S20','S12','S10']
const now='2027-01-02T12:00'
const v=(id:string,patch:Partial<Video>={}):Video=>({id,title:id,kind:'signal',official:true,members:four.slice(0,2),date:'2026-12-08',memberBasis:'episode',...patch})

test('MY FOUR excludes ambiguous casts, title credits, pre-reveal and future material',()=>{
 const candidates=[
  v('ok'),v('also',{memberBasis:undefined}),v('only',{members:['S23'],tagged:['S20']}),
  v('removed',{unavailable:true}),v('mention',{memberBasis:'title'}),v('roster',{descriptionState:'roster'}),
  v('group',{members:Array.from({length:24},(_,i)=>('S'+String(i+1).padStart(2,'0')) as MemberId)}),
  v('future',{date:'2027-02-01'}),v('soon',{date:'2027-01-02',published:'2027-01-02T04:01:00Z'}),
  v('before',{date:'2022-06-17'}),v('dup',{members:['S23','S23']}),v('late',{date:'2027-01-02',published:'2027-01-02T03:00:00Z'}),
 ]
 const result=fourArchive(candidates,four,now)
 expect(result.shared.map(row=>row.video.id)).toEqual(['late','ok'])
 expect(result.all.some(row=>row.video.id==='only')).toBe(true)
 expect(result.all.some(row=>row.video.id==='mention')).toBe(false)
})

test('six pairs share a single chronological catalogue with counts for the selected threshold',()=>{
 const result=fourArchive([v('A',{alternateIds:['legacy']}),v('legacy'),v('A'),v('B',{members:four.slice(1),date:'2025-02-01'}),v('C',{members:four,date:'2026-12-21'})],four,now)
 expect(result.shared.map(row=>row.video.id)).toEqual(['C','A','B'])
 expect(result.pairs).toHaveLength(6)
 expect(result.pairs[0].rows.map(row=>row.video.id)).toEqual(['C','A'])
 expect(withAtLeast(result,3).shared).toHaveLength(2)
 expect(withAtLeast(result,3).pairs[0].rows).toHaveLength(1)
 expect(withAtLeast(result,4).pairs.every(p=>p.rows.length===1)).toBe(true)
 expect(fourArchive([v('A')],['S23','S23'],now).shared).toHaveLength(0)
})

test('personal photographs keep one available solo picture per original and validate preferences',()=>{
 const shot=(id:string,patch:Partial<Photo>={}):Photo=>({id,title:id,kind:'photo',image:id+'.webp',source:id,members:['S20'],date:'2026-06-21',...patch})
 const photos=[shot('one'),shot('alt',{sameAs:'one'}),shot('rep',{image:'one.webp'}),shot('future',{date:'2027-12-12'}),shot('new',{date:'2026-12-24'}),shot('group',{members:four}),shot('missing',{unavailable:true})]
 expect(personalPhotos(photos,'S20','2027-01-02').map(row=>row.id)).toEqual(['new','one'])
 expect(readPriorities({S20:'parts',S24:'none',S19:'photo',S99:'all'})).toEqual({S20:'parts',S19:'photo'})
 expect(readPriorities(null)).toEqual({})
})
