import { museumRoute } from '../museum-entry.js'
import { languages } from '../registry.js'
import { museumCopy } from './copy.js'
import { cabinet } from './store.js'
import { notifySave } from './shared.js'

const modules={
  atrium:()=>import('./atrium.js'),
  constellation:()=>import('./sky.js'),
  dual:()=>import('./dual.js'),
  personal:()=>import('./personal.js'),
  collector:()=>import('./collector.js'),
  studio:()=>import('./studio.js'),
  cinema:()=>import('./programme-view.js'),
  'time-gallery':()=>import('./programme-view.js'),
  'live-museum':()=>import('./atrium.js'),
  finale:()=>import('./finale.js'),
  objekt:()=>import('../objekt/index.js'),
  portraits:()=>import('./portrait-exhibition.js'),
}
let style
function loadStyle() {
  if (style) return style
  const sheet=document.createElement('link')
  sheet.rel='stylesheet'
  sheet.href=new URL('./museum.css',import.meta.url)
  style=new Promise(resolve=>{
    sheet.addEventListener('load',resolve,{once:true})
    sheet.addEventListener('error',()=>{sheet.remove();style=null;resolve()},{once:true})
  })
  document.head.append(sheet)
  return style
}

function enriched(context) {
  const locale=languages.indexOf(context.language)
  return {...context,locale,words:museumCopy(locale),store:cabinet(context.storage)}
}

export async function mountMuseum(host, route, context) {
  if (!museumRoute(route)) return
  const type=route.split('/')[0]
  const [module]=await Promise.all([modules[type](),type==='objekt'?null:loadStyle()])
  if (!context.signal.aborted) await module.mount(host,route,enriched(context))
}

export function quickSave(item,context) {
  const ctx=enriched(context)
  const result=ctx.store.keep(item)
  if (!ctx.signal.aborted) notifySave(ctx,result)
}
