import { Minus, Plus, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { href } from '../../app/routes'
import { useWav } from '../../app/wavState'
import { Empty, Eyebrow, SectionTitle, Select, TextLink } from '../../components/ui'
import { dimensionIndex, dimensions, memberIndex, members } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import { t, useLocale } from '../../i18n/locale'
import { activityTitle, memberName, nameFor, optionsForMembers, recordText } from '../../i18n/records'
import { bindNetwork } from './canvas'
import type { MapView } from './canvas'
import { createGraph } from './physics'

export default function Cosmos({ initial }: {initial?:string|null}) {
  const [choice,setChoice]=useState(initial && memberIndex.has(initial as MemberId)?initial:'')
  const [unavailable,setUnavailable]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null)
  const view=useRef<MapView|null>(null)
  const locale=useLocale()
  const activeLocale=useRef(locale)
  activeLocale.current=locale
  const {theme}=useWav()
  const events=useFeed('latest').value.events
  const member=memberIndex.get(choice as MemberId), unit=dimensionIndex.get(choice)
  const shared=member?dimensions.filter(row=>row.members.includes(member.id)):unit?[unit]:[]
  const ids=new Set(shared.map(row=>row.id))
  const others=members.filter(row=>row.id!==member?.id && shared.some(dim=>dim.members.includes(row.id)))
  const records=events.filter(row=>(row.dimension && ids.has(row.dimension)) || row.id===`${member?.id.toLowerCase()}-reveal`).slice(0,8)

  useEffect(()=>{
    if(!canvas.current)return
    const controller=bindNetwork(canvas.current,createGraph(members,dimensions),setChoice,node=>
      node.kind==='member'?nameFor(node.id as MemberId,activeLocale.current):recordText(node.name,activeLocale.current))
    view.current=controller
    if(!controller)setUnavailable(true)
    return ()=>{controller?.destroy();view.current=null}
  },[])
  useEffect(()=>{view.current?.focus(choice,member?memberName(member,locale):unit?recordText(unit.title,locale):'')},[choice,member,unit,locale])
  useEffect(()=>{view.current?.colors(theme==='light')},[theme])

  return <section className="cosmos-page">
    <SectionTitle tag="COSMOS NETWORK VIEW" title={t('디멘션 관계도')}/>
    <div className="network-layout">
      <div className="network-stage">
        <canvas ref={canvas} aria-label={t('멤버와 디멘션 연결 지도')} hidden={unavailable}/>
        {unavailable && <Empty>{t('이 기기에서는 목록으로 관계를 볼 수 있어요')}</Empty>}
        <div className="network-tools" aria-label={t('지도 조작')}>
          <button type="button" className="icon-button" aria-label={t('지도 확대')} onClick={()=>view.current?.zoom(1.22)} disabled={unavailable}><Plus size={17} aria-hidden/></button>
          <button type="button" className="icon-button" aria-label={t('지도 축소')} onClick={()=>view.current?.zoom(1/1.22)} disabled={unavailable}><Minus size={17} aria-hidden/></button>
          <button type="button" className="icon-button" aria-label={t('지도 원위치')} onClick={()=>view.current?.reset()} disabled={unavailable}><RotateCcw size={16} aria-hidden/></button>
        </div>
        <p className="network-help">{t('멤버는 원 · 디멘션은 사각형 · 드래그로 이동')}</p>
      </div>
      <aside className="network-records">
        <Select label={t('지도에서 찾기')} value={choice} onChange={setChoice} choices={[[ '',t('전체 연결') ],...optionsForMembers(locale),...dimensions.map(row=>[row.id,recordText(row.title,locale)] as const)]}/>
        <div aria-live="polite" className="network-record-heading">
          <Eyebrow>{member?.id || (unit?'DIMENSION':'COSMOS')}</Eyebrow>
          <h3>{member?memberName(member,locale):unit?recordText(unit.title):t('스물네 명의 연결')}</h3>
        </div>
        {choice ? <>
          {member && <TextLink href={href('members',member.id)}>{t('멤버 개인 아카이브')}</TextLink>}
          {unit && <TextLink href={href('archive','dimensions',{dimension:unit.id})}>{t('디멘션 기록')}</TextLink>}
          <h4>{t('공통 디멘션')}</h4>
          <div className="network-links">{shared.map(row=><button className="small-link" type="button" key={row.id} onClick={()=>setChoice(row.id)}>{recordText(row.title)}</button>)}</div>
          <h4>{t('연결된 멤버')}</h4>
          <div className="network-links">{others.map(row=><button key={row.id} type="button" className="small-link" onClick={()=>setChoice(row.id)}>{memberName(row,locale)}</button>)}</div>
          {records.length>0 && <><h4>{t('활동 연대기')}</h4><ul className="network-events">{records.map(row=><li key={row.id}>
            <time dateTime={row.date}>{row.date}</time><TextLink href={href('archive','schedule',{date:row.date,event:row.id})}>{activityTitle(row)}</TextLink>
          </li>)}</ul></>}
        </>:<p>{t('멤버나 디멘션을 고르면 함께한 유닛과 활동이 표시돼요')}</p>}
      </aside>
    </div>
  </section>
}
