import {useState} from 'react'
import type {Member} from '../../data/model'
import {asset} from '../../data/DataSyncService'
import {albumPortrait, firstLook, focusPoint} from '../members/portraitSet205'

// Keep eyes in the frame across the contact sheet, membership lists and full print.
const framing:Record<string,[print:number,position:string]>={
  S02:[1,'50% 17%'], S03:[1,'56% 50%'], S04:[1,'50% 26%'], S06:[1,'50% 30%'],
  S07:[1,'50% 27%'], S08:[1,'50% 32%'], S09:[2,'0% 50%'], S10:[3,'100% 50%'],
  S12:[2,'51% 50%'], S14:[1,'50% 50%'], S15:[2,'50% 23%'], S16:[1,'50% 32%'],
  S18:[2,'50% 24%'], S19:[1,'50% 37%'], S20:[1,'50% 28%'], S21:[1,'50% 9%'],
  S22:[1,'50% 20%'], S23:[1,'50% 31%'], S24:[1,'50% 27%'],
}
export function Portrait({m,large=false}:{m:Member;large?:boolean}){
  const first=firstLook[m.index-1]
  const [print,position]=framing[m.id]??[first,focusPoint(m,first)+' center']
  const [backup,setBackup]=useState(false)
  return <img src={asset(backup&&m.portrait.image?m.portrait.image:albumPortrait(m,print,large))} alt=""
    style={{objectPosition:backup?'center':position}} onError={()=>setBackup(true)} decoding="async"/>
}
