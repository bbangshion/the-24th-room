import { anniversaries as releases, showDates } from './agenda-data.js'

export const kosmoBehind='https://www.triplescosmos.com/channels/L2NoYW5uZWxzLzIyODk2/B00001/posts/andless-seoul-day2-772237'
export const youtube=id=>'https://www.youtube.com/watch?v='+id

function zonedDate(now,timeZone) {
  const format=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'})
  const parts=Object.fromEntries(format.formatToParts(now).map(x=>[x.type,x.value]))
  return [parts.year,parts.month,parts.day].join('-')
}

export const koreanDate = (now=new Date())=>zonedDate(now,'Asia/Seoul')

export function dayProgramme(today,birthdays={},now=new Date(today+'T03:00:00Z')) {
  const sameBirthday=Object.entries(birthdays).filter(([,date])=>date.slice(5)===today.slice(5)).map(([id])=>id)
  const anniversaries=releases.filter(event=>event.date<=today && event.date.slice(5)===today.slice(5))
  const performances=[], upcoming=[]
  for (const event of showDates) {
    const date=event.dateKst?today:zonedDate(now,event.timeZone)
    if (date>=event.date && date<=event.until) performances.push(event)
    else if (date<event.date) upcoming.push(event)
  }
  upcoming.sort((a,b)=>a.date.localeCompare(b.date))
  const day=Math.round(Date.parse(today+'T00:00:00Z')/86_400_000)
  const choice=sameBirthday[0] || performances[0]?.room || anniversaries[0]?.room || 's'+String((day%24+24)%24+1).padStart(2,'0')
  return {sameBirthday,anniversaries,performances,upcoming:upcoming.slice(0,5),choice,tour:['light','texture','motion','andless'][Math.floor(day/3)%4] || 'light'}
}
