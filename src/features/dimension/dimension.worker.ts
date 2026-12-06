import { analyzeUnit,buildUnitIndex } from './model'
import type { UnitAnalysis,UnitInput,UnitRecord } from './model'
import type { MemberId } from '../../data/model'

export type UnitRequest={kind:'init';input:UnitInput}|{kind:'analyze';id:number;members:MemberId[];today:string}
export type UnitReply={id:number;result:UnitAnalysis}|{id:number;failed:true}
let records:UnitRecord[]|undefined
self.addEventListener('message',(event:MessageEvent<UnitRequest>)=>{
  const request=event.data
  if(request.kind==='init') {
    try {records=buildUnitIndex(request.input)}
    catch {records=undefined}
    return
  }
  const id=request.id
  try{
    if(!records)throw new Error('Unit index unavailable')
    self.postMessage({id,result:analyzeUnit(records,request.members,request.today)} satisfies UnitReply)
  }catch{self.postMessage({id,failed:true} satisfies UnitReply)}
})
