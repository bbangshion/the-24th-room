import type { Archive, Dimension, MemberId, Videos } from '../../data/model'
import type { BadgeIndex, GravityIndex } from '../../data/competitions'

export type Axis='year'|'dimension'|'content'
export type Metric='member'|'gravity'|'badge'
export interface MatrixInput { archive:Archive; videos:Videos; gravity?:GravityIndex; badges?:BadgeIndex; dimensions:Dimension[] }
export const absent='unassigned'
export const contentTypes={photo:'사진',objekt:'Objekt',signal:'SIGNAL',stage:'무대',fancam:'직캠',official:'공식 콘텐츠',fan:'팬 콘텐츠'}
const kinds=Object.keys(contentTypes)
const gravityKinds=['grand','event','special']
const badgeKinds=['game','benefit']

export function buildMatrix(input:MatrixInput,axis:Axis,metric:Metric) {
  const totals=new Map<MemberId,Map<string,number>>()
  const dimensions=new Set(input.dimensions.map(row=>row.id))
  const grouped=new Set<string>()
  function count(member:MemberId,columns:string[],units:number) {
    if (!totals.has(member))totals.set(member,new Map())
    const row=totals.get(member)!
    for(const key of new Set(columns)) {
      row.set(key,(row.get(key) ?? 0)+units)
      grouped.add(key)
    }
  }
  const docColumns=(type:string, date?:string,groups?:string[])=>axis==='content'?[type]:axis==='year'?[date?.slice(0,4)||absent]:
    (groups?.filter(id=>dimensions.has(id)).length ? groups.filter(id=>dimensions.has(id)) : [absent])

  if(metric==='member') {
    const add=(row:{members:MemberId[];dimension?:string;date?:string},type:string,year?:string)=>{
      const columns=docColumns(type,row.date||year,row.dimension?[row.dimension]:undefined)
      row.members.forEach(member=>count(member,columns,1))
    }
    for(const photo of input.archive.photos)add(photo,'photo',photo.year)
    for(const object of input.archive.objekts)add(object,'objekt')
    for(const video of input.videos.items)add(video,video.kind)
  } else if(metric==='gravity') {
    for (const entry of input.gravity?.items ?? []) {
      const groups=entry.targets.filter(row=>row.type==='dimension').map(row=>row.id)
      const columns=docColumns(entry.category,entry.start,groups)
      entry.members.forEach(member=>count(member,columns,1))
    }
  } else {
    for(const season of input.badges?.seasons ?? []) {
      if(!season.number || !season.episodes.length)continue
      const related=input.gravity?.items.filter(row=>row.id===season.gravity || row.targets.some(target=>target.type==='badge-war'&&target.id===season.id)) ?? []
      const groups=related.flatMap(row=>row.targets.filter(target=>target.type==='dimension').map(target=>target.id))
      for(const player of season.players) {
        count(player.id,docColumns('game',season.episodes[0].date,groups),player.badges)
        if(axis==='content' && player.benefits!==undefined)count(player.id,['benefit'],player.benefits)
      }
    }
  }
  const keys=axis==='content'?(metric==='member'?kinds:metric==='gravity'?gravityKinds:badgeKinds):
    axis==='dimension'?[...grouped].sort((a,b)=>input.dimensions.findIndex(row=>row.id===a)-input.dimensions.findIndex(row=>row.id===b)):
      [...grouped].sort((a,b)=>a.localeCompare(b))
  const columns=[...keys.filter(key=>key!==absent),...(grouped.has(absent)?[absent]:[])]
  const max=Math.max(1,...[...totals.values()].flatMap(row=>[...row.values()]))
  return {totals,columns,max}
}
