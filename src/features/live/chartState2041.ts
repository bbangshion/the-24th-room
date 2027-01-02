import {chartRegions,validAppleChart,type AppleChart} from '../../data/archivePulse.ts'

const day=86_400_000
export const kstDay2041=(chart:AppleChart)=>Math.floor((Date.parse(chart.publishedAt)+9*3600000)/day)
export function coverage2041(chart:AppleChart|undefined,now:number){
 if(!chart)return 'missing'
 const issued=Date.parse(chart.publishedAt),checked=Date.parse(chart.checkedAt)
 // The collector stamps request start. Apple may publish during that request.
 if(!validAppleChart(chart)||issued>now||checked>now||issued-checked>15000)return 'clock'
 if(issued<=now-7*day)return 'expired'
 return 'ok'
}
// Repeated checks for the same publication cannot create a ranking change.
// Keep only four official publications per storefront. Cached data never supplies
// the current chart when the feed for that market is missing.
export function chartHistory2041(prior:unknown,incoming:readonly AppleChart[],now:number):AppleChart[]{
 const rows=new Map<string,AppleChart>()
 for(const row of [...(Array.isArray(prior)?prior.slice(0,12):[]),...incoming]){
  if(!validAppleChart(row)||coverage2041(row,now)!=='ok')continue
  const key=row.region+'/'+row.publishedAt
  const existing=rows.get(key)
  if(!existing||existing.checkedAt<row.checkedAt)rows.set(key,row)
 }
 return chartRegions.flatMap(region=>[...rows.values()].filter(row=>row.region===region)
   .sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,4))
}
export function chartCompare2041(current:AppleChart,history:readonly AppleChart[],now:number){
 const same=history.filter(row=>row.region===current.region&&row.source===current.source&&
   row.publishedAt<current.publishedAt&&row.checkedAt<=current.checkedAt&&coverage2041(row,now)==='ok')
 const options=coverage2041(current,now)!=='ok'?[]:same.filter(row=>kstDay2041(row)===kstDay2041(current))
 return {options,otherDay:!options.length&&!!same.length}
}
