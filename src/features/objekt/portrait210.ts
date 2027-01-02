import type {MemberId,Objekt} from '../../data/model'
import selections from '../../../content/current-portraits.json'
import {currentPortrait} from '../../data/currentPortrait'
export const local=new Map(Object.entries(selections).map(([id,{slug}])=>[slug,id as MemberId]))

// Match the edition identifier as well as its member. A different card from
// the same member must never be illustrated with a generic portrait.
export function selectionImage210(item:Objekt){
 const id=local.get(item.id)
 return id&&item.members.length===1&&item.members[0]===id?currentPortrait(id).high:undefined
}
