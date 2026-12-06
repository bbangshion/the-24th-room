import { buildChemistryIndex, mask, memberBit } from '../chemistry/model.ts'
import type { ChemistryInput } from '../chemistry/model.ts'
import type { MemberId } from '../../data/model'
export const unitChannels=['dimension','signal','activity','gravity'] as const
export type UnitChannel=typeof unitChannels[number]
type GravityInput={id:string;title:string;date:string;members:MemberId[];source:string}
export type UnitInput=ChemistryInput & {gravity:GravityInput[]}
export type UnitRecord={id:string;title:string;date?:string;source:string;kind:UnitChannel; members:number; season?:string}
const weights:Record<UnitChannel,number>={dimension:30,signal:25,activity:30,gravity:15}
const scale:Record<UnitChannel,number>={dimension:3,signal:8,activity:8,gravity:5}
function zero() {return {dimension:0,signal:0,activity:0,gravity:0}}

export function buildUnitIndex(input:UnitInput) {
  const chemistry=buildChemistryIndex(input)
  return [
    ...chemistry.dimensions.map(({value,members}):UnitRecord=>({id:value.id,title:value.title,date:value.date,source:value.source,kind:'dimension',members})),
    ...chemistry.entries.map(({value,members}):UnitRecord=>({
      id:value.id,title:value.title,date:value.date,source:value.source,kind:value.kind==='signal'?'signal':'activity',members,season:value.season,
    })),
    ...input.gravity.map(({members,...row}):UnitRecord=>({...row,members:mask(members),kind:'gravity'})),
  ]
}

export function analyzeUnit(index:readonly UnitRecord[],ids:readonly MemberId[],today:string) {
  if(ids.length<2||ids.length>8||new Set(ids).size!==ids.length||ids.some(id=>!memberBit(id)))
    throw new Error('Choose two to eight different archive members')
  const selection=ids.map(memberBit)
  const pairs=selection.flatMap((left,i)=>selection.slice(i+1).map(right=>({members:left|right,counts:zero()})))
  const counts=zero()
  const evidence:(Omit<UnitRecord,'members'>&{shared:number})[]=[]
  for(const {members,...record} of index){
    if(record.date && record.date>today)continue
    const shared=selection.reduce((sum,bit)=>sum+Number(Boolean(members&bit)),0)
    if(shared<2)continue
    counts[record.kind]++
    evidence.push({...record,shared})
    for(const pair of pairs) if((members&pair.members)===pair.members) pair.counts[record.kind]++
  }
  const contributions=zero()
  for(const kind of unitChannels) {
    const strength=pairs.reduce((sum,{counts})=>sum+1-Math.exp(-counts[kind]/scale[kind]),0)/pairs.length
    contributions[kind]=weights[kind]*strength
  }
  const points=Math.round(unitChannels.reduce((sum,kind)=>sum+contributions[kind],0))
  const strongest=[...unitChannels].sort((a,b)=>contributions[b]-contributions[a])[0]
  const supported=pairs.filter(pair=>unitChannels.some(kind=>pair.counts[kind]>0)).length
  evidence.sort((a,b)=>b.shared-a.shared || (b.date??'').localeCompare(a.date??'') || a.id.localeCompare(b.id))
  return {points,counts,concept:supported?strongest:'open' as const,supported,pairs:pairs.length,evidence:evidence.slice(0,12)}
}
export type UnitAnalysis=ReturnType<typeof analyzeUnit>
