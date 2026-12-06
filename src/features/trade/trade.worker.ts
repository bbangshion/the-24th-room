import { optimizeTrade, tradeTokens } from './matching'
import { drawTrade, tradeFormats } from './tradePrint'
import type { TradeDraft } from './tradePrint'

type Compare = { kind:'compare'; input:string; local:{owned:string[];wish:string[]} }
type Print = { kind:'print'; draft:TradeDraft }
export type TradeRequest = Compare | Print
export type TradeReply =
  | { kind:'match'; answer:ReturnType<typeof optimizeTrade>; invalid:number[] }
  | { kind:'png'; blob:Blob; missing:number; renderMs:number }
  | { kind:'unsupported'|'error' }

async function work(request:TradeRequest):Promise<TradeReply> {
  if (request.kind==='compare') {
    const {decodeShare}=await import('../share/codec')
    const invalid:number[]=[]
    const peers=tradeTokens(request.input).flatMap(({index,token})=>{
      try { return [{...decodeShare(token),index}] }
      catch { invalid.push(index); return [] }
    })
    return {kind:'match',answer:optimizeTrade(request.local,peers),invalid}
  }
  if (typeof OffscreenCanvas==='undefined') return {kind:'unsupported'}
  const [width,height]=tradeFormats[request.draft.format]
  const canvas=new OffscreenCanvas(width,height)
  try {
    const context=canvas.getContext('2d',{alpha:false})
    if (!context || typeof canvas.convertToBlob!=='function') return {kind:'unsupported'}
    const info=await drawTrade(context,request.draft,new AbortController().signal)
    const start=performance.now()
    const blob=await canvas.convertToBlob({type:'image/png'})
    return {kind:'png',blob,missing:info.missing,renderMs:info.paintMs+performance.now()-start}
  } finally { canvas.width=0; canvas.height=0 }
}
self.addEventListener('message',(event:MessageEvent<TradeRequest>)=>{
  void work(event.data).then(reply=>self.postMessage(reply),()=>self.postMessage({kind:'error'} satisfies TradeReply))
},{once:true})
