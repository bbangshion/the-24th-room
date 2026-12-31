import {Source183} from '../../components/Sources183'
import { wording } from '../../i18n/wording.js'
import {Cast} from '../../components/Cast'
import {useScreenCredits} from '../../components/useScreenCredits'
import '../../i18n/v7-copy'
import { ArrowLeft, ArrowRight, BookmarkCheck, BookOpen, Clapperboard, Disc3, Play } from 'lucide-react'
import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { dateText, kstTimestamp } from '../../app/dates'
import { href } from '../../app/routes'
import { markEra, useWav } from '../../app/wavState'
import { VideoModal } from '../../components/Cards'
import { Empty, Eyebrow, LazyImage, SectionTitle, Select, TextLink, TextSearch } from '../../components/ui'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import { dimensionIndex, releases, watchAt } from '../../data/catalog'
import { useGravityFeed } from '../../data/CompetitionFeeds'
import { useFeed } from '../../data/DataSyncService'
import { t } from '../../i18n/locale'
import { memberNames, optionsForMembers, recordText } from '../../i18n/records'
import type { MemberId, Video } from '../../data/model'
import { entryTitle, eraIndex, eraRoute, eras, matchesScene, membersOf, sceneMode, videoTime } from './eraCatalog'
import type { EraEdition, EraKind, EraRecord } from './eraCatalog'
import './era.css'

const categories:Record<EraKind,string>={signal:'SIGNAL',stage:'공식 영상',gravity:'Gravity',release:'음반',event:'공연'}
const all=['all','전체'] as const

function FirstVisit() {
  const [member,setMember]=useState<MemberId>('S01')
  return <section className="era-guide">
    <SectionTitle tag="FIRST VISIT" title={t('입덕 가이드')}/>
    <p>{t('24명이 펼치는 디멘션의 기록')}</p>
    <div className="era-guide-grid">
      <article><BookOpen size={21} aria-hidden/><h3>{t('멤버부터')}</h3><p>{t('최애 멤버의 프로필, 전시실, 사진과 직캠')}</p>
        <Select label={t('멤버')} value={member} onChange={value=>setMember(value as MemberId)} choices={optionsForMembers()}/>
        <div className="inline-actions"><TextLink href={href('members',member)}>{t('프로필')}</TextLink><TextLink href={href('exhibition',member)}>{t('전시 입장')}</TextLink></div>
      </article>
      <article><Disc3 size={21} aria-hidden/><h3>{t('음악부터')}</h3><p>{t('첫 완전체 앨범과 활동 당시의 영상')}</p>
        <TextLink href={eraRoute('assemble24','album')}>ASSEMBLE24</TextLink>
        <TextLink href={href('archive','discography')}>{t('디스코그래피')}</TextLink>
      </article>
      <article><Clapperboard size={21} aria-hidden/><h3>{t('세계관부터')}</h3><p>{t('Gravity에서 디멘션과 곡이 정해진 과정')}</p>
        <TextLink href={eraRoute('msnz','gravity-announcement')}>Beyond Beauty</TextLink>
        <TextLink href={href('archive','dimensions')}>{t('디멘션 보기')}</TextLink>
      </article>
    </div>
    <p><TextLink href={eraRoute('msnz')}>{t('활동기 다시 보기')}</TextLink></p>
  </section>
}

function ShowComparison({edition}:{edition:EraEdition}) {
  const gravity=useGravityFeed()
  const latest=useFeed('latest')
  return <section className="era-shows">
    <SectionTitle tag="SEOUL" title={t('회차 비교')}/>
    <p className="feed-note">{t('공연 공지 및 앙코르 투표 기록')}</p>
    <div className="era-show-grid">{edition.shows?.map(show=>{
      const row=edition.records.find(record=>record.id===show.event)!
      const event=latest.value.events.find(record=>record.id===row.ref)
      return <article key={row.id}>
        <Eyebrow>{dateText(row.date)}</Eyebrow><h3>{entryTitle(row.title)}</h3>
        {event && <TextLink external href={event.source}>{t('공연 공지')}</TextLink>}
        <ol>{show.polls.map(id=>{
          const entry=edition.records.find(record=>record.id===id)!
          const vote=gravity.value?.items.find(record=>record.id===entry.ref)
          return <li key={id}><TextLink href={href('archive','gravity',undefined,entry.ref)}>{entryTitle(entry.title)}</TextLink>
            {vote && <p>{t('투표 결과')} <strong>{recordText(vote.result)}</strong></p>}</li>
        })}</ol>
      </article>
    })}</div>
  </section>
}

function EvidenceLinks({entry}:{entry:EraRecord}) {
  const isEvent=entry.kind==='event'
  const latest=useFeed('latest').value
  const live=useGravityFeed(entry.kind==='gravity').value
  if(entry.kind==='gravity'){
    const vote=live?.items.find(record=>record.id===entry.ref)
    return <>
      {vote && <div className="era-vote">
        <Eyebrow>{t('투표 결과')}</Eyebrow><strong>{recordText(vote.result)}</strong>
        <span>{kstTimestamp(vote.start)} – {kstTimestamp(vote.end)}</span>
      </div>}
      <TextLink href={href('archive','gravity',undefined,entry.ref)}>{t('투표 아카이브')}</TextLink>
      {vote && <Source183 group="ERA REPLAY" url={vote.source} label={recordText(vote.title)}/>}
    </>
  }
  if (entry.kind==='release') {
    const release=releases.find(row=>row.id===entry.ref)
    return <><TextLink href={href('archive','discography',{release:entry.ref})}>{t('디스코그래피')}</TextLink>
      {release && <Source183 group="ERA REPLAY" url={release.source} label={recordText(release.title)}/>}</>
  }
  if (isEvent) {
    const event=latest.events.find(row=>row.id===entry.ref)
    return <><TextLink href={href('archive','schedule',{date:entry.date,event:entry.ref})}>{t('전체 일정')}</TextLink>
      {event && <TextLink href={event.source} external>{t('공연 공지')}</TextLink>}</>
  }
  return <TextLink href={watchAt(entry.ref)+(entry.seconds?'&t='+entry.seconds+'s':'')} external>{t('전체 영상 열기')}</TextLink>
}

function EraTimeline({edition,chapter,view}:{edition:EraEdition;chapter:string|null;view:string}) {
  const [filter,setFilter]=useState('all')
  const [member,setMember]=useState('all')
  const [query,setQuery]=useState('')
  const deferred=useDeferredValue(query)
  const cast=useScreenCredits()
  const [playing,setPlaying]=useState<EraRecord|null>(null)
  const detail=useRef<HTMLElement>(null)
  const progress=useWav().eras?.[edition.id]
  const base=edition.records
  const filtered=base.filter(row=>(view!=='scenes' || sceneMode(row)) && (filter==='all' || row.kind===filter) &&
    (member==='all' || membersOf(row).includes(member as MemberId)) && matchesScene(row,deferred))
  const selected=filtered.find(row=>row.id===chapter) || filtered.find(row=>row.id===progress?.last) || filtered[0]
  const selectedId=selected?.id
  const completed=selectedId && Boolean(progress?.seen.includes(selectedId))
  const count=base.filter(row=>progress?.seen.includes(row.id)).length
  const index=filtered.findIndex(row=>row.id===selectedId)
  useEffect(()=>{if(selectedId && view!=='compare') markEra(edition.id,selectedId)},[edition.id,selectedId,view])
  const jump=(id:string)=>eraRoute(edition.id,id,view==='scenes'?'scenes':undefined)
  const openChapter=()=>detail.current?.scrollIntoView({block:'start',behavior:'instant'})
  const film=playing?{
    id:playing.ref,title:entryTitle(playing.title),kind:playing.kind==='signal'?'signal':'official',
    date:playing.date,channel:'tripleS official',official:true,members:cast[playing.ref]||membersOf(playing),
  } satisfies Video:null

  if(view==='compare')return <ShowComparison edition={edition}/>
  return <section>
    <div className="era-toolbar">
      <TextSearch label={t('장면 검색어')} value={query} onChange={setQuery} placeholder={t('멤버·영상 제목·활동기')}/>
      <Select label={t('멤버')} value={member} onChange={setMember} choices={[all,...optionsForMembers()]}/>
      {view!=='scenes' && <Select label={t('자료 유형')} value={filter} onChange={setFilter}
        choices={[all,...Object.entries(categories).map(([key,label])=>[key,label] as const)]}/>}
    </div>
    <div className="era-register">
      <div><p>{t('{0} / {1} 기록 완료',count,base.length)}</p><progress value={count} max={base.length} aria-label={t('활동기 기록')}/></div>
      {progress && <TextLink href={eraRoute(edition.id,progress.last)}>{t('이어서 보기')}</TextLink>}
    </div>
    {selected?<div className="era-spread">
      <section className="era-detail" ref={detail} aria-labelledby="era-chapter-title">
        {sceneMode(selected) && <button type="button" className="era-film" onClick={()=>setPlaying(selected)} aria-label={t('동영상 재생')}>
          <VideoThumbnail id={selected.ref}/><span className="video-play"><Play size={18} aria-hidden/></span>
        </button>}
        <div className="era-detail-copy">{sceneMode(selected)&&<Cast key={selected.ref} video={{members:cast[selected.ref]||membersOf(selected)}}/>}
          <div className="mini-meta">{t(categories[selected.kind])} <time dateTime={selected.date}>{dateText(selected.date)}</time></div>
          <h3 id="era-chapter-title">{entryTitle(selected.title)}</h3>
          {selected.note && <p>{entryTitle(selected.note)}</p>}
          {membersOf(selected).length>0 && membersOf(selected).length<24 && <p className="era-members">{selected.kind==='gravity' && selected.members && t('후보 포함')+' '}{memberNames(membersOf(selected))}</p>}
          {selected.seconds!==undefined && <button type="button" className="button outline" onClick={()=>setPlaying(selected)}><Play size={15} aria-hidden/>{t('{0}부터 재생',videoTime(selected.seconds))}</button>}
          <div className="inline-actions"><EvidenceLinks entry={selected}/>
            {selected.unit && <TextLink href={href('archive','dimensions',{dimension:selected.unit})}>{t('디멘션 보기')}</TextLink>}</div>
          <button type="button" className="button outline" aria-pressed={Boolean(completed)} onClick={()=>markEra(edition.id,selected.id,true)}>
            <BookmarkCheck size={16} aria-hidden/>{t(completed?'완료 취소':'기록 완료')}</button>
        </div>
        <nav className="era-pace" aria-label={t('활동기 기록 목록')}>
          {filtered[index-1]?<a href={jump(filtered[index-1].id)} onClick={openChapter} className="text-link">{t('이전 기록')}</a>:<span/>}
          {filtered[index+1] && <a href={jump(filtered[index+1].id)} onClick={openChapter} className="text-link">{t('다음 기록')}</a>}
        </nav>
      </section>
      <ol className="era-timeline" aria-label={t('활동기 기록 목록')}>
        {filtered.map(row=><li key={row.id}><a href={jump(row.id)} onClick={openChapter} aria-current={row.id===selectedId?'step':undefined}>
          <time dateTime={row.date}>{dateText(row.date)}</time><div><span>{t(categories[row.kind])}{row.unit?' '+row.unit:''}</span><strong>{entryTitle(row.title)}</strong></div>
          {progress?.seen.includes(row.id)?<BookmarkCheck size={16} aria-hidden/>:null}
        </a></li>)}
      </ol>
    </div>:<Empty action={<button className="button outline" type="button" onClick={()=>{setQuery('');setMember('all');setFilter('all')}}>{t('필터 초기화')}</button>}>{t('맞는 자료가 없어요')}</Empty>}
    {film && <VideoModal video={film} startAt={playing?.seconds} onClose={()=>setPlaying(null)}/>}
  </section>
}

export function EraJournal() {
  const wav=useWav()
  const current=Object.entries(wav.eras ?? {}).filter(([id])=>eraIndex.has(id)).sort((a,b)=>b[1].updatedAt.localeCompare(a[1].updatedAt))
  return <section className="era-journal">
    <SectionTitle tag="ERA REPLAY" title={t('활동기 기록')}><TextLink href={eraRoute('msnz')}>{t('활동기 다시 보기')}</TextLink></SectionTitle>
    {current.length?<ul className="record-links">{current.map(([id,record])=>{
      const edition=eraIndex.get(id)!
      const chapter=edition.records.find(row=>row.id===record.last)
      const seen=edition.records.filter(row=>record.seen.includes(row.id)).length
      return <li key={id}><a href={eraRoute(id,chapter?.id)}><span><strong>{wording(edition.title)}</strong>{chapter?' '+entryTitle(chapter.title):''}</span>
        <span>{seen} / {edition.records.length}</span></a></li>
    })}</ul>:<Empty>{t('아직 열어본 활동기가 없어요')}</Empty>}
  </section>
}

export default function EraReplay({query}:{query:URLSearchParams}) {
  const edition=eraIndex.get(query.get('edition') ?? '') ?? eras[0]
  const view=query.get('view') ?? 'timeline'
  const active=view==='scenes' || view==='compare' && edition.shows ? view : 'timeline'
  if (view==='guide')return <FirstVisit/>
  return <div className="era-replay">
    <div className="era-banner">
      <div><Eyebrow>{edition.kicker}</Eyebrow><h2>{wording(edition.title)}</h2><p>{entryTitle(edition.intro)}</p>
        <TextLink href={href('archive','era',{view:'guide'})}>{t('입덕 가이드로 이동')}</TextLink></div>
      <a className="era-cover" href={edition.artworkSource} target="_blank" rel="noopener noreferrer">
        <LazyImage src={edition.artwork} alt={t('{0} 앨범 표지',edition.title)} label={edition.title} aspect="1"/>
      </a>
    </div>
    <nav className="era-editions" aria-label={t('활동기 선택')}>{eras.map(row=>
      <a href={eraRoute(row.id)} key={row.id} aria-current={row.id===edition.id?'page':undefined}><small>{row.kicker}</small><strong>{wording(row.title)}</strong></a>)}</nav>
    {edition.columns && <div className="era-columns">{edition.columns.map(id=>{
      const unit=dimensionIndex.get(id)
      return unit && <a href={href('archive','dimensions',{dimension:id})} key={id}><strong>{wording(unit.title)}</strong><span>{memberNames(unit.members)}</span></a>
    })}</div>}
    <nav className="tabs" aria-label="ERA REPLAY">
      <a href={eraRoute(edition.id)} aria-current={active==='timeline'?'page':undefined}>{t('활동기 다시 보기')}</a>
      <a href={eraRoute(edition.id,undefined,'scenes')} aria-current={active==='scenes'?'page':undefined}>{t('장면 찾기')}</a>
      {edition.shows && <a href={eraRoute(edition.id,undefined,'compare')} aria-current={active==='compare'?'page':undefined}>{t('회차 비교')}</a>}
    </nav>
    <p className="feed-note">{t(active==='scenes'?'공식 영상의 장면과 공개일':'공개일과 투표 공연 날짜를 기록별로 표시')}</p>
    <EraTimeline key={edition.id+active} edition={edition} chapter={query.get('chapter')} view={active}/>
  </div>
}
