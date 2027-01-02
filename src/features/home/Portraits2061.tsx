import { useState, type CSSProperties } from 'react'
import { href } from '../../app/routes'
import { LazyImage } from '../../components/ui'
import { members } from '../../data/catalog'
import { currentPortrait } from '../../data/currentPortrait'
import { memberName } from '../../i18n/records'
import { albumPortrait, focusPoint, preferredCover } from '../members/portraitSet205'

export default function Portraits(){
  const [looks]=useState(()=>members.map(preferredCover))
  return <div className="proof206">{members.map((m,index)=>{
    const selected=looks[index],portrait=currentPortrait(m.id)
    return <a key={m.id} href={href('members',m.id)} aria-label={m.id+' '+memberName(m)}
      style={{'--crop-x':focusPoint(m,selected)} as CSSProperties}>
      <LazyImage src={selected?albumPortrait(m,selected):portrait.image}
        backup={selected?portrait.image:portrait.high} alt="" label={m.id}/>
      <span data-name={memberName(m)}>{m.id}</span>
    </a>
  })}</div>
}
