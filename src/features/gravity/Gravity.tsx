import {Source183} from '../../components/Sources183'
import {Coverage203} from './News203'
import Live181 from './Live181'
import {L} from '../os/common'
import { memberNames, optionsForMembers, recordText } from '../../i18n/records'
import { t, getLocale } from '../../i18n/locale'
import './ballots210.css'
import { useMemo, useState } from 'react'
import { dateText, kstDay } from '../../app/dates'
import { href } from '../../app/routes'
import { CompetitionLoading, CompetitionTargets, MemberLinks } from '../../components/Competition'
import { Empty, Eyebrow, FeedNote, Modal, Pagination, Select, Tabs, TextSearch, formatted, usePagination } from '../../components/ui'
import { useGravityFeed } from '../../data/CompetitionFeeds'
import { gravityCategories, gravityResult, gravityTotal, isMemberId } from '../../data/competitions'
import type { GravityPoll, GravityRecord, GravityType } from '../../data/competitions'
import { matchWords, searchText, sortedOptions } from '../../data/search'

const all = ['all','전체'] as const
const categories = ['grand','event','special'] as const
const filters = [all, ...categories.map(type => [type, gravityCategories[type]] as const)] as const
const percent = new Intl.NumberFormat('ko-KR', { style:'percent', maximumFractionDigits:2 })
const day = (value: string) => value.includes('T') ? kstDay(new Date(value)) : value
function period(start: string, end?: string) {
  return !end || day(start) === day(end) ? dateText(day(start)) : `${dateText(day(start))} – ${dateText(day(end))}`
}

function VoteBars({ poll, compact = false }: { poll:GravityPoll; compact?:boolean }) {
  const sorted = [...poll.choices].sort((a,b) => (b.como ?? -1) - (a.como ?? -1))
  const comparable = poll.totalComo !== null && poll.choices.every(x=>x.como!==null) && poll.choices.reduce((s,x)=>s+(x.como??0),0)===poll.totalComo
  const choices = compact ? sorted.filter(row => row.como !== null).slice(0,3) : sorted
  if (!choices.length) return compact ? null : <p className="feed-note">{t('공개 기록에서 후보별 결과를 확인할 수 없어요')}</p>
  return <div className={`vote-bars${compact ? ' vote-bars-compact' : ''}`} aria-label={t('{0} 후보별 COMO',recordText(poll.title))} role="group">{!compact&&!comparable&&poll.totalComo!==null&&<p className="feed-note">{getLocale()==='ko'?'후보 합계와 총계가 일치하지 않거나 일부 값이 없어 득표율을 표시하지 않아요':getLocale()==='ja'?'合計の不一致や欠損のため割合を非表示にしています':'Percentages hidden because totals differ or counts are incomplete'}</p>}{choices.map((row,index) => {
    const share = comparable && row.como !== null && poll.totalComo ? row.como / poll.totalComo : undefined
    return <div className="vote-row" key={`${recordText(row.title)}:${index}`} data-selected={row.selected || undefined}>
      <div className="vote-label"><span>{recordText(row.title)}</span>{row.selected && <small>{t('선정')}</small>}</div>
      {share !== undefined && <div className="bar-track" aria-hidden="true"><i style={{width:`${share * 100}%`}}/></div>}
      <span className="vote-number">{row.como === null ? t('득표 미확인') : `${formatted(row.como)} COMO`}{share !== undefined && <b>{percent.format(share)}</b>}</span>
      {!compact && row.members.length > 0 && <MemberLinks members={row.members}/>}
    </div>
  })}</div>
}

function GravityDetail({ row, close, all, focus, live }: { row:GravityRecord; close:()=>void; all:GravityRecord[];focus:string;live:boolean }) {
  const outcome = gravityResult(row)
  return <Modal label={recordText(row.title)} onClose={close} className="competition-modal">
    <div className="competition-modal-body">
      <p className="mini-meta">{gravityCategories[row.category]} {period(row.start,row.end)}{row.publishedCategory && row.category === 'special' && row.publishedCategory !== 'special-gravity' ? ' COSMO Event Gravity' : ''}</p>
      <Live181 rows={[row]} detail all={all} focus={focus} live={live}/>
      {row.topic && <p>{recordText(row.topic)}</p>}
      {row.members.length > 0 && <div className="competition-block"><h3>{t('확인된 참여 멤버')}</h3><MemberLinks members={row.members}/></div>}
      {outcome && <div className="competition-block"><h3>{t('최종 선정')}</h3><p>{recordText(outcome)}</p></div>}
      {row.polls.length ? <div className="poll-list">{row.polls.map(poll => <section className="poll" key={poll.id} aria-label={recordText(poll.title)}>
        <div className="poll-heading"><div><h3>{recordText(poll.title)}</h3>{poll.start && <span className="mini-meta">{period(poll.start,poll.end)}</span>}</div>
          <span className="mini-meta">{poll.totalComo === null ? t('총 COMO 미확인') : `${formatted(poll.totalComo)} COMO`}</span></div>
        {poll.tallyBlock&&<p className="mini-meta">
          <a href={'https://basescan.org/block/'+poll.tallyBlock} target="_blank" rel="noreferrer">Base #{poll.tallyBlock}</a>
          {'　'}{formatted(poll.tallyVotes??0)} {L('건 개표','votes revealed','件開票')}
          {!outcome&&'　'+L('공식 선정 발표 대기','Awaiting official selection','公式結果待ち')}
        </p>}
        <VoteBars poll={poll}/>
        {poll.source !== row.source && <Source183 url={poll.source} label={recordText(poll.title)} group="Gravity"/>}
      </section>)}</div> : <p className="feed-note">{t('회차별 후보와 COMO 세부 집계는 공개 자료에서 확인되지 않았어요')}</p>}
      <CompetitionTargets gravityId={row.id} targets={row.targets}/>
      <Source183 url={row.source} label={t('투표 원문')} group="Gravity"/>
      {row.references?.filter(url=>url!==row.source).map((url,i)=><Source183 key={url} url={url} label={t('대조 자료')+' '+(i+1)} group="Gravity"/>)}
    </div>
  </Modal>
}

function GravityCard({ row, query }: { row:GravityRecord; query:Record<string,string> }) {
  const result = gravityResult(row)
  const open=row.polls.some(p=>p.start&&p.end&&Date.parse(p.start)<=Date.now()&&Date.parse(p.end)>Date.now())
  const { count,total } = gravityTotal(row)
  const highlight = [...row.polls].reverse().find(poll => poll.totalComo !== null && poll.choices.some(choice=>choice.como!==null))
  const high=highlight?.tallyBlock&&!result&&!open&&highlight.end&&Date.parse(highlight.end)<=Date.now()?Math.max(...highlight.choices.map(c=>c.como??0)):0
  const leaders=high?highlight?.choices.filter(c=>c.como===high).map(c=>recordText(c.title)).join(', '):undefined
  const detail=href('archive','gravity',query,row.id)
  return <article className="gravity-card" data-reveal>
    <div className="competition-card-top"><Eyebrow>ARCHIVE {String(row.number).padStart(3,'0')}</Eyebrow><span className="competition-tag">{gravityCategories[row.category]}</span></div>
    <div className="competition-card-title"><p className="mini-meta">{period(row.start,row.end)}</p><h3><a href={detail}>{recordText(row.title)}</a></h3></div>
    {row.topic && row.topic !== row.title && <p className="competition-description">{recordText(row.topic)}</p>}
    {row.members.length > 0 && <p className="competition-roster" title={memberNames(row.members)}>{memberNames(row.members)}</p>}
    <div className="competition-result"><span>{result ? t('최종 선정') : leaders ? L('개표 1위','Most COMO','開票1位') : t('결과 기록')}</span><strong>{open?L('투표 중','Voting','投票中'):result || leaders || (getLocale()==='ko'?'최종 결과 미확인':getLocale()==='ja'?'最終結果は未確認':'Final result unverified')}</strong></div>
    <div className="competition-card-bottom"><span>{count ? `${formatted(total)} COMO${count !== row.polls.length ? t(' · {0}/{1}개 투표',count,row.polls.length) : ''}` : open?L('실시간 집계 보기','Live totals','投票状況'):t('COMO 집계 미확인')}</span>
      <a className="text-link" href={detail} aria-label={t('{0} 상세 기록',recordText(row.title))}>{t('상세 기록')+ ' '}</a></div>
    {row.polls.length > 1 && <p className="mini-meta">{row.polls.length}{t('개 투표')}{highlight ? t(' · {0} 상위 득표',highlight.title) : ''}</p>}
    {highlight && <VoteBars poll={highlight} compact/>}
  </article>
}

export default function Gravity({ params, detail }: { params:URLSearchParams; detail?:string }) {
  const feed = useGravityFeed()
  const [category,setCategory] = useState<GravityType|'all'>(() => categories.find(item=>item===params.get('category')) || 'all')
  const [year,setYear] = useState(params.get('year') || 'all')
  const [member,setMember] = useState(params.get('member') || 'all')
  const [q,setQ] = useState(params.get('q') || '')
  const [order,setOrder] = useState('latest')
  const items = feed.value?.items
  const indexed = useMemo(() => items?.map(row => ({
    row, index:searchText([row.title,row.topic,...row.polls.map(p=>p.id.replace('cosmo-poll-','#')),gravityResult(row),memberNames(row.members),...row.members,...row.polls.flatMap(poll=>poll.choices.map(choice=>choice.title))].filter(Boolean).join(' ')),
  })) ?? [],[items])
  const rows = useMemo(() => {
    const filtered = indexed.filter(({row,index}) => (category === 'all' || row.category === category) &&
      (year === 'all' || day(row.start).startsWith(year)) && (!isMemberId(member) || row.members.includes(member)) && matchWords(index,q))
      .map(({row}) => row)
    return order === 'oldest' ? filtered.reverse() : filtered
  },[indexed,category,year,member,q,order])
  const page = usePagination(rows,[category,year,member,q,order].join('|'),12)
  const selected = detail && items?.find(row=>row.id===detail)
  const filterQuery = Object.fromEntries([['category',category],['year',year],['member',member],['q',q.trim()]].filter(([,value])=>value && value!=='all'))
  const close = () => { window.location.hash=href('archive','gravity',Object.fromEntries(params)) }
  const reset = () => { setQ(''); setYear('all'); setMember('all'); setCategory('all') }
  return <section aria-label={t('Gravity 결과 아카이브')} className="competition ballots210">
    {!selected&&<Live181 rows={rows} all={items||[]} focus={member} live={feed.status==='live'} retry={feed.retry} includeNew={category==='all'&&year==='all'&&member==='all'&&!q.trim()}/>}
    <header className="ledger210"><h2>{L('투표 기록','Voting records','投票記録')}</h2><span>COSMO</span></header>
    <Tabs label={t('Gravity 유형')} value={category} onChange={setCategory} choices={filters}/>
    <div className="filters competition-filters">
      <TextSearch label={t('Gravity 검색')} value={q} onChange={setQ} placeholder={t('투표 주제, 후보 또는 결과')}/>
      <Select label={t('Gravity 연도')} value={year} onChange={setYear} choices={[all,...sortedOptions(items?.map(row=>day(row.start).slice(0,4))??[],'desc')]}/>
      <Select label={t('Gravity 멤버')} value={member} onChange={setMember} choices={[all,...optionsForMembers()]}/>
      <Select label={t('Gravity 정렬')} value={order} onChange={setOrder} choices={[[ "latest",t('최신순') ],[ "oldest",t('오래된순') ]]}/>
    </div>
    {!items ? <CompetitionLoading failed={feed.status==='unavailable'} retry={feed.retry}/> : <>
      <FeedNote fallback={feed.status==='fallback'}/>
      {feed.status==='retained'&&<p className="feed-note">{L('목록 갱신이 지연돼 마지막으로 확인한 기록을 표시해요','Showing the last available list','更新遅延のため前回の一覧を表示中')}</p>}
      <p className="result-count" aria-live="polite">{t('{0}건 · 전체 기록 {1}건',formatted(rows.length),formatted(items.length))}</p>
      {category === 'special' && <p className="feed-note">{t('Special은 방송·캠페인 관련 투표를 묶은 아카이브 분류')}</p>}
      <div className="gravity-cards" ref={page.section}>{page.rows.map(row => <GravityCard key={row.id} row={row} query={filterQuery}/>)}</div>
      {!rows.length && <Empty action={<button className="button outline" type="button" onClick={reset}>{t('필터 초기화')}</button>}>{t('조건에 맞는 Gravity 기록이 없어요')}</Empty>}
      <Pagination page={page.page} size={page.size} total={rows.length} change={page.move}/>
      <Coverage203 all={items}/>
    </>}
    {selected && <GravityDetail key={selected.id} all={items||[]} focus={member} live={feed.status==='live'} row={selected} close={close}/>}
    {detail && items && !selected && <Empty action={<a href={href('archive','gravity')} className="text-link">{t('Gravity 목록')}</a>}>{t('요청한 투표 기록을 찾을 수 없어요')}</Empty>}
  </section>
}
