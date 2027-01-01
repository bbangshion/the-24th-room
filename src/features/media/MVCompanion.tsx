import {lazy,Suspense,type RefObject} from 'react'
import {archiveMVIds} from '../../data/pulseSources'
const Parts=lazy(()=>import('./MVParts'))
export type PlayerProps={id:string;player:RefObject<HTMLElement|null>;share?:boolean;compact?:boolean}
export function MVCompanion(props:PlayerProps){
  if(!archiveMVIds.includes(props.id))return null
  return <Suspense fallback={null}><Parts key={props.id} {...props}/></Suspense>
}
