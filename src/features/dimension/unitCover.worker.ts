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

self.addEventListener('message',(event:MessageEvent<UnitCoverDraft>)=>{
  void exportCover(event.data).then(result=>self.postMessage(result),()=>self.postMessage({failed:true} satisfies CoverReply))
},{once:true})
