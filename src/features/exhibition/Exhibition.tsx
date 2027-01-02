import './gallery210.css'
import { StepLabel205 } from '../StepLabel205'
import { wording } from '../../i18n/wording.js'
import SectionArt from '../../components/SectionArt'
import './section.css'
import { Caption, Picker, ExhibitImage, Reviewed } from './PortraitPicker'
import { portraitsFor, selectedPortrait, roomArchive, type Print, type Edition } from './portraitBook'
import {registerCopy as addCaptions} from '../../i18n/locale'
import roomCopy from '../../i18n/room-copy.json'
import { memberName, nameFor, recordText } from '../../i18n/records'
import { getLocale, t } from '../../i18n/locale'
import { Check, Download, Headphones, Map, Shuffle, Ticket, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { byId } from '../../../museum/src/registry.js'
import { attachStage } from '../../../museum/src/stage.js'
import { dateText } from '../../app/dates'
import { savePrint } from '../../app/export'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { flagRoom, issueTicket, useWav } from '../../app/wavState'
import type { VisitorTicket } from '../../app/wavState'
import { PhotoCard, PhotoModal } from '../../components/Cards'
import { Empty, External, Eyebrow, Heading, Modal, SectionTitle, TextLink, styleVar } from '../../components/ui'
import { memberIndex, members } from '../../data/catalog'
import { asset, useFeed } from '../../data/DataSyncService'
import type { Member, MemberId, Photo } from '../../data/model'
import { useEditorialAudio } from '../audio/EditorialAudioPlayer'

const artworks = import.meta.glob('../../../museum/src/rooms/s[0-9][0-9].js')
const zones=[['FIRST LIGHT','S01–S06'],['RESONANCE','S07–S12'],['ORBIT','S13–S18'],['AFTERGLOW','S19–S24']]
const memoryName = (id?:MemberId) => id?memberIndex.get(id)?.ko || id:t('전체 전시')
const museum = (path: string) => `${asset('museum/index.html')}?lang=${getLocale()}#/${path}`

function TicketDesk({member,onClose}:{member?:Member;onClose:()=>void}) {
  const wav=useWav()
  const [nickname,setNickname]=useState(wav.tickets[0]?.nickname || '')
  const [ticket,setTicket]=useState<VisitorTicket|null>(null)
  const [error,setError]=useState('')
  const [saved,setSaved]=useState(false)
  return <Modal label={t('전시 관람권')} onClose={onClose}>
    {ticket ? <><div className="ticket-paper"><Eyebrow>THE 24TH ROOM ADMISSION</Eyebrow><h3>{ticket.nickname}</h3><dl><div><dt>{t('관람일')}</dt><dd>{dateText(ticket.date)}</dd></div><div><dt>{t('전시실')}</dt><dd>{memoryName(ticket.room)}</dd></div><div><dt>{t('티켓 번호')}</dt><dd>{ticket.id}</dd></div></dl></div>
      <div className="inline-actions"><button type="button" className="button primary" onClick={async()=>{
        const ok=await savePrint(`${ticket.id}.png`,'The 24th Room','VISITOR ADMISSION',[
          [t('관람자'),ticket.nickname],[t('관람일'),dateText(ticket.date)],[t('전시실'),memoryName(ticket.room)],[t('티켓 번호'),ticket.id],[t('관람 스탬프'),`${ticket.visits} / 24`],
        ],'CREATED BY @bbangshion')
        setSaved(ok);setError(ok?'':'이 기기에서 PNG를 만들 수 없어요')
      }}><Download size={17} aria-hidden/>{t('PNG 저장')}</button><a className="text-link" href={href('my')} onClick={onClose}>{t('MY WAV에서 보기')}</a></div>
      {saved && <p className="feed-note" role="status">{t('관람권 PNG를 만들었어요')}</p>}</> :
      <form className="stacked-form" onSubmit={event=>{event.preventDefault();const newTicket=issueTicket(nickname,member?.id);if(newTicket){setTicket(newTicket);setError('')} else setError('닉네임을 입력해 주세요')}}>
        <label className="field"><span>{t('관람자 닉네임')}</span><input value={nickname} onChange={event=>setNickname(event.target.value)} maxLength={32} required autoComplete="nickname"/></label>
        <div className="inline-actions"><span>{member?`${member.id} ${member.room.title}`:t('스물네 개의 전시실')}</span><button className="button primary" type="submit"><Ticket size={17} aria-hidden/>{t('관람권 발급')}</button></div>
      </form>}
    {error && <p role="alert">{t(error)}</p>}
  </Modal>
}

function RoomStage({member,print}: {member:Member;print:Print}) {
  const area=useRef<HTMLDivElement>(null)
  const range=useRef<HTMLInputElement>(null)
  const [failed,setFailed]=useState(false)
  const audio=useEditorialAudio()
  const locale=getLocale()
  const letter=locale==='ko'?member.room.action:byId[member.id.toLowerCase()]?.action[locale] || member.room.action
  useEffect(()=>{
    const controller=new AbortController()
    const section=area.current
    const control=range.current
    const studio=byId[member.id.toLowerCase()]
    const load = artworks[`../../../museum/src/rooms/${studio.id}.js`]
    void load().then(scene=>{
      if (controller.signal.aborted || !section || !control) return
      attachStage({area:section,range:control,room:studio,scene,signal:controller.signal,onError:()=>setFailed(true),onValue:undefined})
    }).catch(()=>{if(!controller.signal.aborted) setFailed(true)})
    return ()=>controller.abort()
  },[member])
  return <div className="room-stage-wrap">
    <div className="room-stage" ref={area} style={styleVar('--room-accent',member.room.accent)}>
      <canvas aria-hidden="true" hidden={failed}/><div className="stage-picture"><ExhibitImage member={member} print={print} hero/></div>
      <button type="button" className="stage-handle" aria-label={t('{0} 조절점',letter)} hidden tabIndex={-1}><span/></button>
    </div>
    <div className="stage-controls">
      <label className="field range-field"><span>{recordText(letter)}</span><input ref={range} type="range" min={0} max={byId[member.id.toLowerCase()].artwork==='shutter'?11:100}
        defaultValue={Math.round(member.room.rest*(byId[member.id.toLowerCase()].artwork==='shutter'?11:100))} disabled={failed}/></label>
      <button type="button" className="button outline sound-button" aria-pressed={audio.playing} disabled={audio.pending} onClick={()=>void audio.toggle()}>{audio.playing?<Headphones size={16} aria-hidden/>:<VolumeX size={16} aria-hidden/>}{audio.playing?t('공간음 켜짐'):t('공간음 켜기')}</button>
      {audio.playing && <label className="field range-field volume-field"><span>{t('공간음 크기')}</span><input type="range" min="0" max="1" step="0.01" value={audio.volume} onChange={event=>audio.setVolume(Number(event.target.value))}/></label>}
    </div>
    {failed && <p className="feed-note" role="status">{t('전시 사진을 정지 화면으로 표시 중')}</p>}
  </div>
}

function IndividualRoom({member,openTicket,edition,change}:{member:Member;openTicket:()=>void;edition:Edition;change:(v:Edition)=>void}) {
  const wav=useWav()
  const latest=useFeed('latest').value
  const [selection,setSelection]=useState<Photo|null>(null)
  const swipe=useRef<{x:number;y:number}|null>(null)
  const prev=members[(member.index+22)%24]
  const next=members[member.index%24]
  const locale=getLocale()
  const catalogueCopy=roomCopy[member.id as keyof typeof roomCopy]
  const material=locale==='ko'?member.room.material:catalogueCopy?.[locale]?.material ?? member.room.material
  const essay=locale==='ko'?member.room.essay:catalogueCopy?.[locale]?.essay ?? member.room.essay
  const note:string=locale==='ko'?member.room.note:byId[member.id.toLowerCase()]?.note[locale] || member.room.note
  const [archive,setArchive]=useState(false)
  const prints=portraitsFor(member,latest)
  const print=selectedPortrait(prints,edition)
  const personal=prints.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''))
  const history=roomArchive(member,latest)
  const record=archive?history:personal
  const enlarge=(p:Photo)=>{setArchive(false);setSelection(p)}
  const stamped=!!wav.stamps[member.id]
  const roomAudio=useEditorialAudio()
  useEffect(()=>{flagRoom(member.id)},[member.id])
  return <div className="wrap page exhibition-room" style={styleVar('--room-accent',member.room.accent)}>
    <div className="room-navigation"><a className="text-link" href={href('exhibition')}><Map aria-hidden size={17}/>{t('전시 평면도')}</a><span>ROOM {member.id.slice(1)} / 24</span><div>
      <a className="icon-button" aria-label={t('이전 방 {0}',memberName(prev))} href={href('exhibition',prev.id)}><StepLabel205 action="prev"/></a>
      <a className="icon-button" aria-label={t('다음 방 {0}',memberName(next))} href={href('exhibition',next.id)}><StepLabel205 action="next"/></a></div></div>
    <div className="room-layout" onTouchStart={event=>{
      swipe.current=null
      if (event.touches.length!==1 || (event.target instanceof Element && event.target.closest('button,input,a,select,summary'))) return
      const point=event.touches[0]
      if (point.clientX<22 || point.clientX>window.innerWidth-22 || point.clientY>window.innerHeight-68 && window.innerWidth<=700) return
      swipe.current={x:point.clientX,y:point.clientY}
    }}
      onTouchCancel={()=>{swipe.current=null}} onTouchEnd={event=>{const start=swipe.current;swipe.current=null;if(!start)return;const p=event.changedTouches[0];const dx=p.clientX-start.x;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(p.clientY-start.y)*1.6) window.location.hash=href('exhibition',(dx<0?next:prev).id)}}>
      <div className="epDisplay">
        <Picker edition={print.edition as Edition} change={change} official={prints.some(p=>p.edition==='official')}/>
        <RoomStage member={member} print={print}/>
        <Caption print={print} open={enlarge}/>
      </div>
      <article className="room-copy"><Eyebrow>{member.id} {memberName(member)}</Eyebrow><h1 tabIndex={-1}>{wording(member.room.title)}</h1><div className="room-note">{note.split('\n').map(line=><p key={line}>{recordText(line)}</p>)}</div>
        {material && <p className="room-material">{recordText(material)}</p>}
        <div className="inline-actions"><button type="button" className="button primary" aria-pressed={stamped} onClick={()=>{flagRoom(member.id,true);if(!stamped)roomAudio.playStamp(member.id)}}><Check size={17} aria-hidden/>{stamped?t('관람 완료'):t('관람 스탬프 찍기')}</button>
          <button type="button" className="button outline" onClick={openTicket}><Ticket size={17} aria-hidden/>{t('관람권')}</button></div>
        <div className="inline-actions"><TextLink href={href('members',member.id)}>{t('멤버 아카이브')}</TextLink><Reviewed/></div>
      </article>
    </div>
    <section className="room-collection"><SectionTitle tag="ROOM COLLECTION" title={t('전시 자료')}><TextLink href={museum(member.id.toLowerCase())}>{t('원본 전시판')}</TextLink></SectionTitle>
      <div className="epShelf" role="group" aria-label={t('전시 자료 종류')}>
        <button type="button" aria-pressed={!archive} onClick={()=>setArchive(false)}>{t('개인 사진')} <span>{personal.length}</span></button>
        <button type="button" aria-pressed={archive} onClick={()=>setArchive(true)}>{t('공연·기록')} <span>{history.length}</span></button>
      </div>
      <div className="room-gallery media-grid" data-portraits={!archive}>{record.map(photo=>
        <div key={photo.id} className="epCard" data-series={photo.era}>
          <PhotoCard photo={'preview' in photo&&typeof photo.preview==='string'?{...photo,original:photo.preview}:photo} open={()=>setSelection(photo)}/>
        </div>
      )}</div>
      {essay.length>0&&<details className="outline-details"><summary>{t('큐레이터 노트')}</summary>{essay.map(line=><p key={line}>{recordText(line)}</p>)}</details>}
    </section>
    {selection && <PhotoModal photo={selection} photos={record} select={setSelection} onClose={()=>setSelection(null)}/>}
  </div>
}

export default function Exhibition({route}: {route:IntranetRoute}) {
  const wav=useWav()
  const [desk,setDesk]=useState(false)
  const [mode,setMode]=useState<'plan'|'portraits'>('plan')
  const latest=useFeed('latest').value
  const [edition,change]=useState<Edition>('new')
  const current=memberIndex.get(route.part?.toUpperCase() as MemberId)
  const visited=Object.keys(wav.stamps).length
  const randomRoom=()=>{
    const unseen=members.filter(member=>!wav.stamps[member.id])
    const candidates=unseen.length?unseen:members
    window.location.hash=href('exhibition',candidates[Math.floor(Math.random()*candidates.length)].id)
  }
  if (current) return <><IndividualRoom key={current.id} member={current} edition={edition} change={change} openTicket={()=>setDesk(true)}/>{desk && <TicketDesk member={current} onClose={()=>setDesk(false)}/>}</>
  const roster=new globalThis.Map(members.map(member=>[member.id,portraitsFor(member,latest)]))
  const official=Array.from(roster.values()).every(rows=>rows.some(p=>p.edition==='official'))
  const chosen=(member:Member)=>selectedPortrait(roster.get(member.id)!,edition==='official'&&!official?'new':edition)
  return <div className="wrap page exhibition-index">
    <Heading art={<SectionArt kind="exhibition"/>} tag="DIGITAL EXHIBITION" title="THE 24TH ROOM" description={t('스물네 명에게 한 방씩 내어줬어요. 누구의 방부터 열어볼까요?')}/>
    {route.part && <Empty action={<a className="text-link" href={href('exhibition')}>{t('평면도로 돌아가기')}</a>}>{t('해당 전시실을 찾을 수 없어요')}</Empty>}
    <div className="exhibition-bar">
      <div className="gallery-pass" aria-hidden="true"><span>THE 24TH ROOM</span>Gallery <em>Pass</em></div>
      <div className="progress-block"><label htmlFor="room-progress">{t('관람 스탬프')+ ' '}<strong>{visited} / 24</strong></label><progress id="room-progress" value={visited} max={24}/></div>
      <div className="inline-actions"><button type="button" className="button primary" onClick={()=>setDesk(true)}><Ticket size={17} aria-hidden/>{t('관람권 발급')}</button>
        <button type="button" className="button outline" onClick={randomRoom}><Shuffle size={16} aria-hidden/>{t('무작위 입장')}</button>
        {wav.lastRoom && <a className="button primary" href={href('exhibition',wav.lastRoom)}>{t('이어서 관람')}</a>}</div></div>
    {visited===24 && <div className="completion"><Check size={25} aria-hidden/><div><h2>{t('스물네 개의 방을 모두 둘러봤어요')}</h2><TextLink href={museum('ending')}>{t('완주 전시 보기')}</TextLink></div></div>}
    <div className="section-heading plan-heading"><div><Eyebrow>FLOOR PLAN</Eyebrow><h2>{t('전시 평면도')}</h2></div><div className="tabs" role="group" aria-label={t('전시실 보기 방식')}><button type="button" onClick={()=>setMode('plan')} aria-pressed={mode==='plan'}>{t('평면도')}</button><button type="button" onClick={()=>setMode('portraits')} aria-pressed={mode==='portraits'}>{t('초상 보기')}</button></div></div>
    <div className="epIndexTools">
      <Picker edition={edition==='official'&&!official?'new':edition} change={change} official={official}/>
      <Reviewed/>
    </div>
    {mode==='plan' ? <div className="floor-plan">{zones.map(([name,range],index)=><section className="plan-wing" aria-label={`${range} ${name}`} key={name}>
      <div className="plan-wing-label"><span>{name}</span><span>{range}</span></div><div className="plans">{members.slice(index*6,index*6+6).map(member=><a key={member.id} className="plan-room" href={href('exhibition',member.id)} style={styleVar('--room-accent',member.room.accent)}>
        <ExhibitImage member={member} print={chosen(member)} decorative/><span className="plan-code">{member.id}{wav.stamps[member.id] && <Check size={13} aria-label={t('관람 완료')}/>}</span><strong>{wording(member.room.title)}</strong><small>{memberName(member)}</small>
      </a>)}</div></section>)}</div> : <div className="member-grid">{members.map(member=><a href={href('exhibition',member.id)} key={member.id} className="member-card"><ExhibitImage member={member} print={chosen(member)}/><div className="member-card-info"><span className="eyebrow">{member.id}</span><strong>{wording(member.room.title)}</strong><span>{memberName(member)}</span>{chosen(member).date&&<time dateTime={chosen(member).date}>{dateText(chosen(member).date)}</time>}</div></a>)}</div>}
    <div className="exhibit-footer"><TextLink href={museum('exhibition/andless')}>{t('ANDLESS 원본 전시판')}</TextLink><TextLink href={museum('atrium')}>{t('기존 특별전 및 소장 컬렉션')}</TextLink><TextLink href={href('my','share')}>{t('내 전시와 컬렉션 공유')}</TextLink><External href="https://www.triples-official.jp/profile/" className="credit">{t('공식 프로필')}</External></div>
    {desk && <TicketDesk onClose={()=>setDesk(false)}/>}
  </div>
}

addCaptions({
  "스물네 명에게 한 방씩 내어줬어요. 누구의 방부터 열어볼까요?": [
    "A room for each member. Whose will you open first?",
    "ひとりにひと部屋。誰の部屋から開けてみますか？", "스물네 명의 방 중 어디부터 들러볼까요?"
  ]
})
