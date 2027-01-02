import {chartRegions,type PulseSnapshot} from '../../data/archivePulse.ts'
import {age204} from './readingAge204.ts'
import {mvCount2041,type Health2041} from './pulseGuard2041.ts'
export const topics2041=['connection','MV','air','KR','JP','US','Objekt'] as const
export type Topic=typeof topics2041[number]
export type Flag='new'|'open'|'resolved'|'again'
type Event={at:number;key:Topic;flag:Flag}
type Scan={at:number;open:Topic[];past:Topic[];events:Event[]}
const topic=(v:unknown):v is Topic=>topics2041.some(k=>k===v)
export function readScan2041(input:unknown,now:number):Scan{
 const blank={at:0,open:[],past:[],events:[]}
 if(!input||typeof input!=='object')return blank
 const s=input as Scan
 if(!Number.isSafeInteger(s.at)||s.at<0||s.at>now||![s.open,s.past].every(a=>Array.isArray(a)&&a.length<=7&&a.every(topic))||
   !Array.isArray(s.events)||s.events.length>16||s.events.some(e=>!e||!topic(e.key)||!Number.isSafeInteger(e.at)||e.at>s.at||e.at<0||!['new','again','resolved','open'].includes(e.flag)))return blank
 return s
}
// Do not interpret an unreachable host as recovery of every source behind it.
export function issues2041(data:PulseSnapshot|null,health:Health2041,now:number){
 if(health.failed||health.offline||!data)return ['connection'] as Topic[]
 const keys:Topic[]=[]
 const videos=data.videos
 const coverage=mvCount2041((videos?.value??[]).map(v=>({id:v.id,at:v.at??videos?.at})),now)
 if(health.blocked.includes('MV')||coverage.recent!==coverage.total)keys.push('MV')
 const checked=videos?.onAir?.at
 if(!checked||checked>now||now-checked>=120000)keys.push('air')
 for(const region of chartRegions){
  const market=region.toUpperCase() as 'KR'|'JP'|'US'
  const chart=data.charts?.charts.find(c=>c.region===region)
  if(health.blocked.includes(market)||health.blocked.includes('Apple Music')||!chart||
     age204('chart',chart.checkedAt,now)!=='recent'||Date.parse(chart.publishedAt)<=now-604800000)keys.push(market)
 }
 if(health.blocked.includes('Objekt')||age204('activity',data.objekt?.through,now)!=='recent')keys.push('Objekt')
 return keys
}
export function compare2041(prior:Scan,issues:Topic[],at:number):Scan{
 if(at<=prior.at)return prior
 const down=issues.includes('connection')
 const open=Array.from(new Set(down?[...issues,...prior.open]:issues))
 const past=Array.from(new Set([...prior.past,...open]))
 const events:Event[]=[]
 for(const key of open){
  if(down&&key!=='connection'||prior.open.includes(key))continue
  events.push({key,at,flag:prior.past.includes(key)?'again':'new'})
 }
 for(const key of prior.open)if(!open.includes(key))events.push({key,at,flag:'resolved'})
 return {at,open,past,events:[...events,...prior.events].slice(0,16)}
}
export function status2041(scan:Scan,key:Topic):Flag|undefined{
 const event=scan.events.find(e=>e.key===key&&e.at===scan.at)
 return event?.flag??(scan.open.includes(key)?'open':undefined)
}
