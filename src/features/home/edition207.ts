import type {Activity,Member} from '../../data/model'
import {turn} from './dailyPick'
export type Edition207={member:Member;type:'birthday'|'intro'|'rotation';years:number}

// An extra cover never consumes a turn in the 24-day cycle.
export function covers207(date:string,people:Member[]){
  const day=date.slice(5),year=Number(date.slice(0,4))
  const result:Edition207[]=[]
  for(const member of people){
    if(member.birth.slice(5)===day&&date>member.birth)
      result.push({member,type:'birthday',years:0})
    if(member.reveal.slice(5)===day&&date>member.reveal)
      result.push({member,type:'intro',years:year-Number(member.reveal.slice(0,4))})
  }
  result.sort((a,b)=>Number(a.type!=='birthday')-Number(b.type!=='birthday'))
  const member=people.find(m=>m.id===turn(date).member)
  if(member&&!result.some(x=>x.member.id===member.id))result.push({member,type:'rotation',years:0})
  return result
}
export function events207(date:string,events:Activity[]){
  const withdrawn=new Set(events.filter(e=>e.status==='cancelled'||e.status==='postponed').map(e=>e.id))
  return events.filter(e=>e.date===date&&!withdrawn.has(e.id)&&
    (e.status==='confirmed'||e.status==='announced')&&(e.type==='tour'||(e.type==='release'&&e.countdown)))
    .filter((e,i,a)=>a.findIndex(x=>x.id===e.id)===i)
}
export const slot207=(stamp:string)=>Number(stamp.slice(11,13))>=18||Number(stamp.slice(11,13))<6?'night':'day'
export const wide207=[1,3,2,3,3,2,2,2,3,2,1,3,2,1,1,3,1,3,3,3,3,2,2,2]
