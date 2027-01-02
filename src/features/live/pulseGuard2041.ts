import {object} from '../../data/archiveLive.ts'
import {validMinuteVideos,validObjektActivity,validAppleChart,chartRegions,type AppleChart,type PulseSnapshot} from '../../data/archivePulse.ts'
import {mergeCharts,archiveMVIds} from '../../data/pulseSources.ts'
export type Block2041='MV'|'Objekt'|'Apple Music'|'KR'|'JP'|'US'
export type Health2041={at:number;success:number;failed:boolean;checking:boolean;offline:boolean;blocked:Block2041[]}
export const empty2041:Health2041={at:0,success:0,failed:false,checking:false,offline:false,blocked:[]}
// Fail closed per source. A malformed chart must not freeze a verified MV or chain update.
export function accept2041(raw:unknown,saved:PulseSnapshot|null,now:number){
 if(!object(raw)||raw.schema!==1||!['videos','charts','objekt'].every(key=>Object.hasOwn(raw,key)))throw Error('Missing pulse envelope')
 let videos=saved?.videos??null,objekt=saved?.objekt??null
 const incoming:AppleChart[]=[],bad=new Set<Block2041>()
 const mv=raw.videos,chain=raw.objekt,charts=raw.charts
 let usable=0
 if(mv!==null){
  if(validMinuteVideos(mv)&&Date.parse(mv.at)<=now+60_000&&Date.parse(mv.until)>now&&
    (!videos||Date.parse(mv.at)>=Date.parse(videos.at))){videos=mv;usable++}
  else bad.add('MV')
 }else if(videos)bad.add('MV')
 if(chain!==null){
  if(validObjektActivity(chain)&&Date.parse(chain.through)<=now+60_000&&(!objekt||
       chain.chain===objekt.chain&&Date.parse(chain.through)>=Date.parse(objekt.through))){objekt=chain;usable++}
  else bad.add('Objekt')
 }else if(objekt)bad.add('Objekt')
 if(charts!==null){
  if(!object(charts)||charts.schema!==1||!Array.isArray(charts.charts)||!charts.charts.length||charts.charts.length>3)bad.add('Apple Music')
  else{
   const list=charts.charts
   if(list.some(row=>!object(row)||!chartRegions.some(r=>row.region===r)))bad.add('Apple Music')
   for(const region of chartRegions){
    const rows=list.filter(row=>object(row)&&row.region===region)
    const old=saved?.charts?.charts.find(row=>row.region===region)
    if(rows.length===0&&!old)continue
    const c=rows[0]
    if(rows.length!==1||!validAppleChart(c)||Date.parse(c.checkedAt)>now+60_000||Date.parse(c.publishedAt)>now+60_000||
      old&&(c.publishedAt<old.publishedAt||c.checkedAt<old.checkedAt)){
      bad.add(region.toUpperCase() as Block2041);continue
    }
    incoming.push(c);usable++
   }
  }
 }else if(saved?.charts)bad.add('Apple Music')
 if(!usable)throw Error('No usable measurements')
 const data:PulseSnapshot={schema:1,videos,objekt,charts:mergeCharts(saved?.charts??null,incoming)}
 return {data,blocked:[...bad]}
}
type Sample={id:string;at?:string}
export function mvCount2041(rows:Sample[],now:number){
 const seen=new Set<string>(),recent=new Set<string>()
 for(const r of rows){
  if(!archiveMVIds.includes(r.id))continue
  const at=Date.parse(r.at??'')
  if(!Number.isFinite(at)||at>now)continue
  seen.add(r.id)
  if(now-at<120_000)recent.add(r.id)
 }
 return {seen:seen.size,recent:recent.size,total:archiveMVIds.length}
}
