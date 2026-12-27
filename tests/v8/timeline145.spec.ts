import {it,expect} from 'vitest'
import {initial,result,empty,type Moment} from '../../src/features/records/timeline'
import {facets,outfit} from '../../src/features/command/scenes'
const data:Moment[]=[
 {kind:'photo',id:'first',members:['S20','S21'],source:'https://example.org/',title:'sun',date:'2026-05-06'},
 {kind:'photo',id:'other',members:['S20','S21'],source:'https://example.org/',title:'other',date:'2026-05-06',sameAs:'first'},
 {kind:'photo',id:'year',members:[],source:'https://example.org/',title:'year only',year:'2024'},
 {kind:'official',id:'xyz',members:['S20','S21','S22'],title:'unit',date:'2026-05-06',official:true}
]
const rows=data.map(item=>({item,words:item.title,looks:item.id==='first'?['pinkHair']:[]}))
const find=(params:string)=>result(rows,initial(new URLSearchParams(params)),['year','first']).map(x=>x.id)
it('pairs, groups, missing metadata, saved order and exact dates use different scopes',()=>{
 expect(find('member=S20&with=S21')).toEqual(['xyz','first'])
 expect(find('member=S20&with=S21&scope=pair')).toEqual(['first'])
 expect(find('member=S21&with=S21&look=pinkHair')).toEqual(['first'])
 expect(find('q=other')).toEqual(['other'])
 expect(find('year=2024')).toEqual(['year'])
 expect(find('date=2024-01-01')).toEqual([])
 expect(find('scope=unknown')).toEqual(['year'])
 expect(find('saved=1')).toEqual(['year','first'])
 expect(result(rows,empty,[]).length).toBe(3)
})
it('separates pink hair from a pink outfit in search',()=>{
 for(const q of ['핑크머리','pink hair','ピンク髪'])expect(facets(q,[]).tags).toEqual(['pinkHair'])
 expect(facets('핑크',[]).tags).toEqual(['pink'])
 expect(outfit('photo-1110018c2b6f641b67df12')).toContain('pinkHair')
})
