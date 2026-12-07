import '../../i18n/v7-nav'
import { memberNames, nameFor, optionsForMembers, recordText } from '../../i18n/records'
import { t } from '../../i18n/locale'
import { ArrowUpRight } from 'lucide-react'
import { lazy, Suspense, useDeferredValue, useMemo, useState } from 'react'
import { dateText } from '../../app/dates'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { PhotoModal, VideoModal } from '../../components/Cards'
import { ObjektModal } from '../objekt/ObjektCards'
import { ReleaseList } from '../../components/Statistics'
import { Empty, Eyebrow, FeedNote, Heading, Pagination, SectionTitle, Select, TextLink, TextSearch, formatted, usePagination } from '../../components/ui'
import { core, dimensionIndex, dimensionOptions, dimensions, eventLabels, members, releases, videoLabels } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import type { MemberId, Objekt, Photo, Video } from '../../data/model'
import { matchWords, recordIndex, searchText, sortedOptions } from '../../data/search'
import Schedule from './Schedule'
import Gravity from '../gravity/Gravity'
import { useGravityFeed } from '../../data/CompetitionFeeds'
import type { GravityRecord } from '../../data/competitions'

const EraReplay=lazy(()=>import('../era/EraReplay'))
const archiveTabs=[['search','통합 검색'],['era','활동기 다시 보기'],['dimensions','디멘션'],['gravity','Gravity'],['schedule','캘린더'],['discography','디스코그래피'],['sources','자료 출처']] as const
const tabs = new Map<string,string>(archiveTabs)
const kinds=[['all','전체 자료'],['member','멤버'],['dimension','디멘션'],['photo','사진'],['objekt','Objekt'],['video','영상'],['release','음반'],['activity','활동']] as const
const kindLabel=new Map<string,string>(kinds)
const all = ['all','전체'] as const
type Entry={id:string;kind:string;title:string;meta:string;index:string;members:MemberId[];dimension?:string;era?:string;year?:string;date?:string;url?:string;from?:string;preview?:Photo|Objekt|Video}

function Search({ params }: {params:URLSearchParams}) {
  const archive=useFeed('archive'), clips=useFeed('videos'), latest=useFeed('latest')
  const [query,setQuery]=useState(params.get('q') || '')
  const [kind,setKind]=useState(params.get('type') || 'all')
  const record=params.get('record')
  const [dismissed,setDismissed]=useState(false)
  const [member,setMember]=useState(params.get('member') || 'all')
  const [dimension,setDimension]=useState(params.get('dimension') || 'all')
  const [era,setEra]=useState(params.get('era') || 'all')
  const [year,setYear]=useState(params.get('year') || 'all')
  const [selected,setSelected]=useState<Photo|Objekt|Video|null>(null)
  const deferred=useDeferredValue(query)
  const linked=record && (kind==='photo' ? archive.value.photos.find(item=>item.id===record) :
    kind==='objekt' ? archive.value.objekts.find(item=>item.id===record) : undefined)
  const opened=selected || (!dismissed ? linked : undefined)
  const close=()=>{setSelected(null);setDismissed(true)}
  const entries=useMemo<Entry[]>(()=>[
    ...members.map(row=>({id:row.id,kind:'member',title:`${row.id} ${row.ko}`,meta:row.en,index:searchText(`${row.id} S${row.index} ${row.ko} ${row.en} ${row.fullName} ${row.fullNameEn}`),members:[row.id],dimension:row.representative,year:row.reveal.slice(0,4),url:href('members',row.id)})),
    ...dimensions.map(row=>({id:row.id,kind:'dimension',title:row.title,meta:row.highlight || dateText(row.date),index:recordIndex({...row,dimension:row.id,detail:row.highlight}),members:row.members,dimension:row.id,era:row.highlight,year:row.date.slice(0,4),url:href('archive','dimensions',{dimension:row.id})})),
    ...latest.value.events.map(row=>({id:row.id,kind:'activity',title:row.title,meta:eventLabels[row.type],index:recordIndex(row),members:row.members,dimension:row.dimension,era:row.era,year:row.date.slice(0,4),date:row.date,from:row.source})),
    ...releases.map(row=>({id:row.id,kind:'release',title:row.title,meta:row.artist,index:recordIndex({...row,detail:row.tracks.map(track=>track.title).join(' ')}),members:row.members,dimension:row.dimension,year:row.date.slice(0,4),date:row.date,from:row.source})),
    ...archive.value.photos.map(row=>({id:row.id,kind:'photo',title:row.title,meta:row.era || memberNames(row.members),index:recordIndex(row),members:row.members,dimension:row.dimension,era:row.era,year:row.date?.slice(0,4) || row.year,date:row.date,preview:row})),
    ...clips.value.items.map(row=>({id:row.id,kind:'video',title:row.title,meta:videoLabels[row.kind],index:recordIndex(row),members:row.members,dimension:row.dimension,era:row.era,year:row.date?.slice(0,4),date:row.date,preview:row})),
    ...archive.value.objekts.map(row=>({id:row.id,kind:'objekt',title:row.title,meta:`${row.season} · ${row.klass}`,index:recordIndex(row),members:row.members,dimension:row.dimension,era:row.era,year:row.date?.slice(0,4),date:row.date,preview:row})),
  ],[archive.value,clips.value,latest.value])
  const years=useMemo(()=>sortedOptions(entries.map(row=>row.year),'desc'),[entries])
  const eras=useMemo(()=>sortedOptions(entries.map(row=>row.era)),[entries])
  const rows=useMemo(()=>{
    const words=searchText(deferred).split(' ').filter(Boolean)
    return entries.filter(row=>(kind==='all'||row.kind===kind)&&(!record||row.id===record)&&(member==='all'||row.members.includes(member as MemberId))&&
      (dimension==='all'||row.dimension===dimension||(row.kind==='member'&&dimensionIndex.get(dimension)?.members.includes(row.members[0])))&&
      (era==='all'||row.era===era)&&(year==='all'||row.year===year)&&words.every(word=>row.index.includes(word)))
  },[entries,kind,member,dimension,era,year,deferred,record])
  const page=usePagination(rows,[query,kind,member,dimension,era,year].join('|'),20)
  const reset=()=>{if(record) { window.location.hash=href('archive','search'); return } setQuery('');setKind('all');setMember('all');setDimension('all');setEra('all');setYear('all')}
  return <section aria-label={t('통합 검색')}>
    <TextSearch label={t('WAV 아카이브 검색')} value={query} onChange={setQuery} placeholder={t('멤버, 디멘션, 활동 또는 영상 제목')} className="archive-search"/>
    <div className="filters archive-filters"><Select label={t('자료 유형')} value={kind} onChange={setKind} choices={kinds}/>
      <Select label={t('멤버')} value={member} onChange={setMember} choices={[all,...optionsForMembers()]}/><Select label={t('디멘션')} value={dimension} onChange={setDimension} choices={[all,...dimensionOptions]}/>
      <Select label={t('활동기')} value={era} onChange={setEra} choices={[all,...eras]}/><Select label={t('연도')} value={year} onChange={setYear} choices={[all,...years]}/>
      <button type="button" onClick={reset} className="button outline reset-button">{t('필터 초기화')}</button></div>
    <FeedNote fallback={archive.status==='fallback'||clips.status==='fallback'}/><p className="result-count" aria-live="polite">{t('검색 결과 {0}건',formatted(rows.length))}</p>
    <div className="search-results" ref={page.section}>{page.rows.map(row=>{
      const body=<><span className="meta-label">{t(kindLabel.get(row.kind) || row.kind)}</span><div><strong>{row.kind==='member' ? `${row.id} ${memberNames(row.members)}` : recordText(row.title)}</strong><span>{recordText(row.meta)}</span></div><span className="row-date">{row.date?dateText(row.date):row.year||''}</span><ArrowUpRight size={17} aria-hidden/></>
      const key=`${row.kind}:${row.id}`
      return row.preview?<button key={key} type="button" className="result-row" onClick={()=>setSelected(row.preview || null)}>{body}</button>:
        <a key={key} className="result-row" href={row.from || row.url} {...(row.from?{target:'_blank',rel:'noopener noreferrer'}:{})}>{body}</a>
    })}</div>
    {!rows.length&&<Empty action={<button type="button" className="button outline" onClick={reset}>{t('필터 초기화')}</button>}>{t('맞는 자료가 없어요')}</Empty>}
    <Pagination page={page.page} size={page.size} total={rows.length} change={page.move}/>
    {opened && (opened.kind==='photo'?<PhotoModal photo={opened} onClose={close}/>:opened.kind==='objekt'?<ObjektModal item={opened} onClose={close}/>:<VideoModal video={opened} onClose={close}/>)}
  </section>
}

function GravityBacklinks({ items, selected }: { items?:GravityRecord[]; selected?:string|null }) {
  if (!items?.length) return null
  const prioritized=selected ? [...items].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)) : items
  return <details className="related-gravities" open={selected ? true : undefined}>
    <summary>{t('관련 Gravity ·')+ ' '}{prioritized.length}{t('건')}</summary>
    <div className="competition-links">{prioritized.map(row=><TextLink key={row.id} href={href('archive','gravity',undefined,row.id)}>{recordText(row.title)}</TextLink>)}</div>
  </details>
}
function useGravityBacklinks() {
  const items=useGravityFeed().value?.items
  return useMemo(()=>{
    const result=new Map<string,GravityRecord[]>()
    for (const row of items ?? []) {
      const keys=new Set(row.targets.map(target=>`${target.type}:${target.id}`))
      for (const key of keys) {
        const group=result.get(key) ?? []
        group.push(row)
        result.set(key,group)
      }
    }
    return result
  },[items])
}
function Dimensions({ initial, gravity }: {initial:string|null;gravity:string|null}) {
  const [selected,setSelected]=useState(initial || 'all')
  const backlinks=useGravityBacklinks()
  const [q,setQ]=useState('')
  const filtered=[...dimensions].reverse().filter(row=>(selected==='all'||row.id===selected)&&matchWords(recordIndex({...row,detail:row.highlight}),q))
  const labels:Record<string,string>={dimension:t('유닛 디멘션'),project:t('프로젝트'),group:t('그룹'),collaboration:t('합작'),performance:t('투어 유닛'),'release-lineup':t('가창 조합')}
  return <section aria-label={t('디멘션 목록')}><div className="filters"><TextSearch label={t('디멘션 검색')} value={q} onChange={setQ}/><Select label={t('디멘션 선택')} value={selected} onChange={setSelected} choices={[all,...dimensionOptions]}/></div>
    {!filtered.length&&<Empty>{t('해당하는 디멘션이 없어요')}</Empty>}<div className="dimension-list">{filtered.map(row=><article key={row.id}>
      <div className="dimension-title"><Eyebrow>{labels[row.kind] || row.kind} · {dateText(row.date)}</Eyebrow><h2>{recordText(row.title)}</h2>{row.highlight&&<p>{recordText(row.highlight)}</p>}</div>
      <div className="dimension-roster">{row.members.map(id=><a key={id} className="small-link" href={href('members',id)}>{nameFor(id)}</a>)}</div>
      <TextLink href={row.source} external>{t('출처 보기')}</TextLink>
      <GravityBacklinks items={backlinks.get(`dimension:${row.id}`)} selected={selected===row.id ? gravity : undefined}/>
    </article>)}</div></section>
}
function Discography({ release, track, gravity }: {release:string|null;track?:string;gravity:string|null}) {
  const [selection,setSelection]=useState(release || 'all')
  const backlinks=useGravityBacklinks()
  const [year,setYear]=useState('all')
  const [dim,setDim]=useState('all')
  const [q,setQ]=useState('')
  const rows=releases.filter(row=>(selection==='all'||row.id===selection)&&(year==='all'||row.date.startsWith(year))&&(dim==='all'||row.dimension===dim)&&matchWords(recordIndex({...row,detail:row.tracks.map(track=>track.title).join(' ')}),q))
  return <section><div className="filters"><TextSearch label={t('앨범 · 곡 검색')} value={q} onChange={setQ}/><Select label={t('연도')} value={year} onChange={setYear} choices={[all,...sortedOptions(releases.map(r=>r.date.slice(0,4)),'desc')]}/><Select label={t('디멘션')} value={dim} onChange={setDim} choices={[all,...dimensionOptions]}/>
      {selection!=='all' && <button className="button outline reset-button" type="button" onClick={()=>setSelection('all')}>{t('전체 앨범')}</button>}</div>
    {rows.length?<ReleaseList list={rows} activeId={selection} activeTrack={track} related={id=><GravityBacklinks items={backlinks.get(`release:${id}`)} selected={selection===id ? gravity : undefined}/>}/>:<Empty>{t('검색 조건에 맞는 앨범이 없어요')}</Empty>}</section>
}
function Sources() {
  const data=useFeed('latest')
  const coverage=data.value.coverage
  const links=[[t('tripleS 공식 채널'),'https://www.youtube.com/channel/UCJnL-TBcsYrF2SLs7tmiC8Q'],[t('tripleS Japan 공식 프로필'),core.officialProfile],
    ['Sony Music Japan','https://www.sonymusic.co.jp/artist/tripleS/'],[t('WAV ARCHIVE 공개 저장소'),'https://github.com/bbangshion/wav-archive'],['Apollo · COSMO Gravity','https://apollo.cafe/gravity'],
    [t('Objekt 공개 카탈로그'),'https://objekt.top/'],[t('멤버 대표 컬러 자료'),core.colorSource]]
  return <section className="sources-page"><SectionTitle tag="SOURCE INDEX" title={t('자료 출처')}/><p className="feed-note">{t('등록일·공개일·공연일은 항목별 출처를 기준으로 표기')}</p>
    <div className="dimension-links">{links.map(([label,url])=><TextLink key={label} href={url} external>{label}</TextLink>)}</div>
    <div className="sources-state"><h3>{t('동기화 상태')}</h3><p>{t('데이터 기준일')+ ' '}{dateText(data.value.asOf)}</p>{data.value.sources.map(item=><div key={item.label}><span>{item.label}</span><span>{item.status==='ok'?t('수신{0}',typeof item.count==='number'?` · ${formatted(item.count)}건`:''):t('이전 자료 유지')}</span></div>)}</div>
    {coverage && <div className="sources-state"><h3>{t('S01–S24 연결 검증')}</h3><p>{t('프로필 · 디멘션 · 사진 · 영상 연결 누락')+ ' '}{formatted(coverage.issues.length)}{t('건')}</p>{coverage.members.map(row=><div key={row.id}><span>{row.id} {nameFor(row.id)}</span><span>{t('디멘션')+ ' '}{row.dimensions} {t('· 사진')+ ' '}{row.photos} {t('· 영상')+ ' '}{row.videos}</span></div>)}</div>}
  </section>
}

export default function Archive({route}:{route:IntranetRoute}) {
  const panel=route.part && tabs.has(route.part)?route.part:'search'
  return <div className="wrap page archive-page"><Heading tag="WAV ARCHIVE" title="The Archive" description={t('멤버, 디멘션, 영상과 활동 기록을 한곳에서')}/>
    <nav className="tabs route-tabs" aria-label={t('WAV ARCHIVE 메뉴')}>{archiveTabs.map(([id,title])=><a key={id} href={href('archive',id)} aria-current={id===panel?'page':undefined}>{t(title)}</a>)}</nav>
    <div className="feature-body" key={panel==='era'?panel:panel+route.query.toString()}>
      {panel==='search'?<Search params={route.query}/>:panel==='schedule'?<Schedule initial={route.query.get('date')} activeEvent={route.query.get('event')}/>:panel==='gravity'?<Gravity params={route.query} detail={route.detail}/>:
        panel==='era'?<Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><EraReplay query={route.query}/></Suspense>:
        panel==='dimensions'?<Dimensions initial={route.query.get('dimension')} gravity={route.query.get('gravity')}/>:panel==='discography'?<Discography release={route.query.get('release')} track={route.detail} gravity={route.query.get('gravity')}/>:<Sources/>}
    </div>
  </div>
}
