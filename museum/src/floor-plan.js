import { roomHash } from './journey.js'

const wings = [
  {x:22,y:35,widths:[111,89,101], top:65,bottom:64},
  {x:397,y:35,widths:[92,108,101], top:65,bottom:64},
  {x:22,y:271,widths:[86,111,104], top:65,bottom:64},
  {x:397,y:271,widths:[99,99,103], top:65,bottom:64},
]

function roomGeometry(index) {
  const wing = wings[Math.floor(index / 6)]
  const row = Math.floor(index % 6 / 3)
  const column = index % 3
  const x = wing.x + wing.widths.slice(0,column).reduce((sum,part) => sum + part,0)
  const y = wing.y + row * (wing.top + 19)
  return {x,y,w:wing.widths[column],h:row ? wing.bottom : wing.top,door:row === 0 ? 'bottom' : 'top'}
}

function walls(x, y, w, h, door) {
  const inside = door === 'top' ? y : y + h
  const outside = door === 'top' ? y + h : y
  const start = x + w * .65
  const end = start + 18
  const hinge = inside + (door === 'top' ? 17 : -17)
  return `M ${start} ${inside} H ${x} V ${outside} H ${x+w} V ${inside} H ${end}
    M ${start} ${inside} V ${hinge} Q ${end} ${hinge} ${end} ${inside}`
}

export function floorPlanMarkup({rooms,chapters,language,visited,current,copy}) {
  const links = rooms.map((room,index) => {
    const {x,y,w,h,door} = roomGeometry(index)
    const here = current === room.id
    const seen = Boolean(visited[room.id])
    const status = here ? copy.current : seen ? copy.visited : copy.unvisited
    return `<a href="${roomHash(room.id)}" data-route="${room.id}" class="plan-room${seen?' was-here':''}" aria-label="${room.code} · ${room.name[language]} · ${room.title} · ${status}" ${here?'aria-current="location"':''}>
      <rect class="plan-floor" x="${x+1}" y="${y+1}" width="${w-2}" height="${h-2}" />
      <path class="plan-wall" d="${walls(x,y,w,h,door)}"/>
      <path class="plan-room-tonal" style="stroke:${room.accent}" d="M ${x+9} ${y+h-13} h 22"/>
      <text x="${x+w/2}" y="${y+h*.61}" text-anchor="middle">${room.code}</text>
      ${seen ? `<circle class="plan-seen" cx="${x+w-11}" cy="${y+11}" r="4"/>` : ''}
    </a>`
  }).join('')
  const titles = wings.map((wing,index) =>
    `<text class="plan-caption" x="${wing.x}" y="${index<2?21:450}">${chapters[index][language]}</text>`).join('')
  return `<svg class="plan-drawing" viewBox="0 0 720 461" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${copy.map}">
    <defs>
      <pattern id="plan-paper" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" /></pattern>
    </defs>
    <g aria-hidden="true">
      <rect class="plan-paper" x="0" y="0" width="720" height="461" />
      <path class="plan-outline" d="M12 28H708V186H718V265H708V427H12V265H2V186H12Z"/>
      <path class="plan-corridor" d="M14 228H706M360 40V408M22 110H698M22 345H698M328 188H392V261H328Z" />
      <path class="plan-stair" d="M346 66V97M351 66V97M356 66V97M361 66V97M366 66V97M371 66V97M376 66V97M346 365V396M351 365V396M356 365V396M361 365V396M366 365V396M371 365V396M376 365V396"/>
      ${titles}
    </g>
    ${links}
  </svg>`
}
