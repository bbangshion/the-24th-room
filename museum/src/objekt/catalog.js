import { byId, rooms } from '../registry.js'
import { parseRef, refOf, hexRE, colourOf } from './model.js'

const storage = new Map()
const budget = 8
function resource(ctx,path) { return ctx.getFile('objekt/'+path) }

async function load(ctx,path) {
  const key=resource(ctx,path)
  const cached=storage.get(key)
  if (cached) {
    storage.delete(key)
    storage.set(key,cached)
    return cached
  }
  const res=await fetch(key,{signal:ctx.signal})
  if (!res.ok) throw new Error('Objekt response '+res.status)
  const result=await res.json()
  if (ctx.signal?.aborted) throw new DOMException('Aborted','AbortError')
  storage.set(key,result)
  while (storage.size>budget) storage.delete(storage.keys().next().value)
  return result
}
export const getManifest=ctx=>load(ctx,'catalog/manifest.json')
export const getPrograms=ctx=>load(ctx,'programmes.json')
export const getWalls=ctx=>load(ctx,'walls.json')
export const getConnections=ctx=>load(ctx,'related.json')
export const getPicks=ctx=>load(ctx,'curator-picks.json')
export const getWallIndex=ctx=>load(ctx,'wall.json')
export const getTile=(ctx,key)=>load(ctx,'tiles/'+key+'.json')

export const ownerIds=[...rooms.map(room=>room.id),'group']
export const ownerName=(id,ctx)=>byId[id]?.name[ctx.language] || ctx.o.group
export const ownerLabel=(id,ctx)=>byId[id]?byId[id].code+' · '+ownerName(id,ctx):ctx.o.group

export async function shard(ctx, owner) {
  const meta=ctx.manifest.members[owner]
  if (!meta || !ownerIds.includes(owner)) throw Error('Unknown collection shard')
  return load(ctx,'catalog/'+meta.file.split('/').at(-1))
}
export async function find(ctx,ref) {
  const parsed=parseRef(ref)
  if (!parsed) return null
  const [owner,slug]=parsed
  const rows=await shard(ctx,owner)
  const index=rows.findIndex(item=>item[1]===slug)
  return index===-1 ? null : {owner,row:rows[index],index,rows}
}
export function seedWork(ctx,id,curated=false) {
  const info=(curated?ctx.picks?.curated?.[id]:null) || ctx.picks?.latest?.[id] || ctx.manifest.featured?.[id]
  if (!info || !refOf(id,info[0])) return null
  const [slug,code,colour,day,front=null]=info
  return [id,slug,code,colour,day,front]
}
export function compact(owner,row) { return [owner,row[1],row[2],row[7],row[6],row[8]] }
export function colourFor(item) { return hexRE.test(item[3]||'') ? item[3] : '#49463f' }
export const countLabel=(count,ctx)=>new Intl.NumberFormat({ko:'ko-KR',en:'en-US',ja:'ja-JP'}[ctx.language]).format(count)

export function filterWorks(rows,q) {
  const query=q.search.trim().normalize('NFKC').toLocaleLowerCase()
  const aliases=q.aliases || []
  const filter=rows.filter(v=>(!q.season || String(v[4])===q.season) &&
    (!q.class || String(v[5])===q.class) && (!q.colour || colourOf(v[7])===q.colour) &&
    (!q.time || v[6]?.startsWith(q.time)) &&
    (!query || [v[1],v[2],v[3],v[10],...aliases].some(field=>String(field||'').normalize('NFKC').toLocaleLowerCase().includes(query))))
  if (q.sort==='oldest') return filter.sort((a,b)=>a[12].localeCompare(b[12]) || a[1].localeCompare(b[1]))
  if (q.sort==='code') return filter.sort((a,b)=>a[2].localeCompare(b[2]))
  return filter.sort((a,b)=>b[12].localeCompare(a[12]) || a[1].localeCompare(b[1]))
}
