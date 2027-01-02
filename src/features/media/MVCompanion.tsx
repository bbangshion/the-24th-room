import {lazy,Suspense,type RefObject} from 'react'
import {archiveMVIds} from '../../data/pulseSources'
import type {Report215} from './share215'
import type {Review200} from './partCheck200'
import type {Film196} from '../../data/musicIndex196'
const Parts=lazy(()=>import('./MVParts'))
export type PlayerProps={id:string;player:RefObject<HTMLElement|null>;share?:boolean;compact?:boolean;desk?:Film196;reviewed?:Review200;onShare215?:(report:Report215)=>void}
export function MVCompanion(props:PlayerProps){
  if(!archiveMVIds.includes(props.id))return null
  return <Suspense fallback={null}><Parts key={props.id} {...props}/></Suspense>
}
