import type {Member} from '../../data/model'
// Each member has three concept photographs in the existing Andless exhibition
export const firstLook=[1,1,2,1,2,1,1,1,3,2,1,2,2,2,1,1,1,3,1,1,1,1,1,1]
export const albumPortrait=(m:Member,index:number,high=false)=>'portraits/dec26/andless-'+m.id.toLowerCase()+'-'+index+(high?'-hd':'-m')+'.webp'
