import { milestones, units } from './bank.ts'
import type { Milestone } from './bank.ts'

export const levels = ['normal','advanced'] as const
export type Level = typeof levels[number]
export type MemberCode = `S${string}`
export type Round =
  | { type:'portrait'|'number'|'unit'; clue:string[]; choices:MemberCode[]; answer:[number] }
  | { type:'release'|'gravity'; choices:Milestone[]; answer:number[] }
export const dayInSeoul = (ms = Date.now()) => new Date(ms + 32_400_000).toISOString().slice(0,10)
export function isDay(s:unknown):s is string {
  return typeof s==='string' && /^20\d\d-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s
}
export function isLevel(s:unknown):s is Level { return s==='normal'||s==='advanced' }
export function dailySeed(day:string, level:Level) {
  if(!isDay(day)||!isLevel(level)) throw Error('Invalid daily key')
  let key = 2166136261
  for(const c of 'wav-v8.0/'+day+'/'+level) key=Math.imul(key^c.charCodeAt(0),16777619)
  return key>>>0
}
// All inputs are canonical. No locale-dependent sort, feed refresh, or host time zone.
export function dailyPlan(day:string, level:Level):Round[] {
  let seed=dailySeed(day,level)
  const draw=(n:number)=>{
    let x=seed=(seed+0x6D2B79F5)>>>0
    x=Math.imul(x^(x>>>15),x|1)
    x^=x+Math.imul(x^(x>>>7),x|61)
    return Math.floor((((x^(x>>>14))>>>0)/4294967296)*n)
  }
  function shuffle<T>(items:readonly T[]):T[]{
    const next=[...items]
    for(let i=next.length-1;i>0;i--){
      const j=draw(i+1)
      ;[next[i],next[j]]=[next[j],next[i]]
    }
    return next
  }
  const hard=level==='advanced'
  const people=shuffle(Array.from({length:24},(_,i):MemberCode=>'S'+String(i+1).padStart(2,'0') as MemberCode))
  const used=new Set<string>()
  const member=(type:'portrait'|'number'|'unit',target:MemberCode,pool:MemberCode[],clue:string[]):Round=>{
    used.add(target)
    const choices=shuffle([target,...pool.filter(id=>id!==target).slice(0,hard?5:3)])
    return {type,clue,choices,answer:[choices.indexOf(target)]}
  }
  function numberClue():Round {
    if(!hard)return member('number',people[1],shuffle(people),[people[1]])
    const target=people.find(id=>id!=='S01'&&id!=='S24'&&!used.has(id))!
    const n=Number(target.slice(1))
    const code=(i:number):MemberCode=>'S'+String(i).padStart(2,'0') as MemberCode
    const clue=[code(n-1),code(n+1)]
    return member('number',target,shuffle(people.filter(id=>!clue.includes(id))),clue)
  }
  function deduce():Round {
    for(const a of shuffle(units)){
      for(const b of hard?shuffle(units.filter(u=>u.id!==a.id)):[a]){
        const inA=(id:string)=>a.ids.includes(id)
        const inB=(id:string)=>b.ids.includes(id)
        const valid=people.filter(id=>inA(id)&&inB(id))
        const hit=valid.find(id=>!used.has(id))
        if(!hit||hard&&(valid.length!==1||a.ids.length<3||b.ids.length<3))continue
        const either=shuffle(people.filter(id=>inA(id)!==inB(id)))
        const neither=shuffle(people.filter(id=>!inA(id)&&!inB(id)))
        return member('unit',hit,[...either,...neither],hard?[a.name,b.name]:[a.name])
      }
    }
    throw Error('Daily inference bank exhausted')
  }
  const dates=new Set<string>()
  function timeline(type:'release'|'gravity'):Round {
    const available=shuffle(milestones.filter(e=>e.day<=day&&!dates.has(e.day)))
    const anchor=available.find(e=>e.kind===type)
    if(!anchor) throw Error('No dated material')
    const options=[anchor]
    const byDistance=(a:Milestone,b:Milestone)=>Math.abs(Date.parse(a.day)-Date.parse(anchor.day))-Math.abs(Date.parse(b.day)-Date.parse(anchor.day))
    const pool=hard?available.sort(byDistance):available
    function add(entry:Milestone) {
      if(!options.some(e=>e.day===entry.day))options.push(entry)
    }
    if(type==='gravity'){
      const release=pool.find(e=>e.kind==='release'&&e.day!==anchor.day)
      if(release)add(release)
    }
    for(const e of pool){
      if(type==='gravity'||e.kind==='release')add(e)
      if(options.length===(hard?4:3))break
    }
    if(options.length!==(hard?4:3))throw Error('Insufficient timeline')
    options.forEach(e=>dates.add(e.day))
    const choices=shuffle(options)
    const answer=choices.map((_,i)=>i).sort((a,b)=>Date.parse(choices[a].day)-Date.parse(choices[b].day))
    if(answer.every((v,i)=>i===v)){
      ;[choices[0],choices[1]]=[choices[1],choices[0]]
      ;[answer[0],answer[1]]=[1,0]
    }
    return {type,choices,answer}
  }
  return [
    member('portrait',people[0],shuffle(people),[]),
    numberClue(),
    timeline('release'),deduce(),timeline('gravity'),
  ]
}

export function validPick(round:Round, pick:unknown):pick is number[] {
  return Array.isArray(pick)&&pick.length===round.answer.length&&new Set(pick).size===pick.length&&
    pick.every((x:unknown)=>typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<round.choices.length)
}

export function grade(plan:Round[], picks:unknown) {
  if(plan.length!==5||!Array.isArray(picks)||picks.length!==5)throw Error('Incomplete attempt')
  const hits=plan.map((round,i)=>{
    const value:unknown=picks[i]
    if(!validPick(round,value))throw Error('Illegal choice')
    return value.every((x,j)=>x===round.answer[j])
  })
  return {hits,score:hits.filter(Boolean).length*20}
}

