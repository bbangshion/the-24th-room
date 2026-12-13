import type { Recap } from '../daily/recap'
import type { Level } from '../../../supabase/functions/_shared/daily'
import { coverSize,drawUnitCover } from './unitCover'
import type { UnitCoverDraft } from './unitCover'
export type CoverReply={blob:Blob}|{unsupported:true}|{failed:true}

async function exportCover(draft:UnitCoverDraft):Promise<CoverReply> {
  if(typeof OffscreenCanvas==='undefined')return {unsupported:true}
  const surface=new OffscreenCanvas(coverSize.width,coverSize.height)
  try{
    const context=surface.getContext('2d',{alpha:false})
    if(!context||typeof surface.convertToBlob!=='function')return {unsupported:true}
    await drawUnitCover(context,surface.width,surface.height,draft,new AbortController().signal)
    return {blob:await surface.convertToBlob({type:'image/png'})}
  }finally{surface.width=0;surface.height=0}
}

export type DailyRequest={kind:'daily';day:string;level:Level}|{kind:'recap';draft:Recap}
self.addEventListener('message',(event:MessageEvent<UnitCoverDraft|DailyRequest>)=>{
  const request=event.data
  if('kind' in request){
    const work=request.kind==='daily'
      ? import('../../../supabase/functions/_shared/daily').then(m=>({plan:m.dailyPlan(request.day,request.level)}))
      : import('../daily/recap').then(async m=>({blob:await m.drawRecap(request.draft)}))
    void work.then(result=>self.postMessage(result),()=>self.postMessage({failed:true}))
    return
  }
  void exportCover(request).then(result=>self.postMessage(result),()=>self.postMessage({failed:true} satisfies CoverReply))
},{once:true})
