import type {Draft} from '../issues/portable.ts'

// Aggregate only the validated file. Do not copy personal strings, IDs or notes into the report.
export function scope204({data,extras}:Draft){
  const ids=Object.keys(data.owned)
  const keys=(rows:object)=>Object.keys(rows).length
  const keeps=extras?.keeps
  return {
    favorites:data.favorites.length,
    kinds:ids.length,
    copies:ids.reduce((n,id)=>n+(data.copies?.[id]??1),0),
    wish:keys(data.wish),
    watched:keys(data.watched),
    saved:keys(data.saved),
    stamps:keys(data.stamps),
    tickets:data.tickets.length,
    eras:keys(data.eras??{}),
    books:extras?keys(extras.books):null,
    months:extras?keys(extras.volume.months):null,
    moments:extras?.moments.length??null,
    bookmarks:extras?.bookmarks.length??null,
    room:keeps?.decor?1:null,
    lights:keeps?.lamps?1:null,
    items:keeps?.items?.length??null,
    letters:keeps?.capsule===undefined?null:Number(keeps.capsule!==null),
  }
}
export type Scope204=ReturnType<typeof scope204>

// Use the existing exporter for both actions. Never write to storage or trigger a restore here.
export function prepare204(codec:Pick<typeof import('../issues/portable.ts'),'makeLocalCopy'|'readLocalCopy'>){
  const text=codec.makeLocalCopy()
  const scope=scope204(codec.readLocalCopy(text))
  return {scope,file:new Blob([text],{type:'application/json'})}
}
