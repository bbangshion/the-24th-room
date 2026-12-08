import { nameFor, optionsForMembers, recordText } from '../../i18n/records'
import '../live/liveCopy'
import { t } from '../../i18n/locale'
import { Check, ChevronsUpDown, Heart, Medal, RotateCcw, Trophy } from 'lucide-react'
import { lazy, Suspense, useDeferredValue, useMemo, useState } from 'react'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { recordWinner, toggleItem, useWav } from '../../app/wavState'
import { ObjektCard, ObjektModal } from './ObjektCards'
import { Empty, Eyebrow, FeedNote, Heading, LazyImage, Pagination, Select, TextSearch, formatted, usePagination } from '../../components/ui'
import { memberIndex, members } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import { OrientationControl } from '../hologram/HolographicObjektCard'
import type { MemberId, Objekt as Item } from '../../data/model'
import { searchText,recordIndex,sortedOptions } from '../../data/search'
import { chooseWinner, startBracket } from './bracket'
import type { Bracket } from './bracket'

const ObjektLiveTracker=lazy(()=>import('../live/ObjektLiveTracker'))
const views=[['catalog','도감'],['owned','내 소장'],['wish','위시리스트'],['worldcup','Objekt 월드컵'],['live','발행·민팅']] as const
function MultiPick({label,values,onChange,options}: {label:string;values:string[];onChange:(values:string[])=>void;options:readonly (readonly [string,string])[]}) {
  return <details className="multi-filter"><summary>{label}{values.length?` (${values.length})`:''}<ChevronsUpDown size={15} aria-hidden/></summary>
    <div className="multi-panel"><button type="button" onClick={()=>onChange([])} className="text-link">{t('전체 선택 보기')}</button>
      <div className="multi-options" role="group" aria-label={label}>{options.map(([id,name])=><label key={id}>
        <input type="checkbox" checked={values.includes(id)} onChange={e=>onChange(e.target.checked?[...values,id]:values.filter(value=>value!==id))}/>{name}</label>)}</div>
    </div>
  </details>
}
function Catalogue({mode,param}:{mode:string;param:URLSearchParams}) {
  const feed=useFeed('archive')
  const wav=useWav()
  const [q,setQ]=useState(param.get('q') || '')
  const [season,setSeason]=useState<string[]>(param.get('season')?.split(',') || [])
  const [classes,setClasses]=useState<string[]>([])
  const [member,setMember]=useState<string[]>(param.get('member')?.split(',') || [])
  const [sort,setSort]=useState('newest')
  const [focus,setFocus]=useState<Item|null>(null)
  const search=useDeferredValue(q)
  const objekts=feed.value.objekts
  const index=useMemo(()=>objekts.map(row=>({row,index:recordIndex(row)})),[objekts])
  const seasons=useMemo(()=>sortedOptions(objekts.map(row=>row.season)),[objekts])
  const kinds=useMemo(()=>sortedOptions(objekts.map(row=>row.klass)),[objekts])
  const owned=objekts.filter(row=>!!wav.owned[row.id]).length
  const percent=objekts.length?owned/objekts.length*100:0
  const rows=useMemo(()=>{
    const tokens=searchText(search).split(' ').filter(Boolean)
    const displayed=index.filter(({row,index})=>(mode==='catalog'||!!(mode==='owned'?wav.owned:wav.wish)[row.id])&&
      (!season.length||season.includes(row.season))&&(!classes.length||classes.includes(row.klass))&&
      (!member.length||member.some(id=>row.members.includes(id as MemberId)))&&tokens.every(word=>index.includes(word))).map(entry=>entry.row)
    if(sort==='serial') displayed.sort((a,b)=>a.serial.localeCompare(b.serial,'en',{numeric:true}) || a.id.localeCompare(b.id))
    if(sort==='oldest') displayed.sort((a,b)=>a.date&&b.date?a.date.localeCompare(b.date):a.date?-1:b.date?1:0)
    return displayed
  },[index,mode,wav.owned,wav.wish,search,season,classes,member,sort])
  const page=usePagination(rows,[q,mode,season.join(),classes.join(),member.join(),sort].join('|'),20)
  return <section>
    <div className="collection-progress"><div className="progress-block"><label htmlFor="owned-progress">{t('내 소장률')+ ' '}<strong>{percent.toLocaleString('ko-KR',{maximumFractionDigits:2})}%</strong></label><progress id="owned-progress" value={owned} max={Math.max(1,objekts.length)}/></div><span>{formatted(owned)} / {formatted(objekts.length)}{t('점')}{feed.status==='fallback'?t(' · 기본 도감'):''}</span></div>
    <div className="filters objekt-filter"><TextSearch label={t('Objekt 검색')} value={q} onChange={setQ} placeholder={t('시즌, 멤버, 카드 번호')}/>
      <MultiPick label={t('시즌')} values={season} onChange={setSeason} options={seasons}/><MultiPick label={t('클래스')} values={classes} onChange={setClasses} options={kinds}/>
      <MultiPick label={t('멤버')} values={member} onChange={setMember} options={optionsForMembers()}/><Select label={t('정렬')} value={sort} onChange={setSort} choices={[["newest",t('최신순')],["oldest",t('오래된 순')],["serial",t('카드 번호순')]]}/>
      <button type="button" className="button outline" onClick={()=>{setQ('');setSeason([]);setClasses([]);setMember([]);setSort('newest')}}>{t('필터 초기화')}</button><OrientationControl/></div>
    <FeedNote fallback={feed.status==='fallback'}/><p className="result-count" aria-live="polite">{formatted(rows.length)}{t('점')}</p>
    {rows.length?<div className="objekt-grid" ref={page.section}>{page.rows.map(item=><ObjektCard key={item.id} item={item} open={()=>setFocus(item)}/>)}</div>:
      <Empty action={mode!=='catalog'?<a className="text-link" href={href('objekt','catalog')}>{t('도감 열기')}</a>:undefined}>{mode==='catalog'?t('검색 조건에 맞는 카드가 없어요'):mode==='owned'?t('조건에 맞는 소장 카드가 없어요'):t('조건에 맞는 위시 카드가 없어요')}</Empty>}
    <Pagination page={page.page} size={page.size} total={rows.length} change={page.move}/>
    {focus&&<ObjektModal item={focus} onClose={()=>setFocus(null)}/>}
  </section>
}
function WorldCup() {
  const archive=useFeed('archive').value
  const wav=useWav()
  const [bracket,setBracket]=useState<Bracket|null>(null)
  const [cards,setCards]=useState<Map<string,Item>>(new Map())
  const seeds=useMemo(()=>members.map(member=>archive.objekts.find(row=>row.members.length===1&&row.members[0]===member.id&&row.image)
    ||archive.objekts.find(row=>row.members.length===1&&row.members[0]===member.id)).filter((row):row is Item=>!!row),[archive])
  const winner=bracket?.winner?cards.get(bracket.winner):null
  const pair=bracket?bracket.round.slice(bracket.position,bracket.position+2).map(id=>cards.get(id)!).filter(Boolean):[]
  function start() {
    if(seeds.length!==24)return
    setCards(new Map(seeds.map(row=>[row.id,row])))
    setBracket(startBracket(seeds.map(row=>row.id)))
  }
  function choose(id:string) {
    if(!bracket)return
    const result=chooseWinner(bracket,id)
    if(result===bracket) return
    if(!bracket.winner&&result.winner) recordWinner(result.winner)
    setBracket(result)
  }
  return <section className="worldcup-section" aria-label={t('Objekt 이상형 월드컵')}>
    <div className="worldcup-toolbar"><div><Eyebrow>OBJEKT WORLD CUP</Eyebrow><h2>{winner?t('최종 우승'):bracket?bracket.phase===2?t('결승'):t('{0}강',bracket.phase):t('24인 Objekt 월드컵')}</h2></div>
      {bracket&&!winner&&<button type="button" className="button outline" onClick={()=>setBracket(null)}><RotateCcw size={16} aria-hidden/>{t('처음으로')}</button>}
    </div>
    {!bracket?<div className="worldcup-intro"><Trophy size={42} strokeWidth={1} aria-hidden/><p>{t('멤버마다 도감에서 한 장씩, 총 24장으로 진행')}</p><p>{t('첫 라운드에서 추첨된 8장은 16강으로 바로 올라가요')}</p><button type="button" className="button primary" onClick={start} disabled={seeds.length!==24}>{t('월드컵 시작')}</button>
      {seeds.length!==24&&<p className="feed-note">{t('24명 카드가 들어오면 시작할 수 있어요')}</p>}
      {!!wav.winners.length&&<div className="previous-winners"><Eyebrow>{t('지난 우승 카드')}</Eyebrow>{wav.winners.slice(0,3).map(({id,date},index)=><p key={`${id}-${date}-${index}`}>{recordText(archive.objekts.find(row=>row.id===id)?.title) || id}</p>)}</div>}
    </div>:winner?<div className="worldcup-winner"><Medal size={31} aria-hidden/><LazyImage src={winner.image} backup={winner.original} alt={recordText(winner.title)} label={winner.serial} accent={winner.colour}/>
      <h3>{recordText(winner.title)}</h3><div className="inline-actions"><button type="button" className="button outline" aria-pressed={!!wav.wish[winner.id]} onClick={()=>toggleItem('wish',winner.id)}><Heart size={16} aria-hidden/>{wav.wish[winner.id]?t('위시 등록됨'):t('위시에 담기')}</button><button type="button" className="button primary" onClick={start}>{t('다시 시작')}</button></div>
    </div>:<><div className="progress-block"><label htmlFor="worldcup-progress">{t('선택 진행')+ ' '}<strong>{bracket.choice} / 23</strong></label><progress id="worldcup-progress" value={bracket.choice} max={23}/></div>
      <div className="worldcup-match">{pair.map(item=><button type="button" className="worldcup-choice" key={item.id} onClick={()=>choose(item.id)} aria-label={t('{0} 선택',item.title)}>
        <LazyImage src={item.image} backup={item.original} alt={recordText(item.title)} label={item.serial} accent={item.colour || memberIndex.get(item.members[0])?.room.accent}/>
        <span>{nameFor(item.members[0])}</span><strong>{recordText(item.title)}</strong><span className="worldcup-pick"><Check size={16} aria-hidden/>{t('이 카드 선택')}</span>
      </button>)}</div></>}
  </section>
}
export default function Objekt({route}:{route:IntranetRoute}) {
  const view=views.some(([id])=>route.part===id)?route.part!:'catalog'
  return <div className="wrap page objekt-page"><Heading tag="COLLECTOR'S EDITION" title="Objekt Universe" description={t('시즌과 클래스로 찾는 Objekt 도감과 나의 컬렉션')}/>
    <nav className="tabs route-tabs" aria-label={t('Objekt 메뉴')}>{views.map(([id,name])=><a key={id} aria-current={view===id?'page':undefined} href={href('objekt',id)}>{t(name)}</a>)}</nav>
    <div className="feature-body" key={view+route.query.toString()}>{view==='worldcup'?<WorldCup/>:view==='live'?
      <Suspense fallback={<p role="status">{t('기록을 불러오는 중')}</p>}><ObjektLiveTracker/></Suspense>:
      <Catalogue mode={view} param={route.query}/>}</div>
  </div>
}
