import { getWallIndex, getTile } from './catalog.js'
import { slugRE } from './model.js'

export async function jumpLocation(ctx,axis,needle) {
  if (!slugRE.test(needle) || needle.length>100) return null
  const alias=needle.split('-').slice(1,-1).join('-')
  const owner=ctx.manifest.aliases[alias] || 'group'
  const index=await getWallIndex(ctx)
  const ref=owner+'/'+needle
  const response=await fetch(ctx.getFile('objekt/positions/'+owner+'.json'),{signal:ctx.signal})
  if (!response.ok) throw Error('Position index failed')
  const positions=await response.json()
  const match=Object.hasOwn(positions,needle)?positions[needle]:null
  const i=match?.[['member','season','class','colour','time'].indexOf(axis)]
  const panel=index.panels[axis][i]
  if (!panel) return null
  const tile=await getTile(ctx,panel[2])
  const work=tile.find(row=>row[0]===owner&&row[1]===needle)
  return work?{index:i,ref,code:work[2]}:null
}
