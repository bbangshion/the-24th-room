export const limit204={mv:120_000,chain:180_000,activity:480_000,chart:180_000,schedule:6*3_600_000} as const
export type Kind204=keyof typeof limit204
type Time204=string|undefined
export function age204(kind:Kind204,sample:Time204,now:number,retained=false):'retained'|'unknown'|'delayed'|'recent'{
  if(retained)return 'retained'
  const time=Date.parse(sample??'')
  if(!Number.isFinite(time)||!Number.isFinite(now)||time>now)return 'unknown'
  return now-time>=limit204[kind]?'delayed':'recent'
}
export function schedule204(data:{syncedAt?:string;sources:{label:string;status:string}[]},status:string,now:number){
  const source=data.sources.find(s=>/공식 일정|official schedule|公式スケジュール/i.test(s.label))
  const retained=status==='retained'||source?.status==='retained'
  // syncedAt belongs to the exported file. A successful reload cannot date a reused schedule.
  const at=status!=='fallback'&&source?.status==='ok'?data.syncedAt:undefined
  return {at,state:age204('schedule',at,now,retained)}
}
