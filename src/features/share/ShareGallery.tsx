import './captions'
import { wording } from '../../i18n/wording.js'
import { useMemo,useState } from 'react'
import { dateText } from '../../app/dates'
import { useWav } from '../../app/wavState'
import { MemberPortrait } from '../../components/Cards'
import { ObjektCard,ObjektModal } from '../objekt/ObjektCards'
import { Empty,Pagination,SectionTitle,formatted,usePagination } from '../../components/ui'
import { memberIndex } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import type { MemberId,Objekt } from '../../data/model'
import { t,uiCopy } from '../../i18n/locale'
import { nameFor } from '../../i18n/records'
import { matchSharedWav } from './shareModel'
import type { SharedExhibit,SharedWav } from './shareModel'

function ExhibitPreview({ exhibit }: {exhibit:SharedExhibit}) {
  return <section className="share-exhibit" data-paper={exhibit.paper}>
    <SectionTitle tag="PERSONAL EXHIBITION" title={uiCopy(exhibit.title) || t('공유 전시관')}/>
    {exhibit.intro && <p>{uiCopy(exhibit.intro)}</p>}
    <ol className="share-stops">{exhibit.stops.map(stop=><li key={stop}>
      {stop.split('-').map(id=>{
        const member=memberIndex.get(id.toUpperCase() as MemberId)
        return member?<article key={id}><MemberPortrait member={member}/><span className="mini-meta">{member.id} {nameFor(member.id)}</span><strong>{wording(member.room.title)}</strong></article>:null
      })}
    </li>)}</ol>
    {exhibit.music && <p className="mini-meta">{t('선택된 공간음')} {nameFor(exhibit.music.toUpperCase() as MemberId)}</p>}
  </section>
}

type Mode = 'owned'|'wish'|'guestToMe'|'meToGuest'
const labels: Record<Mode,string> = {
  owned:'공유 소장',wish:'공유 위시',guestToMe:'상대 소장과 내 위시',meToGuest:'내 소장과 상대 위시',
}

export function ShareGallery({ shared }: {shared:SharedWav}) {
  const {value:archive}=useFeed('archive')
  const personal=useWav()
  const [mode,setMode]=useState<Mode>('owned')
  const [compare,setCompare]=useState(false)
  const [detail,setDetail]=useState<Objekt|null>(null)
  const byId=useMemo(()=>new Map(archive.objekts.map(item=>[item.id,item])),[archive.objekts])
  const matches=useMemo(()=>compare?matchSharedWav({owned:Object.keys(personal.owned),wish:Object.keys(personal.wish)},shared):undefined,[compare,personal.owned,personal.wish,shared])
  const ids=mode==='owned'||mode==='wish'?shared[mode]:matches?.[mode] ?? []
  const page=usePagination(ids,mode,16)
  const modes: Mode[]=matches?['owned','wish','guestToMe','meToGuest']:['owned','wish']
  return <section className="share-gallery" aria-label={t('읽기 전용 공유 기록')}>
    <div className="share-view-label"><span className="eyebrow">READ ONLY</span><strong>{t('읽기 전용 공유 기록')}</strong>
      {shared.since && <span className="mini-meta">{t('입덕일')} {dateText(shared.since)}</span>}</div>
    {shared.exhibition && <ExhibitPreview exhibit={shared.exhibition}/>}
    <SectionTitle tag="SHARED OBJEKTS" title={t('공유 컬렉션')}/>
    <div className="inline-actions share-compare">
      <button type="button" className="button outline" aria-pressed={compare} onClick={()=>{setCompare(!compare);setMode(compare?'owned':'guestToMe')}}>{t(compare?'교차 비교 닫기':'내 위시와 교차 비교')}</button>
      {matches && <span role="status" className="mini-meta">{t('교환 후보 {0}점 / {1}점',matches.guestToMe.length,matches.meToGuest.length)}</span>}
    </div>
    <div className="tabs" role="group" aria-label={t('공유 컬렉션 분류')}>{modes.map(item=><button type="button" key={item} aria-pressed={mode===item} onClick={()=>setMode(item)}>
      {t(labels[item])} {formatted(item==='owned'||item==='wish'?shared[item].length:matches?.[item].length ?? 0)}
    </button>)}</div>
    {ids.length?<div className="objekt-grid" ref={page.section}>{page.rows.map(id=>{
      const item=byId.get(id)
      return item?<ObjektCard key={id} item={item} readOnly open={()=>setDetail(item)}/>:
        <article className="share-missing" key={id}><strong>{id}</strong><span>{t('현재 도감에 없는 카드')}</span></article>
    })}</div>:<Empty>{t('이 목록에 수록된 카드가 없어요')}</Empty>}
    <Pagination page={page.page} size={page.size} total={ids.length} change={page.move}/>
    {detail && <ObjektModal item={detail} readOnly onClose={()=>setDetail(null)}/>}
  </section>
}
