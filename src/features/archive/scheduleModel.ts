import type { Activity, Member } from '../../data/model'
import { validDay } from '../../app/dates'
export function anniversariesAt(year:string, members:Member[]):Activity[] {
  const birthdays = members.map(member=>({id:`birthday-${member.id}-${year}`,title:`${member.ko} 생일`,type:'birthday' as const,
    date:year+member.birth.slice(4),members:[member.id],source:'https://www.triples-official.jp/profile/',status:'confirmed' as const}))
  const reveals = members.flatMap(member=>{
    const years=Number(year)-Number(member.reveal.slice(0,4))
    if(years<1)return []
    return [{id:`anniversary-${member.id}-${year}`,title:`${member.ko} 멤버 공개 ${years}주년`,type:'milestone' as const,
      date:year+member.reveal.slice(4),members:[member.id],source:member.revealSource,status:'confirmed' as const}]
  })
  return [...birthdays,...reveals].filter(day=>validDay(day.date)).sort((a,b)=>a.date.localeCompare(b.date))
}
