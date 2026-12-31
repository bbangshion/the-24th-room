import {it,expect} from 'vitest'
import {parse18,merge18} from '../../src/features/issues/keeps18'
import {sumTime,parseTime} from '../../src/features/issues/meter18'
import {link17} from '../../src/features/desktop/model17'
import {original} from '../../src/features/haus/furnishing'
const camera={key:'one',ids:['dNOghipqkqE','-ZuZklX6q78'],title:'private note',main:'-ZuZklX6q78',name:'show',at:48,offsets:[-1.2,0]}
it('keeps corrections per saved scene, excludes the note from the replay link',()=>{
 const url=new URLSearchParams(link17(camera).split('?')[1])
 expect(url.get('sync')).toBe('-1.2,0')
 expect(url.get('video')).toBe(camera.main)
 expect(url.get('at')).toBe('48')
 expect(decodeURIComponent(url.toString())).not.toContain('private')
 expect(()=>parse18({cues:[{...camera,offsets:[-1.2,Infinity]}]})).toThrow()
 expect(()=>parse18({cues:[{...camera,main:'bad'}]})).toThrow()
})
it('preserves saved arrangement, seats, ticket history and device-only letter when merging the same backup twice',()=>{
 const old=parse18({decor:original(),prints:['a','b'],albums:['lit-pop'],cues:[camera],frame:'replay:one',tour:['S12','S19','S20','S21'],
 view:{name:'B2 · 171',tone:'amber',x:.12,y:.1,zoom:1.35,cinema:false,dim:false},
 capsule:{day:'2027-06-13',text:'private',stage:'replay:one'},items:[{id:'A',name:'photo',date:'2026-12-01',member:'S12',kind:'signed',concert:'Seoul'}]})
 expect(merge18(merge18(old,old),old)).toEqual(old)
 expect(merge18(old,{})).toEqual(old)
 expect(()=>parse18({prints:Array.from({length:25},(_,n)=>String(n))})).toThrow()
 expect(()=>parse18({lamps:{power:-1,kelvin:5000}})).toThrow()
 expect(()=>parse18({tour:['S25']})).toThrow()
 expect(()=>parse18({capsule:{day:'2027-02-29',text:'',stage:''}})).toThrow()
 const broken=original();broken.layout.desk.x=99
 expect(()=>parse18({decor:broken})).toThrow()
})
it('keeps periods without data separate from measured silence',()=>{
 const time=parseTime({'2026-12':{haus:62000,song:0,video:60000},'2027-01':{haus:20,song:20,video:0}})
 expect(sumTime(time,'2026')).toEqual({haus:62000,song:0,video:60000})
 expect(sumTime(time,'2026-11')).toBeUndefined()
 expect(merge18({time},{time}).time).toEqual(time)
 expect(()=>parseTime({'2026-00':{song:0,video:0,haus:0}})).toThrow()
 expect(()=>parseTime({'2026-01':{song:-1,video:0,haus:0}})).toThrow()
})
