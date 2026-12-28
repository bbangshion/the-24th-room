import {it,expect} from 'vitest'
import {fromFeed} from '../../src/data/feedValidation'
import {empty,initial,pureMedia,result,type Moment} from '../../src/features/records/timeline'
const video={id:'abcdefghijk',title:'tripleS 100%',official:true,kind:'official' as const,members:[]}
const photo={id:'p',title:'사진',kind:'photo' as const,source:'https://example.org/',image:'https://example.org/photo.jpg',members:[]}
it('the pure filter tolerates literal percentages and omits IG, unavailable and linked duplicates',()=>{
 const data:Moment[]=[video,photo,{...photo,id:'p2',sameAs:'p'},{...photo,id:'p3',collection:'instagram'},
   {...photo,id:'p4',source:'https://example.org/%49nstagram'},{...photo,id:'p5',unavailable:true},
   {...photo,id:'p6',image:undefined}]
 expect(pureMedia(video)).toBe(true)
 const rows=data.map(item=>({item,words:'',looks:[]}))
 expect(result(rows,initial(new URLSearchParams('pure=1')),[]).map(x=>x.id)).toEqual([video.id,photo.id])
 expect(result(rows,empty,[])).toHaveLength(6)
})
it('versioned episode links and unique member rosters survive, unsafe references do not',()=>{
 const check=(patch:object)=>fromFeed('videos',{schema:1,items:[{...video,...patch}]})
 for(const suffix of ['SIGNAL_35','SSSIGNAL_10','SIGNAL_WEEKLY_23'])
  expect(()=>check({memberBasis:'episode',evidence:'https://triples.fandom.com/wiki/'+suffix})).not.toThrow()
 for(const bad of [{tagged:['S24','S24']},{tagged:['S09','S25']},{tagged:['<a>']},{members:['S01','S01']},
  {memberBasis:'episode',evidence:'https://attacker.example/wiki/SIGNAL_123'},{memberBasis:'invented'}])
  expect(()=>check(bad)).toThrow()
})
