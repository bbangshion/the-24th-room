import {useSectionRail210} from '../../components/useSectionRail210'
import {EpisodeGuide} from './EpisodeGuide'
import {hasEvidence,useSegments} from '../records/segments'
import {L} from '../os/common'
import {useTextIndex} from '../../data/useTextIndex'
import {Faces,genreNames} from '../../components/Cast'
import {useToday} from '../../app/dates'
import {memberIndex} from '../../data/catalog'
import {nameFor} from '../../i18n/records'
import SectionArt from '../../components/SectionArt'
import './section.css'
import {Programme210} from './Programme210'
import './screen210.css'
import {registerCopy as addCaptions} from '../../i18n/locale'
import {CameraFilter,balanced,matchesSource,videoSearchKey} from './CameraFilter'
import '../../i18n/v7-nav'
import { optionsForMembers, recordText } from '../../i18n/records'
import { t,registerCopy,useLocale } from '../../i18n/locale'
import { Bell, Bookmark, Clapperboard } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useDeferredValue, useMemo, useState } from 'react'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { useWav } from '../../app/wavState'
import { VideoCard, VideoModal, inHistory } from '../../components/Cards'
import { Empty, FeedNote, Heading, Pagination, Select, TextLink, TextSearch, formatted, usePagination } from '../../components/ui'
import { useFeed } from '../../data/DataSyncService'
import type { MemberId, Video } from '../../data/model'
import { recordIndex, searchText, sortedOptions } from '../../data/search'
import { useGravityFeed } from '../../data/CompetitionFeeds'
import BroadcastArchive from './BroadcastArchive'
const BadgeWar=lazy(()=>import('../badgewar/BadgeWar'))
const Vault=lazy(()=>import("../vault/Vault"))
const InstagramPosts=lazy(()=>import('../instagram/InstagramPosts'))
registerCopy({
  '유닛 프로젝트':['Unit projects','ユニット企画'],
  '같은 구간 비교':['Same part','同じパートを比較'],
  '실시간 파트 분석':['Live part analysis','リアルタイムパート分析'],
  '뮤직비디오':['Music videos','ミュージックビデオ'],
  '두 명만 태그':['Two tags only','2人タグのみ'],'같이 나온 멤버':['Co-star','共演メンバー'],'영상 유형':['Format','映像形式'],'케미 지도':['Pair map','ケミマップ'],
  '24인 단체 영상 제외':['Excludes full-group videos','24人の動画は除外'],'멤버 조건 해제':['Clear members','メンバーを解除'],
 '멤버 전용':['Member shows','メンバー番組'],'유닛·프로젝트':['Units & projects','ユニット・企画'],'팬메이드':['Fan-made','ファン制作'],
  '일부 영상 제목은 자동 번역되며 직캠은 요약 제목으로 표시돼요. 영상을 열면 원제를 확인할 수 있어요':['Some titles are machine translated. Fancams may have short descriptive titles. Open a video to see its original title.','一部の動画タイトルは自動翻訳です。ファン撮影の映像は要約したタイトルで表示される場合があります。動画を開くと原題を確認できます。', "일부 제목은 자동 번역하고 직캠 제목은 짧게 줄였어요 영상을 열면 원래 제목이 보여요"],
  '직캠 정렬':['Fancam order','個人映像の並び順'],
  '멤버별 한 편씩':['One per member first','メンバーごとに1本ずつ'],
  '최신순':['Newest first','新しい順'],
})
const Coverage=lazy(()=>import('../records/Coverage'))
const ShowRecord=lazy(()=>import('../records/ShowRecord'))
const TV=lazy(()=>import('../wav70/TV'))
const MusicVideos=lazy(()=>import('./MusicVideos'))
const Same213=lazy(()=>import('../same/Same213'))
const LiveParts=lazy(()=>import('./LiveParts200'))
const tabs=[['all','전체'],['mv','뮤직비디오'],['parts','실시간 파트 분석'],['tv','WAV TV'],['official','공식 콘텐츠'],['personal','멤버 전용'],['project','유닛 프로젝트'],['fanmade','팬메이드'],['signal','SIGNAL'],['stage','음악방송 무대'],['same','같은 구간 비교'],['fancam','직캠'],['other-stage','그 외 무대'],['latest','공식 최신 피드'],['instagram','공식 인스타그램'],['vault','WAV+'],['badge-war','BADGE WAR'],['saved','보관함'],['watched','시청 완료']] as const
const all = ['all','전체'] as const
function videoKey(row:Video){
  return videoSearchKey(row,recordIndex(row))+' '+searchText(row.series==='hayeon'?'마법소녀 정하연 '+row.channel:row.channel||'')+' '+searchText(recordText(row.title))
}
import {restored,useReturn} from '../desktop/session'
function MediaIndex({mode,params}:{mode:string;params:URLSearchParams}) {
  const locale=useLocale()
  const feed=useFeed('videos')
  const wav=useWav()
  const prev=restored<Partial<Record<'q'|'member'|'partner'|'genre'|'year'|'kind'|'scope'|'origin'|'sort',string>> & {page?:number;duets?:boolean}>('video',{})
  const [q,setQ]=useState(prev.q??params.get('q')??'')
  const [member,setMember]=useState(prev.member??params.get('member')??'all')
  const [partner,pick]=useState(prev.partner??params.get('with')??'all')
  const [duets,onlyTwo]=useState(prev.duets??(params.get('duet')==='1'))
  const [genre,filterGenre]=useState(prev.genre||'all')
  const today=useToday()
  const duo=mode==='all'&&member!==partner&&memberIndex.has(member as MemberId)&&memberIndex.has(partner as MemberId)
  const duoIds=[member,partner] as MemberId[]
  const [year,setYear]=useState(prev.year||(/^20[0-9]{2}$/.test(params.get('year')||'')?params.get('year')!:'all'))
  const [scope,chooseScope]=useState(()=>prev.scope||(['sources','mentioned','title','missing','description','linked220'].includes(params.get('cast')||'')?params.get('cast')!:'all'))
  const [expanded,expand]=useState(false)
  const index=useSegments(expanded||scope!=='all')
  const stamp=/^\d{1,5}$/.test(params.get('at')||'')?Number(params.get('at')):0
  const at=stamp>0&&stamp<86400?stamp:0
  const [origin,setOrigin]=useState(prev.origin==='fan'||params.get('source')==='fan'&&mode==='fancam'&&prev.origin!=='all'?'fan':'all')
  const [sort,setSort]=useState(prev.sort||'members')
  const [kind,setKind]=useState(prev.kind||'all')
  const [focus,setFocus]=useState<Video|null>(null)
  const requestId=params.get('video')
  const linkedId=requestId && /^[A-Za-z0-9_-]{11}$/.test(requestId) ? requestId : null
  const requestedGravity=params.get('gravity')
  const [linkedOpen,setLinkedOpen]=useState(Boolean(linkedId))
  const liveGravity=useGravityFeed(Boolean(focus || (linkedId && linkedOpen)))
  const linked=linkedId && feed.value.items.find(row=>row.id===linkedId||row.alternateIds?.includes(linkedId))
  const selection=focus || (linkedOpen ? linked || null : null)
  const related=selection && liveGravity.value?.items.filter(row=>row.id===requestedGravity || row.targets.some(target=>target.type==='video' && target.id===selection.id))
  const deferred=useDeferredValue(q)
  const source=useMemo(()=>feed.value.items.filter(row=>mode==='all'||(mode==='personal'?row.series==='chaeyeon'||row.series==='hayeon':
    mode==='project'?row.series==='naseojiyu':
    mode==='fanmade'?!row.official&&!row.series&&!row.broadcast&&(row.kind==='fan'||!!row.fanFocus):
    mode==='stage'?!!row.broadcast:mode==='other-stage'?row.kind==='stage'&&!row.broadcast:mode==='latest'?row.rss:mode==='official'?row.official:mode==='saved'?inHistory(row,wav.saved):mode==='watched'?inHistory(row,wav.watched):row.kind===mode)),[feed.value,mode,wav.saved,wav.watched])
  const query=mode==='stage'?'':searchText(deferred)
  const keys=useTextIndex(source,!!query,videoKey,locale)
  // Keep the same query visible while a newer snapshot is indexed.
  // A change of locale, mode or filter must not show the previous results.
  const signature=JSON.stringify([locale,mode,query,scope,member,partner,duets,genre,year,kind,today])
  const previous=useRef<{signature:string;rows:Video[]} | null>(null)
  const retained=query&&!keys&&previous.current?.signature===signature?previous.current.rows:null
  const pending=!!query&&!keys&&!retained
  const years=useMemo(()=>sortedOptions(source.map(row=>row.date?.slice(0,4)),'desc'),[source])
  const matching=useMemo(()=>{
    if(retained)return retained
    if(mode==='stage'||pending)return []
    const search=query.split(' ').filter(Boolean)
    const filtered=source.filter((row,i)=>(scope==="all"||hasEvidence(row,scope,index.byVideo))&&search.every(word=>keys![i].includes(word))&&(member==='all'||row.members.includes(member as MemberId)||
      (!duo&&scope==='mentioned'&&row.tagged?.includes(member as MemberId)))&&
      (!duo||(!row.unavailable&&(!row.date||row.date<=today)&&row.members.length<24&&(!duets||row.members.length===2)&&row.members.includes(partner as MemberId)))&&
      (genre==='all'||row.catalogGenre===genre||genre==='shorts'&&row.shortForm)&&
      (year==='all'||row.date?.startsWith(year))&&(kind==='all'||row.signalKind===kind))
    return filtered
  },[source,keys,query,mode,scope,index.byVideo,pending,retained,member,year,kind,partner,duo,today,genre,duets])
  useEffect(()=>{
    if(!pending&&!retained)previous.current=query?{signature,rows:matching}:null
  },[pending,retained,signature,matching,query])
  const items=useMemo(()=>{
    if(mode==='all'&&sort==='batch194')return matching.filter(v=>v.programmeBatch==='19.4')
    if(mode==='signal'&&sort==='oldest')return [...matching].reverse()
    if(mode!=='fancam')return matching
    const filtered=origin==='all'?matching:matching.filter(v=>matchesSource(v,origin))
    return sort==='members'&&member==='all'?balanced(filtered):filtered
  },[matching,origin,mode,sort,member])
  const page=usePagination(items,[mode,q,member,scope,year,kind,sort,origin,partner,genre,duets].join('|'),mode==='fancam'?24:18,prev.page)
  useReturn('video',{q,member,partner,duets,genre,year,kind,scope,origin,sort,page:page.page},!pending&&feed.status!=='fallback'&&!!items.length)
  return <section className="films17" aria-label={t('영상 목록')}>
    {mode==='all'&&!linkedId&&<Programme210/>}
    {mode==='signal'&&<EpisodeGuide videos={feed.value.items} open={setFocus} params={params}/>}
    {mode==='all'&&feed.value.items.some(v=>v.programmeBatch==='19.4')&&<div className="focus-lead"><h2>Video Library</h2><button type="button" className="button" aria-pressed={sort==='batch194'} onClick={()=>setSort(sort==='batch194'?'latest':'batch194')}>{L('새로 추가한 콘텐츠','New additions','今回の追加映像')}</button></div>}
    {mode==='personal'&&<div className="inline-actions" style={{flexWrap:'wrap'}}>
      <TextLink href={href('media','personal',{member:'S19'})}>마법소녀 정하연</TextLink>
      <TextLink href={href('media','personal',{member:'S04'})}>13년 차 신인 김채연</TextLink>
    </div>}
    {mode==='project'&&<div className="panel-note"><TextLink external href="https://www.youtube.com/channel/UCA2zudJ5hzqL_vW53YmpKoQ">나서지유 S07 / S01 / S03 / S08</TextLink></div>}
    {mode==='latest'&&<div className="panel-note"><Bell size={18} aria-hidden/><span>{t('tripleS 공식 YouTube RSS에서 받은 영상')}</span><TextLink href="https://www.youtube.com/channel/UCJnL-TBcsYrF2SLs7tmiC8Q" external>{t('공식 채널')}</TextLink></div>}
    {(mode==='saved'||mode==='watched')&&<div className="panel-note"><Bookmark size={18} aria-hidden/><span>{t('내 브라우저에 저장된 영상 기록')}</span><TextLink href={href('my')}>MY WAV</TextLink></div>}
    {mode==='stage'?<BroadcastArchive source={source} params={params} open={setFocus} fallback={feed.status==='fallback'}/>:<>
    {duo&&<div className="duo13"><Faces members={duoIds}/><strong>{duoIds.map(id=>nameFor(id)).join(' × ')}</strong><small>{t('24인 단체 영상 제외')}</small>
       <label className="check-field"><input type="checkbox" checked={duets} onChange={e=>onlyTwo(e.target.checked)}/>{t('두 명만 태그')}</label>
       <a href={href('lab','chemistry',{left:member,right:partner,...(duets?{duet:'1'}:{}),...(year!=='all'?{year}:{})})}>{t('케미 지도')}</a>
       <a href={href('lab','chemistry',{left:member,right:partner,scenes:'1',...(duets?{duet:'1'}:{}),...(year!=='all'?{year}:{})})}>{L('장면 찾기','Find moments','シーン検索')}</a>
       <button onClick={()=>{pick('all');setMember('all');onlyTwo(false)}}>{t('멤버 조건 해제')}</button></div>}
    <div className="filters"><TextSearch label={t('영상 검색')} value={q} onChange={setQ} placeholder={t('제목, 활동기, 채널')}/>
      <Select label={t('멤버')} value={member} onChange={id=>{setMember(id);if(id!=='all'&&scope.startsWith('missing'))chooseScope('all');if(id==='all'||partner===id)pick('all')}} choices={[all,...optionsForMembers()]}/>
      {mode==='all'&&member!=='all'&&<Select label={t('같이 나온 멤버')} value={partner===member?'all':partner} onChange={id=>{pick(id);if(id!=='all'&&['mentioned','title','missing'].includes(scope))chooseScope('all')}} choices={[all,...optionsForMembers().filter(([id])=>id!==member)]}/>}
      {mode==='all'&&<Select label={t('영상 유형')} value={genre} onChange={filterGenre} choices={[all,...Object.entries(genreNames)]}/>}<Select label={t('연도')} value={year} onChange={setYear} choices={[all,...years]}/>
      {mode==='fancam'&&member==='all'&&<Select label={t('직캠 정렬')} value={sort} onChange={setSort} choices={[['members','멤버별 한 편씩'],['latest','최신순']]}/>}
      {mode==='signal'&&<Select label={t('SIGNAL 유형')} value={kind} onChange={setKind} choices={[all,...sortedOptions(source.map(row=>row.signalKind))]}/>}</div>
    {mode==='signal'&&<div className="camera-options"><button type="button" aria-pressed={sort!=='oldest'} onClick={()=>setSort('latest')}>{L('최신순','Newest','新しい順')}</button><button type="button" aria-pressed={sort==='oldest'} onClick={()=>setSort('oldest')}>{L('오래된 순','Oldest','古い順')}</button></div>}
    <details className="recordFold" onToggle={e=>expand(e.currentTarget.open)}><summary>{L('출연 정보와 자막으로 찾기','Find by credits and captions','出演情報と字幕で探す')}{scope!=='all'?' ✓':''}</summary>
    {expanded&&<Suspense fallback={<progress/>}><Coverage segments={index} videos={source} current={scope} change={value=>{chooseScope(value);if(['mentioned','title'].includes(value)||value.startsWith('missing')){pick('all');onlyTwo(false)}if(value.startsWith('missing'))setMember('all')}} partial={feed.status==='fallback'}/></Suspense>}</details>
    {scope!=='all'&&!expanded&&<button className="recButton" onClick={()=>chooseScope('all')}>{scope==='description'?L('설명란 태그','Description tags','概要欄タグ'):L('출연 자막 조건 해제','Clear credit filter','条件解除')} ×</button>}
    {mode==='fancam'&&<CameraFilter items={matching} value={origin} change={setOrigin}/>}
     {locale!=='ko'&&<p className="feed-note">{t('일부 영상 제목은 자동 번역되며 직캠은 요약 제목으로 표시돼요. 영상을 열면 원제를 확인할 수 있어요')}</p>}
    <FeedNote fallback={feed.status==='fallback'}/>{pending?<p role="status" className="result-count">{t('기록을 불러오는 중')}</p>:<><p className="result-count" aria-live="polite"><Clapperboard size={15} aria-hidden/>{L('영상 '+formatted(items.length)+'개',formatted(items.length)+(items.length===1?' video':' videos'),'動画 '+formatted(items.length)+'件')}</p>
    {items.length?<div className="media-grid" ref={page.section}>{page.rows.map(video=><VideoCard pinned={duo?duoIds:[member as MemberId]} key={video.id} video={video} open={()=>setFocus(video)}/>)}</div>:<Empty>{t('조건에 맞는 영상이 없어요')}</Empty>}
    <Pagination page={page.page} size={page.size} total={items.length} change={page.move}/></>}
    </>}
    {linkedOpen && linkedId && !linked && <Empty action={<TextLink href={`https://www.youtube.com/watch?v=${encodeURIComponent(linkedId)}`} external>{t('공식 영상')}</TextLink>}>{t('이 영상은 원문에서 볼 수 있어요')}</Empty>}
    {selection && <VideoModal startAt={focus?undefined:at} autoPlay={!!focus&&!!selection.broadcast||!focus&&params.has('at')} video={selection} onClose={()=>{setFocus(null);setLinkedOpen(false)}}>
      {related?.length ? <div className="competition-links">{related.map(row=><TextLink key={row.id} href={href('archive','gravity',undefined,row.id)}>Gravity {recordText(row.title)}</TextLink>)}</div> : requestedGravity ? <TextLink href={href('archive','gravity',undefined,requestedGravity)}>{t('Gravity로 돌아가기')}</TextLink> : null}
    </VideoModal>}
  </section>
}
export default function Media({route}:{route:IntranetRoute}) {
  const mode=route.part==='record'?'record':tabs.some(([id])=>id===route.part)?route.part!:'all'
  useSectionRail210(mode)
  return <div className="wrap page media-page screening210" data-programme={mode} data-music={mode==='mv'||mode==='parts'?'true':undefined}>{mode==='same'||mode==='badge-war'||mode==='vault'?null:mode==='parts'?<h1 className="mv196-title" tabIndex={-1}>Live <i>Parts</i></h1>:mode==='mv'?<h1 className="mv196-title" tabIndex={-1}>Music <i>Videos</i></h1>:<Heading art={<SectionArt kind="media"/>} tag="SCREENING ROOM" title="Signal & Media" description={t('오늘은 시그널 한 편 볼까요? 무대랑 직캠도 모아뒀어요')}/>}
    <nav className="tabs route-tabs" aria-label={t('미디어 메뉴')}>{tabs.map(([id,label])=><a key={id} aria-current={id===mode||id==='stage'&&mode==='record'?'page':undefined} href={href('media',id)}>{t(label)}</a>)}</nav>
    <div className="feature-body">{mode==='same'?<Suspense fallback={<progress/>}><Same213 key={route.query.toString()} initial={route.query.get('video')}/></Suspense>:mode==='parts'?<Suspense fallback={<progress/>}><LiveParts key={route.query.toString()} initial={route.query.get('video')}/></Suspense>:mode==='mv'?<Suspense fallback={<progress/>}><MusicVideos key={route.query.toString()} initial={route.query.get('video')}/></Suspense>:mode==='vault'?<Suspense fallback={<progress/>}><Vault query={route.query}/></Suspense>:mode==='record'?<Suspense fallback={<progress/>}><ShowRecord id={route.query.get('event')||''}/></Suspense>:mode==='tv'?<Suspense fallback={<progress/>}><TV key={route.query.toString()} query={route.query}/></Suspense>:mode==='badge-war'?<Suspense fallback={<progress/>}><BadgeWar params={route.query}/></Suspense>:mode==='instagram'?
      <Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><InstagramPosts/></Suspense>:
      <MediaIndex key={mode+route.query.toString()} mode={mode} params={route.query}/>}</div>
  </div>
}

addCaptions({
  "오늘은 시그널 한 편 볼까요? 무대랑 직캠도 모아뒀어요": [
    "A SIGNAL for today? There are stages and fancams here too",
    "今日はSIGNALを一本どうですか？ステージもチッケムもあります", "오늘은 시그널 한 편 어때요?\n다시 보고 싶은 무대와 직캠도 골랐어요"
  ]
})
