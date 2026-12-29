import './captions'
import {L} from '../os/common'
import {PairAlbums} from '../members/PhotoAlbums'
import PairMap from './PairMap'
import { Download } from 'lucide-react'
import { lazy,Suspense,useCallback,useMemo,useState } from 'react'
import { dateText,useToday } from '../../app/dates'
import { href } from '../../app/routes'
import { External,FeedNote,SectionTitle,Select,TextLink,Pagination,usePagination,Empty,formatted } from '../../components/ui'
import { dimensions,memberIndex } from '../../data/catalog'
import { useBadgeFeed } from '../../data/CompetitionFeeds'
import { useFeed } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import { t,useLocale } from '../../i18n/locale'
import { nameFor,optionsForMembers,recordText } from '../../i18n/records'
import type { JointEntry, JointKind } from './model'
import { useChemistry } from './useChemistry'
import { saveChemistryPrint } from './chemistryPrint'
import './chemistry.css'

const PairYears=lazy(()=>import('../home/Universe').then(m=>({default:m.PairYears})))
const allModes = ['all','signal','badge','activity'] as const
const kinds: Record<JointKind,string> = { signal:'SIGNAL',badge:'BADGE WAR',activity:'공동 활동' }

function EntryLink({ entry }: {entry:JointEntry}) {
  if (entry.kind==='badge' && entry.season) return <TextLink href={href('media','badge-war',{season:entry.season,episode:entry.id})}>{recordText(entry.title)}</TextLink>
  if (entry.kind==='signal') return <TextLink href={href('media','signal',{video:entry.id})}>{recordText(entry.title)}</TextLink>
  return <External href={entry.source}>{recordText(entry.title)}</External>
}

export default function ChemistryAnalyzer({ initialLeft,initialRight,params }: { params?:URLSearchParams;initialLeft?:string|null;initialRight?:string|null }) {
  const locale = useLocale(), today = useToday()
  const returning=history.state?.pair14
  if(returning?.hash===location.hash){
    params=new URLSearchParams(returning.search)
    initialLeft=params.get('left')
    initialRight=params.get('right')
  }
  const [left,setLeft] = useState<MemberId>(()=>memberIndex.has(initialLeft as MemberId)?initialLeft as MemberId:'S01')
  const [right,setRight] = useState<MemberId>(()=>memberIndex.has(initialRight as MemberId)&&initialRight!==left?initialRight as MemberId:left==='S24'?'S01':'S24')
  const [year,choose]=useState(/^20[0-9]{2}$/.test(params?.get('year')||'')?params!.get('year')!:'')
  const [detail,setDetail]=useState('photos')
  const [mode,setMode] = useState<typeof allModes[number]>('all')
  const [print,setPrint] = useState<'idle'|'saving'|'saved'|'error'>('idle')
  const {value:latest,status:latestStatus} = useFeed('latest')
  const {value:videos,status:videoStatus} = useFeed('videos')
  const badge = useBadgeFeed()
  const input = useMemo(()=>({
    dimensions,signals:videos.items.filter(item=>item.kind==='signal' && item.official),seasons:badge.value?.seasons ?? [],activities:latest.events,
  }),[badge.value,latest.events,videos.items])
  const choosePair=useCallback((a:MemberId,b:MemberId)=>{setLeft(a);setRight(b);setPrint("idle")},[])
  const answer=useChemistry(input,[left,right],today)
  const result=answer?.result
  const items=useMemo(()=>result?.entries.filter(entry=>mode==='all'||entry.kind===mode) ?? [],[mode,result])
  const page=usePagination(items,`${left}/${right}/${mode}`,12)
  const flags=optionsForMembers(locale)
  const valid=left!==right
  const percent=result?.union ? (100*result.shared.length/result.union).toLocaleString(locale,{maximumFractionDigits:1}) : '0'
  const label=(entry?:JointEntry)=>entry?.date ? `${dateText(entry.date)} ${recordText(entry.title)}` : t('확인된 날짜 없음')
  const partial = latestStatus==='fallback' || videoStatus==='fallback' || badge.status!=='live' && badge.status!=='retained'

  async function saveInfographic() {
    if (!result || print==='saving') return
    setPrint('saving')
    try {
      const saved = await saveChemistryPrint(result,[
        [t('가장 이른 공동 기록'),label(result.first)],
        [t('하우스 공동 기록'),label(result.house)],
        [t('첫 대면 기록'),label(result.meeting)],
        [t('자료 범위'),partial?t('현재 수신된 자료 기준'):dateText(latest.asOf)],
      ])
      setPrint(saved?'saved':'error')
    } catch { setPrint('error') }
  }

  return <section className="chemistry" aria-label={t('케미스트리 분석')}>
    <SectionTitle tag="CHEMISTRY STUDY" title={t('두 멤버의 공동 기록')}><TextLink href={href('lab','dimension')}>{t('가상 디멘션 스튜디오')}</TextLink></SectionTitle>
    <div className="filters chemistry-controls">
      <Select label={t('첫 번째 멤버')} value={left} choices={flags.filter(([id])=>id!==right)} onChange={id=>{setLeft(id as MemberId);setPrint('idle')}}/>
      <Select label={t('두 번째 멤버')} value={right} choices={flags.filter(([id])=>id!==left)} onChange={id=>{setRight(id as MemberId);setPrint('idle')}}/>
      <button type="button" className="button outline" disabled={!valid} onClick={()=>{setLeft(right);setRight(left);setPrint('idle')}}>{t('멤버 순서 바꾸기')}</button>
    </div>
    <PairMap year={year} choose={choose} initialDuet={params?.get('duet')==='1'} initialScenes={params?.get('scenes')==='1'} videos={videos.items} left={left} right={right} onPick={choosePair}/>
    <div className="pairSections">
      <button aria-pressed={detail==='photos'} onClick={()=>setDetail('photos')}>{L('함께 찍은 사진','Photos together','一緒の写真')}</button>
      <button aria-pressed={detail==='years'} onClick={()=>setDetail('years')}>{L('연도별 기록','By year','年別記録')}</button>
      <button aria-pressed={detail==='history'} onClick={()=>setDetail('history')}>{L('디멘션과 활동 기록','Dimensions & activities','ディメンションと活動')}</button>
    </div>
    <div hidden={detail!=='photos'}><PairAlbums left={left} right={right}/></div>
    {detail==='years'&&<Suspense fallback={<p>…</p>}><PairYears year={year} choose={choose} id={left} other={right} compare={id=>choosePair(left,id)}/></Suspense>}
    {detail==='history'&&<div className="pairHistory">
    <p className="feed-note">{L('지도는 24인 단체 영상을 제외한 수치예요 아래에서는 공식 SIGNAL과 배지전쟁 미션, 함께한 일정을 따로 세요','The map excludes full-group videos These counts track official SIGNAL, Badge War missions and shared events separately','マップは24人の動画を除外。ここでは公式SIGNAL、バッジ戦のミッション、共同日程を別々に集計します')}</p>
    <FeedNote fallback={partial}/>
    {!badge.value && badge.status==='unavailable' && <button type="button" className="button outline" onClick={badge.retry}>{t('배지전쟁 기록 다시 불러오기')}</button>}
    {!valid && <Empty>{t('서로 다른 두 멤버를 선택해 주세요')}</Empty>}
    {valid && !result && <p role={answer?.failed?'alert':'status'} className="feed-note">{t(answer?.failed?'공동 기록을 계산할 수 없어요':'공동 기록을 계산하는 중')}</p>}
    {result && <><article className="chemistry-sheet" data-chemistry-pair={`${left}-${right}`}>
      <div className="chemistry-identity">
        <span className="mini-meta">{left} × {right}</span>
        <h3>{nameFor(left)} <span aria-hidden>×</span> {nameFor(right)}</h3>
        <div className="chemistry-measure"><span>{t('공동 디멘션 비율')}</span><strong>{percent}%</strong></div>
        <progress max={Math.max(1,result.union)} value={result.shared.length} aria-label={t('공동 디멘션 비율')}/>
        <p className="mini-meta">{t('함께 속한 디멘션 {0}개 / 두 멤버가 속한 전체 {1}개',result.shared.length,result.union)}</p>
      </div>
      <div className="chemistry-copy">
        <dl className="chemistry-counts"><div><dt>SIGNAL</dt><dd>{formatted(result.signals)}</dd></div><div><dt>BADGE WAR</dt><dd>{formatted(result.badges)}</dd></div><div><dt>{t('공동 활동')}</dt><dd>{formatted(result.activities)}</dd></div></dl>
        <dl className="chemistry-milestones">
          <dt>{t('가장 이른 공동 기록')}</dt><dd>{result.first ? <><time dateTime={result.first.date}>{dateText(result.first.date!)}</time> <EntryLink entry={result.first}/></> : t('확인된 날짜 없음')}</dd>
          <dt>{t('하우스 공동 기록')}</dt><dd>{result.house ? <><time dateTime={result.house.date}>{dateText(result.house.date!)}</time> <EntryLink entry={result.house}/></> : t('기록에서 확인할 수 없어요')}</dd>
          <dt>{t('첫 대면 기록')}</dt><dd>{result.meeting ? <><time dateTime={result.meeting.date}>{dateText(result.meeting.date!)}</time> <EntryLink entry={result.meeting}/></> : t('기록에서 확인할 수 없어요')}</dd>
        </dl>
        <p className="mini-meta">{t('가장 이른 공동 기록은 수록된 활동과 영상의 공개일 기준')}</p>
      </div>
    </article>
    <div className="inline-actions chemistry-export"><button type="button" className="button primary" disabled={print==='saving'} onClick={()=>void saveInfographic()}><Download size={17} aria-hidden/>{t('케미스트리 PNG 저장')}</button>
      <span role="status" className="mini-meta">{print==='saved'?t('PNG 저장을 시작했어요'):print==='error'?t('이 기기에서 PNG를 만들 수 없어요'):print==='saving'?t('PNG 파일을 만드는 중'):''}</span></div>
    <SectionTitle tag="SHARED DIMENSIONS" title={t('공동 디멘션')}/>
    {result.shared.length?<ul className="chemistry-dimensions">{result.shared.map(dimension=><li key={dimension.id}><a className="small-link" href={href('archive','dimensions',{dimension:dimension.id})}>{recordText(dimension.title)}</a></li>)}</ul>:<Empty>{t('공동 디멘션이 없어요')}</Empty>}
    <SectionTitle tag="TIMELINE" title={t('공동 기록 타임라인')}/>
    <p className="feed-note">{t('SIGNAL은 확인된 멤버 태그, BADGE WAR는 회차별 미션·배지 기록을 기준으로 집계')}</p>
    <div className="tabs" role="group" aria-label={t('공동 기록 분류')}>{allModes.map(key=><button key={key} type="button" aria-pressed={mode===key} onClick={()=>setMode(key)}>{key==='all'?t('전체'):t(kinds[key])}</button>)}</div>
    {items.length?<div ref={page.section}><ol className="chemistry-timeline">{page.rows.map(entry=><li key={`${entry.kind}:${entry.id}`}>
      <span className="mini-meta">{entry.date?<time dateTime={entry.date}>{dateText(entry.date)}</time>:t('날짜 미상')} {t(kinds[entry.kind])}</span>
      <EntryLink entry={entry}/>
    </li>)}</ol></div>:<Empty>{t('이 분류에 수록된 공동 기록이 없어요')}</Empty>}
    <Pagination page={page.page} size={page.size} total={items.length} change={page.move}/></>}
    </div>}
  </section>
}
