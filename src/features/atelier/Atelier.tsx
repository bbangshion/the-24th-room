import { Download, Film } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { validDay, useToday } from '../../app/dates'
import { saveFile } from '../../app/export'
import { useWav } from '../../app/wavState'
import { SectionTitle, Select, Tabs } from '../../components/ui'
import { memberIndex, members } from '../../data/catalog'
import type { MemberId } from '../../data/model'
import { t, useLocale } from '../../i18n/locale'
import { optionsForMembers } from '../../i18n/records'
import { output, portraitFor, renderPrint, templates } from './print'
import type { PrintDraft, Template } from './print'
import { foilClasses, HolographicObjektCard, OrientationControl } from '../hologram/HolographicObjektCard'
import type { FoilClass } from '../hologram/HolographicObjektCard'

const names:Record<Template,string>={edition:'에디토리얼 매거진',gallery:'다크 갤러리',ticket:'홀로그램 관람 티켓',receipt:'아카이브 덕질 영수증'}
export default function Atelier() {
  const {favorites,owned,stamps,watched,tickets}=useWav()
  const today=useToday()
  const locale=useLocale()
  const [id,setId]=useState<MemberId>(favorites[0] ?? 'S01')
  const [template,setTemplate]=useState<Template>('edition')
  const [foil,setFoil]=useState<FoilClass>('First')
  const [nickname,setNickname]=useState(tickets[0]?.nickname ?? '')
  const [note,setNote]=useState('')
  const [date,setDate]=useState(today)
  const [state,setState]=useState<'idle'|'saving'|'saved'|'failed'>('idle')
  const canvas=useRef<HTMLCanvasElement>(null)
  const recording=useRef<AbortController|null>(null)
  const [motion,setMotion]=useState<'idle'|'saving'|'saved'|'failed'>('idle')
  useEffect(()=>()=>recording.current?.abort(),[])
  const member=memberIndex.get(id) ?? members[0]
  const draft=useMemo<PrintDraft>(()=>({member,template,nickname,note,date:validDay(date)?date:today,locale,figures:[
    [t('소장 Objekt'),Object.keys(owned).length],[t('관람한 전시실'),Object.keys(stamps).length],[t('시청한 영상'),Object.keys(watched).length],
  ]}),[member,template,nickname,note,date,today,locale,owned,stamps,watched])
  useEffect(()=>{
    let active=true
    let frame=0
    void Promise.all([portraitFor(draft.member),document.fonts.ready]).then(([image])=>{
      if(active) frame=requestAnimationFrame(()=>{if(canvas.current)renderPrint(canvas.current,draft,image)})
    })
    return ()=>{active=false;if(frame)cancelAnimationFrame(frame)}
  },[draft])
  async function download() {
    setState('saving')
    try {
      const [image]=await Promise.all([portraitFor(member),document.fonts.ready])
      const exportCanvas=document.createElement('canvas')
      if(!renderPrint(exportCanvas,draft,image,output.width,output.height,foil))throw new Error('Canvas unavailable')
      const blob=await new Promise<Blob|null>(resolve=>exportCanvas.toBlob(resolve,'image/png'))
      if(!blob)throw new Error('PNG unavailable')
      saveFile(`24TH-PLATFORM-${id}-${template}-${draft.date}.png`,blob)
      setState('saved')
    } catch { setState('failed') }
  }
  async function downloadMotion() {
    if(recording.current)return
    const session=new AbortController()
    recording.current=session
    setMotion('saving')
    const base=document.createElement('canvas')
    try{
      const [codec,image]=await Promise.all([import('../studio/exportMotion'),portraitFor(member),document.fonts.ready])
      session.signal.throwIfAborted()
      if(!renderPrint(base,draft,image,720,960,foil))throw new Error('Canvas unavailable')
      const result=await codec.exportMotion(base,session.signal)
      if(session.signal.aborted)return
      saveFile(`24TH-MOTION-${id}-${draft.date}.${result.extension}`,result.blob)
      setMotion('saved')
    } catch{
      if(!session.signal.aborted)setMotion('failed')
    } finally{
      base.width=0;base.height=0
      if(recording.current===session)recording.current=null
    }
  }
  return <section className="atelier">
    <SectionTitle tag="DIGITAL ATELIER" title={t('포토카드 스튜디오')}/>
    <div className="atelier-layout">
      <div className="atelier-controls">
        <Tabs label={t('포토카드 템플릿')} value={template} onChange={value=>{setTemplate(value);setState('idle')}}
          choices={templates.map(item=>[item,t(names[item])] as const)}/>
        <Select label={t('포토카드 멤버')} value={id} onChange={value=>{setId(value as MemberId);setState('idle')}} choices={optionsForMembers(locale)}/>
        <Select label={t('홀로그램 호일')} value={foil} onChange={value=>{setFoil(value as FoilClass);setState('idle')}} choices={foilClasses.map(value=>[value,value])}/>
        <OrientationControl/>
        <label className="field"><span>{t('표기할 닉네임')}</span><input value={nickname} maxLength={36} onChange={event=>{setNickname(event.target.value);setState('idle')}}/></label>
        <label className="field"><span>{t('카드에 남길 문구')}</span><textarea value={note} maxLength={110} rows={3} onChange={event=>{setNote(event.target.value);setState('idle')}}/></label>
        <label className="field"><span>{t('날짜 스탬프')}</span><input type="date" value={date} onChange={event=>{setDate(event.target.value);setState('idle')}}/></label>
        <button type="button" className="button primary" disabled={state==='saving'||motion==='saving'} onClick={download}><Download size={17} aria-hidden/>
          {state==='saving'?t('PNG 파일을 만드는 중'):t('고해상도 PNG 저장')}</button>
        <span className="mini-meta">2400 × 3200 px · PNG</span>
        <button type="button" className="button outline" disabled={motion==='saving'||state==='saving'} onClick={()=>void downloadMotion()}>
          <Film size={17} aria-hidden/>{t(motion==='saving'?'모션 포토카드를 만드는 중':'5초 모션 포토카드 저장')}</button>
        {motion==='saved' && <p role="status" className="feed-note">{t('모션 포토카드를 저장했어요')}</p>}
        {motion==='failed' && <p role="alert" className="feed-note">{t('모션 저장을 시작할 수 없어요 · PNG 저장 가능')}</p>}
        {state==='saved' && <p className="feed-note" role="status">{t('포토카드 PNG를 만들었어요')}</p>}
        {state==='failed' && <p className="feed-note" role="alert">{t('이 기기에서 PNG를 만들 수 없어요')}</p>}
      </div>
      <figure className="atelier-preview"><HolographicObjektCard klass={foil}><canvas ref={canvas} width={900} height={1200} aria-label={t('포토카드 미리보기')}/></HolographicObjektCard>
        <figcaption><span>{t(names[template])}</span><span>{id}</span></figcaption></figure>
    </div>
  </section>
}
