import {useSectionRail210} from '../../components/useSectionRail210'
import {Source183} from '../../components/Sources183'
import SectionArt from '../../components/SectionArt'
import './section.css'
import './archive210.css'
import './search210.css'
import {firstLook, albumPortrait, focusPoint} from '../members/portraitSet205'
import {memberIndex, thumbOf} from '../../data/catalog'
import {media as imagePath} from '../../data/DataSyncService'
import ListeningRoom210 from './ListeningRoom210'
import {L,useLocal,storageWarning} from '../os/common'
import {restored,useReturn,side,useSide,toggleSide,type SavedQuery} from '../desktop/session'
import type {SearchFilters} from '../command/rank'
import {showId} from '../records/shows'
import '../records/records.css'
import {registerCopy as addCaptions} from '../../i18n/locale'
import '../../i18n/v7-nav'
import { memberNames, nameFor, optionsForMembers, recordText } from '../../i18n/records'
import { t } from '../../i18n/locale'
import { useSearch } from '../command/useSearch'
import { badges, examples, kind, route } from '../command/CommandPalette'
import { ArrowUpRight, Search as SearchIcon } from 'lucide-react'
import { lazy, Suspense, useRef, useMemo, useState } from 'react'
import { dateText } from '../../app/dates'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { PhotoModal, VideoModal } from '../../components/Cards'
import { ObjektModal } from '../objekt/ObjektCards'
import { ReleaseList } from '../../components/Statistics'
import { Empty, Eyebrow, FeedNote, Heading, Pagination, SectionTitle, Select, TextLink, TextSearch, formatted } from '../../components/ui'
import { core, dimensionIndex, dimensionOptions, dimensions, members, releases, videoLabels } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import type { Objekt, Photo, Video } from '../../data/model'
import { matchWords, recordIndex, sortedOptions } from '../../data/search'
import Schedule from './Schedule'
import Gravity from '../gravity/Gravity'
import { useGravityFeed } from '../../data/CompetitionFeeds'
import type { GravityRecord } from '../../data/competitions'

addCaptions({'SNS 모아보기':['Social posts','SNSまとめ']})
addCaptions({'2026 돌아보기':['2026 in review','2026年を振り返る']})
const Year195=lazy(()=>import('./Year195'))
const Social192=lazy(()=>import('../social/Social192'))
const Timeline=lazy(()=>import('../records/Timeline'))
const EraReplay=lazy(()=>import('../era/EraReplay'))
const archiveTabs=[['search','통합 검색'],['2026','2026 돌아보기'],['photos','사진과 영상'],['social','SNS 모아보기'],['era','활동기 다시 보기'],['dimensions','디멘션'],['gravity','Gravity'],['schedule','캘린더'],['discography','디스코그래피'],['sources','자료 출처']] as const
const tabs = new Map<string,string>(archiveTabs)
const kinds=[['all','전체 자료'],['member','멤버'],['dimension','디멘션'],['photo','사진'],['objekt','Objekt'],['video','영상'],['release','음반'],['activity','활동'],['gravity','Gravity'],['episode','배지전쟁']] as const
const all=['all','전체'] as const
function Search({params}:{params:URLSearchParams}) {
  const init=restored<{query:string,filters:SearchFilters}|null>('search',null)
  const [query,setQuery]=useState(init?.query??params.get('q')??'')
  const [filters,setFilters]=useState(init?.filters??{
    kind:params.get('type')||'all',member:params.get('member')||'all',dimension:params.get('dimension')||'all',
    era:params.get('era')||'all',year:params.get('year')||'all',record:params.get('record')||'',page:1,
  })
  const {response,years,eras}=useSearch(query,true,filters)
  const on=useSide()
  const [saved,save,failed]=useLocal<SavedQuery[]>('queries17',[])
  useReturn('search',{query,filters},!!response&&!response.partial)
  const url=href('archive','search',{q:query,type:filters.kind,member:filters.member,dimension:filters.dimension,era:filters.era,year:filters.year})
  const pinned=saved.some(r=>r.url===url)
  const label=[query,...[filters.member,filters.kind,filters.dimension,filters.era,filters.year].filter(x=>x!=='all')].filter(Boolean).join(', ')
  const rows=response?.results??[]
  const [selected,setSelected]=useState<Photo|Objekt|Video>()
  const [focus,highlight]=useState(-1)
  const section=useRef<HTMLDivElement>(null)
  const [dismissed,setDismissed]=useState(false)
  const opened=selected||(!dismissed&&filters.record?rows[0]?.preview:undefined)
  function close(){setSelected(undefined);setDismissed(true)}
  const update=(next:Partial<typeof filters>)=>{
    highlight(-1)
    setFilters(old=>({...old,record:'',page:1,...next}))
  }
  const change=(s:string)=>{setQuery(s);update({})}
  const reset=()=>{
    if(params.get('record')){window.location.hash=href('archive','search');return}
    setQuery('');update({kind:'all',member:'all',dimension:'all',era:'all',year:'all'})
  }
  const options=(list:string[],selected:string)=>[all,...Array.from(new Set([...list,...(selected==='all'?[]:[selected])])).map(value=>[value,value] as const)]
  return <section className="search17" aria-label={t('통합 검색')}><div className="find17">
    <label className="field search-field archive-search"><span>{t('WAV 아카이브 검색')}</span><span className="search-input">
      <SearchIcon size={17} aria-hidden/><input type="search" value={query} maxLength={160} placeholder={t('멤버, 디멘션, 활동 또는 영상 제목')}
        aria-controls="archive-results" aria-activedescendant={focus>=0?'hit-'+focus:undefined}
        onChange={e=>change(e.currentTarget.value)} onKeyDown={e=>{
          if(e.nativeEvent.isComposing||!rows.length)return
          if(e.key==='Enter'){
            e.preventDefault()
            section.current?.querySelector<HTMLElement>('#hit-'+Math.max(focus,0))?.click()
          }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
            e.preventDefault()
            const next=focus<0?(e.key==='ArrowDown'?0:rows.length-1):(focus+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length
            highlight(next);document.getElementById('hit-'+next)?.scrollIntoView({block:'nearest'})
          }else if(e.key==='Escape')highlight(-1)
        }}/>
    </span></label>
    <div className="act17"><button className="send17" onClick={toggleSide} aria-pressed={on}>{L('감상 패널','Viewer','プレビュー')}</button>
    <button aria-pressed={pinned} disabled={!label||!!filters.record} onClick={()=>save(pinned?saved.filter(r=>r.url!==url):[{label,url},...saved].slice(0,30))}>{pinned?L('저장 해제','Unsave','保存解除'):L('검색 저장','Save search','検索を保存')}</button>
    <a href="#/home/desk">{L('저장한 검색','Saved searches','保存した検索')} {saved.length}</a></div></div>
    <div className="query17">
    {!query&&!filters.record&&<div className="command-examples">{examples.slice(0,3).map(s=><button className="small-link" type="button" key={s} onClick={()=>change(t(s))}>{t(s)}</button>)}</div>}
    <details className="searchTips210"><summary>{L('검색 도움말','Search tips','検索のヒント')}</summary><div className="feed-note archive-tips">
      <span>{t('착장은 확인한 사진만 검색돼요. 날짜에 전후를 붙이면 앞뒤 3일을 찾아요')}</span>
      <span>{t('단체 사진의 착장 태그는 사진 전체를 기준으로 해요')}</span>
    </div></details>
    <div className="filters archive-filters"><Select label={t('자료 유형')} value={filters.kind} onChange={kind=>update({kind})} choices={kinds}/>
      <Select label={t('멤버')} value={filters.member} onChange={member=>update({member})} choices={[all,...optionsForMembers()]}/>
      <Select label={t('디멘션')} value={filters.dimension} onChange={dimension=>update({dimension})} choices={[all,...dimensionOptions]}/>
      <Select label={t('활동기')} value={filters.era} onChange={era=>update({era})} choices={options(eras,filters.era)}/>
      <Select label={t('연도')} value={filters.year} onChange={year=>update({year})} choices={options(years,filters.year)}/>
      <button type="button" onClick={reset} className="button outline reset-button">{t('필터 초기화')}</button></div>
    </div><div className="hits17">{failed&&<p>{storageWarning()}</p>}<FeedNote fallback={!!response?.partial}/>
    <p className="result-count" aria-live="polite">{!response?t('검색 결과를 불러오는 중'):response.failed?t('검색 인덱스를 열 수 없어요'):t('검색 결과 {0}건',formatted(response.total??0))}</p>
    <div className="search-results" data-portraits={rows.length>1&&rows.every(row=>row.type==='member')} id="archive-results" ref={section}>{rows.map((row,i)=>{
      const media=row.preview
      const meta=media?.kind==='objekt'?media.season+' '+media.klass:media?.kind==='photo'?row.era??memberNames(row.members):
        media?videoLabels[media.kind]:row.dimension?dimensionIndex.get(row.dimension)?.title:memberNames(row.members)
      const member=row.type==='member'?memberIndex.get(row.members[0]):undefined
      const look=member&&firstLook[member.index-1]
      const image=member&&look?albumPortrait(member,look):media&&!media.unavailable?
        (media.kind==='objekt'||media.kind==='photo'?media.image:thumbOf(media.id)):
        row.type==='release'?releases.find(r=>r.id===row.id)?.cover:undefined
      const src=imagePath(image)
      const body=<><span className="printSearch210" aria-hidden="true">
        {src&&<img key={src} loading="lazy" decoding="async" src={src} alt="" style={member&&look?{objectPosition:focusPoint(member,look)+' 30%'}:undefined}
          onError={e=>e.currentTarget.hidden=true}/>}
        <i data-number={member?.id||String((filters.page-1)*20+i+1).padStart(2,'0')}/>
      </span><span className="meta-label">{t(kind[row.type])}</span>
        <div><strong>{row.type==='member'?row.id+' '+memberNames(row.members):recordText(row.title)}</strong><span>{recordText(meta)}{row.reasons.length?' '+row.reasons.map(k=>t(badges[k])).join(' '):''}</span></div>
        <span className="row-date">{row.date?dateText(row.date):''}</span></>
      const item={className:'result-row',id:'hit-'+i,'data-cursor':focus===i}
      const key=row.type+':'+row.id
      return media?<button key={key} type="button" {...item} onClick={()=>{if(!side(media))setSelected(media)}}>{body}</button>:
        <a key={key} {...item} href={route(row)}>{body}</a>
    })}</div>
    {response&&!response.failed&&!rows.length&&<Empty action={<button type="button" className="button outline" onClick={reset}>{t('필터 초기화')}</button>}>{t('맞는 자료가 없어요')}</Empty>}
    <Pagination page={filters.page} size={20} total={response?.total??0} change={page=>{update({page});section.current?.scrollIntoView({block:'start'})}}/>
    </div>{opened&&(opened.kind==='photo'?<PhotoModal photo={opened} onClose={close}/>:opened.kind==='objekt'?<ObjektModal item={opened} onClose={close}/>:<VideoModal video={opened} onClose={close}>
     {opened.broadcast&&opened.date&&!opened.unavailable&&<a className="recordLink" href={href('media','record',{event:showId(opened.date,opened.broadcast.show)})}>{L('이날의 무대와 직캠','Stage and cams from this show','この日の舞台と個人映像')}</a>}
     {opened.members.length===2&&<a className="recordLink" href={href('lab','chemistry',{left:opened.members[0],right:opened.members[1],duet:'1',scenes:'1'})}>{L('두 사람의 장면 찾기','Find moments for this pair','二人の場面を探す')}</a>}
    </VideoModal>)}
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
      <div className="dimension-title"><Eyebrow>{labels[row.kind] || row.kind} {dateText(row.date)}</Eyebrow><h2>{recordText(row.title)}</h2>{row.highlight&&<p>{recordText(row.highlight)}</p>}</div>
      <div className="dimension-roster">{row.members.map(id=><a key={id} className="small-link" href={href('members',id)}>{nameFor(id)}</a>)}</div>
      <Source183 group="DIMENSION" url={row.source} label={recordText(row.title)}/>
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
  const [layout,layoutTo]=useState<'covers'|'list'>('covers')
  return <section className="disc210" data-layout={rows.length===1?'single':layout}>
    {selection==='all'&&!q&&year==='all'&&dim==='all'&&<ListeningRoom210/>}
    <div className="filters"><TextSearch label={L('앨범과 곡 검색','Find a release or song','アルバムと楽曲を検索')} value={q} onChange={setQ}/><Select label={t('연도')} value={year} onChange={setYear} choices={[all,...sortedOptions(releases.map(r=>r.date.slice(0,4)),'desc')]}/><Select label={t('디멘션')} value={dim} onChange={setDim} choices={[all,...dimensionOptions]}/>
      {selection!=='all' && <button className="button outline reset-button" type="button" onClick={()=>setSelection('all')}>{t('전체 앨범')}</button>}</div>
    <div className="recordIndex210"><h2>{L('발매 기록','Releases','リリース')} <small>{rows.length}</small></h2>
      {rows.length>1&&<div role="group" aria-label={L('앨범 보기 방식','Release layout','表示形式')}>{(['covers','list'] as const).map(view=><button type="button" key={view} onClick={()=>layoutTo(view)} aria-pressed={layout===view}>{view==='covers'?L('표지','Covers','ジャケット'):L('목록','List','一覧')}</button>)}</div>}</div>
    {rows.length?<ReleaseList list={rows} activeId={selection} activeTrack={track} related={id=><GravityBacklinks items={backlinks.get(`release:${id}`)} selected={selection===id ? gravity : undefined}/>}/>:<Empty>{t('검색 조건에 맞는 앨범이 없어요')}</Empty>}</section>
}
function Sources() {
  const data=useFeed('latest')
  const coverage=data.value.coverage
  const groups=[
    [L('공식 소식과 음악','Official channels','公式情報と音楽'),[
      [t('tripleS 공식 채널'),'https://www.youtube.com/channel/UCJnL-TBcsYrF2SLs7tmiC8Q'],
      [t('tripleS Japan 공식 프로필'),core.officialProfile],['Sony Music Japan','https://www.sonymusic.co.jp/artist/tripleS/']]],
    ['Objekt & Gravity',[
      [t('Objekt 공개 카탈로그'),'https://objekt.top/'],['Apollo COSMO Gravity','https://apollo.cafe/gravity'],
      ['Objekt on Base','https://basescan.org/token/0xfff1b07ea8439d571c35dd36e942c66e3f63f56c'],
      ['Gravity on Base','https://basescan.org/address/0x06e4f92d6284d12848ff4fa2e9394236bdf2ec12#readProxyContract']]],
    [L('WAV가 모은 기록','WAV archives','WAVの記録'),[
      [t('멤버 대표 컬러 자료'),core.colorSource],[t('WAV ARCHIVE 공개 저장소'),'https://github.com/bbangshion/wav-archive'],
      ['THE 24TH PLATFORM','https://github.com/bbangshion/the-24th-room']]]
  ] as const
  return <section className="sources-page"><SectionTitle tag="SOURCE INDEX" title={t('자료 출처')}/>
    <div className="index183">{groups.map(([name,rows])=><section key={name}>
      <h3>{name}</h3>{rows.map(([label,url])=><TextLink key={label} href={url} external>{label}</TextLink>)}
    </section>)}</div>
    <p className="feed-note">{L('자료마다 공개일과 실제 활동일이 다를 수 있어요','Publication dates may differ from event dates','公開日と活動日が異なる場合があります')}</p>
    <div className="coverage183">
    <div className="sources-state"><h3>{t('동기화 상태')}</h3><p>{t('데이터 기준일')+ ' '}{dateText(data.value.asOf)}</p>{data.value.sources.map(item=><div key={item.label}><span>{recordText(item.label)}</span><span>{item.status==='ok'?t('수신{0}',typeof item.count==='number'?' '+t(' · {0}건',formatted(item.count)):''):t('이전 자료 유지')}</span></div>)}</div>
    {coverage && <div className="sources-state"><h3>{t('S01–S24 연결 검증')}</h3><p>{t('프로필 · 디멘션 · 사진 · 영상 연결 누락')+ ' '}{formatted(coverage.issues.length)}{t('건')}</p>{coverage.members.map(row=><div key={row.id}><span>{row.id} {nameFor(row.id)}</span><span>{t('디멘션')+ ' '}{row.dimensions} {t('· 사진')+ ' '}{row.photos} {t('· 영상')+ ' '}{row.videos}</span></div>)}</div>}
  </div></section>
}

export default function Archive({route}:{route:IntranetRoute}) {
  const panel=route.part && tabs.has(route.part)?route.part:'search'
  const editions:Record<string,[string,string]>={
    discography:['Discography',L('처음 좋아했던 그 곡은 어느 앨범에 있었나요?','Which record holds the song you fell for first?','初めて好きになった曲はどのアルバムに入っていますか？')],
    photos:['Photo Journal',L('같은 날의 사진과 영상으로 그날을 다시 만나요','Remember a day through its photos and films','写真と映像であの日をもう一度')],
    schedule:['Calendar',L('다음에 우리 만날 날을 표시해 두세요','Save the next date you’ll see tripleS','次に会える日をカレンダーに残そう')],
    gravity:['Gravity',L('WAV의 선택으로 만들어진 트리플에스의 기록','The choices WAV made for tripleS','WAVの選択で生まれたtripleSの記録')],
    dimensions:['Dimensions',L('이 조합을 처음 만난 무대가 기억나요?','Do you remember their first stage together?','この組み合わせの初ステージを覚えていますか？')],
    era:['Era Replay',L('그 시절 우리를 설레게 했던 무대들','The stages that made us fall for them','胸が高鳴ったあの頃のステージ')],
    sources:['Sources',L('기록의 시작이 된 원문을 모았어요','The sources behind these memories','記録のもとになった資料')],
    social:['Social Posts',L('멤버들이 전해온 반가운 근황을 한곳에서 만나요','Catch up with the members in their own posts','メンバーから届いた近況をまとめて')],
  }
  const [heading,caption]=editions[panel]??['The Archive',t('처음 본 무대도, 몇 번씩 돌려본 시그널도 여기 모았어요')]
  const guide=panel==='era'&&route.query.get('view')==='guide'
  useSectionRail210(guide?'guide':panel)
  return <div className="wrap page archive-page" data-chapter={panel}>{panel!=='2026'&&panel!=='era'&&<Heading art={<SectionArt kind="archive"/>} tag="WAV ARCHIVE" title={heading} description={caption}/>}
    <nav className="tabs route-tabs" aria-label={t('WAV ARCHIVE 메뉴')}><a href={href('archive','era',{view:'guide'})} aria-current={guide?'page':undefined}>{t('입덕 가이드')}</a>{archiveTabs.map(([id,title])=><a key={id} href={href('archive',id)} aria-current={!guide&&id===panel?'page':undefined}>{t(title)}</a>)}</nav>
    <div className="feature-body" key={panel==='era'?panel:panel+route.query.toString()}>
      {panel==='2026'?<Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><Year195 params={route.query}/></Suspense>:panel==='social'?<Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><Social192 query={route.query}/></Suspense>:panel==='photos'?<Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><Timeline query={route.query}/></Suspense>:panel==='search'?<Search params={route.query}/>:panel==='schedule'?<Schedule initial={route.query.get('date')} activeEvent={route.query.get('event')}/>:panel==='gravity'?<Gravity params={route.query} detail={route.detail}/>:
        panel==='era'?<Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><EraReplay query={route.query}/></Suspense>:
        panel==='dimensions'?<Dimensions initial={route.query.get('dimension')} gravity={route.query.get('gravity')}/>:panel==='discography'?<Discography release={route.query.get('release')} track={route.detail} gravity={route.query.get('gravity')}/>:<Sources/>}
    </div>
  </div>
}

addCaptions({
  '사진과 영상':['Photos and videos','写真と動画'],
  "처음 본 무대도, 몇 번씩 돌려본 시그널도 여기 모았어요": [
    "From your first stage to the SIGNAL you keep replaying",
    "初めて見たステージも、何度も見返したSIGNALもここに", "처음 마음이 간 무대부터 몇 번이고 돌려본 시그널까지 모았어요"
  ]
})
