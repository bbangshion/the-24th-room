// Approximate sunrise and sunset at central Seoul. Local civil time is UTC+9.
// Keep the season calculation independent of the viewer's timezone and of network access.
export function seoulSun(now:number){
 const date=new Date(now+9*3600000),year=date.getUTCFullYear()
 const start=Date.UTC(year,0,1)
 const days=(Date.UTC(year+1,0,1)-start)/86400000
 const theta=2*Math.PI*Math.floor((date.getTime()-start)/86400000)/days
 const {sin,cos,acos,PI}=Math
 const eq=229.18*(0.000075+0.001868*cos(theta)-0.032077*sin(theta)-0.014615*cos(2*theta)-0.040849*sin(2*theta))
 const dec=0.006918-0.399912*cos(theta)+0.070257*sin(theta)-0.006758*cos(2*theta)+0.000907*sin(2*theta)-0.002697*cos(3*theta)+0.00148*sin(3*theta)
 const lat=37.5665*PI/180
 const half=720/PI*acos((cos(90.833*PI/180)-sin(lat)*sin(dec))/(cos(lat)*cos(dec)))
 const noon=720+4*(135-126.978)-eq
 const rise=Math.round(noon-half),set=Math.round(noon+half)
 const minute=date.getUTCHours()*60+date.getUTCMinutes()
 const light=minute<rise-36||minute>=set+38?'night':minute<rise+68?'dawn':minute<set-63?'day':'dusk'
 return {light,rise,set,minute} as const
}
export const hm=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
export const moods176=[
 {hour:'dawn',wet:false,power:95,kelvin:3900,mood:0},
 {hour:'day',wet:true,power:114,kelvin:3100,mood:1},
 {hour:'dusk',wet:false,power:81,kelvin:2850,mood:1},
 {hour:'night',wet:true,power:74,kelvin:3400,mood:2},
] as const
