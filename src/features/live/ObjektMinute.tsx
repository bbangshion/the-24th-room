import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Maximize2 } from 'lucide-react'
import { href } from '../../app/routes'
import { kstTimestamp } from '../../app/dates'
import { LazyImage, Modal } from '../../components/ui'
import { supabaseOrigin } from '../../data/archiveLive'
import type { ActivityMetric, ObjektActivity } from '../../data/archivePulse'
import type { IndexedCard, RecentCard } from '../../data/objektMinute'
import { t, useLocale } from '../../i18n/locale'
import { nameFor,recordText } from '../../i18n/records'
import { useCardImages, useObjektMinute } from './useObjektMinute'
import './objektMinute.css'
import './live2041.css'

const labels={sent:'전송',spun:'스핀 투입',minted:'민팅'} as const
const filters=['sent','spun','minted'] as const
const empty:readonly RecentCard[]=[]
const kst=(v:string)=>new Date(Date.parse(v)+32400000).toISOString()
const tokenPath='https://basescan.org/nft/0xfff1b07ea8439d571c35dd36e942c66e3f63f56c/'
const cardKey=(row:RecentCard)=>row.id+'|'+row.editionId

function describe(row:RecentCard,card?:IndexedCard){
  const meta=row.detail
  const ids=card?.members.length?card.members:meta?.members??[]
  const member=ids.map(id=>id+' '+nameFor(id)).join(' ')
  const serial=meta?.serial??card?.serial
  const klass=meta?.klass??card?.klass
  const season=meta?.season??card?.season
  const series=[season,klass&&(/class$/i.test(klass)?klass:klass+' Class')].filter(Boolean).join(' ')
  const image=card?.image??meta?.image??card?.original
  const original=meta?.image??card?.original??image
  return {member,serial,series,image,original,token:meta?.tokenId??row.tokenId}
}

type Selection={row:RecentCard;card?:IndexedCard}
function Preview({row,card,close}:Selection&{close:()=>void}){
  const {member,serial,series,image,original,token}=describe(row,card)
  return <Modal label={member&&serial?member+' '+serial:recordText(row.label)} className="minute-preview" onClose={close}>
    <LazyImage className="minute-large" src={original} backup={image} alt={recordText(row.label)} label={serial}/>
    <p>{series||recordText(row.label)}</p>
    <p><strong>{t(labels[row.metric])}</strong> <time dateTime={row.at}>{kst(row.at).slice(0,19).replace('T',' ')} KST</time></p>
    <div className="minute-links">
      {card&&<a href={href('objekt','catalog',{q:card.title})} onClick={close}>{t('도감에서 보기')} </a>}
      {original&&<a href={original} target="_blank" rel="noopener noreferrer">{t('사진 크게 보기')} </a>}
      {token&&<a href={tokenPath+token} target="_blank" rel="noopener noreferrer">Token #{token} </a>}
    </div>
  </Modal>
}

export default function ObjektMinute({origin,backup}:{origin?:string;backup:ObjektActivity|null}){
  const locale=useLocale()
  const [filter,setFilter]=useState<ActivityMetric|'all'>('all')
  const [extra,setExtra]=useState<string>()
  const [focus,setFocus]=useState<Selection|null>(null)
  const [attempt,retry]=useState(0)
  const [now,tick]=useState(Date.now)
  useEffect(()=>{
    function update(){if(!document.hidden)tick(Date.now())}
    const timer=window.setInterval(update,15000)
    document.addEventListener('visibilitychange',update)
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',update)}
  },[])
  const read=useObjektMinute(origin,attempt)
  const sample=read?.value
  const fallback=backup?.chain==='base'&&backup.recent.length&&(!sample||backup.through>sample.through)?backup:null
  const through=fallback?.through??sample?.through
  const sourceRows=fallback?.recent??sample?.recent??empty
  const full=useMemo(()=>[...sourceRows].sort((a,b)=>b.at.localeCompare(a.at)||b.id.localeCompare(a.id,'en',{numeric:true})),[sourceRows])
  const minute=fallback?null:sample?.minute
  const extraKey=minute?.start+'|'+filter
  const current=useMemo(()=>{
    if(filter==='all'||!minute)return undefined
    const known=new Map(full.map(row=>[cardKey(row),row]))
    return minute.events.filter(row=>row.metric===filter).map(row=>row.detail?row:known.get(cardKey(row))??row)
  },[filter,minute,full])
  const rows=useMemo(()=>current?current.slice(0,extraKey===extra?32:8):filter==='all'?full:full.filter(r=>r.metric===filter),[full,filter,current,extraKey,extra])
  const cards=useCardImages(rows)
  if(!supabaseOrigin(origin)&&!fallback)return null
  const lag=through?Math.max(0,Math.floor((now-Date.parse(through))/60000)):0
  const stale=!!(fallback||read?.failed||sample?.retrying||through&&Date.now()-Date.parse(through)>=3*60000)
  const say=(ko:string,en:string,ja:string)=>locale==='ko'?ko:locale==='ja'?ja:en
  const number=new Intl.NumberFormat(locale)
  const shown=filter!=='all'&&minute&&current?t('이 1분 동안 {0}장 중 {1}장',number.format(minute.counts[filter]),number.format(rows.length)):t('종류별 최신 4장')
  const day=kst(new Date(now).toISOString()).slice(0,10)
  return <section className="minute" aria-labelledby="minute-title">
    <header className="minute-title">
      <h3 id="minute-title">{t('Objekt 전송·스핀')}</h3>
      <span className="minute-status" data-active={!!through&&!stale}>{read?.offline?say('오프라인','Offline','オフライン'):stale?(sample?.retrying&&!read?.failed&&!fallback?(locale==='ko'?'수집 재시도 중':locale==='ja'?'再取得中':'Retrying'):t('최근 확인 값')):through?(locale==='ko'?'15초마다 확인':locale==='ja'?'15秒ごとに確認':'Checks every 15s'):t('수집 확인 중')}</span>
    </header>
    <div className="sync23">
      <span>{through?<>{locale==='ko'?'집계 기준':locale==='ja'?'集計時刻':'Data through'} <time dateTime={through}>{kstTimestamp(through)}</time>{lag>=3&&<strong> {number.format(lag)}{locale==='ko'?'분 전':locale==='ja'?'分前':' min ago'}</strong>}</>:read?.failed?(locale==='ko'?'연결을 확인해 주세요':locale==='ja'?'接続を確認してください':'Check your connection'):null}</span>
      {stale&&!read?.offline&&supabaseOrigin(origin)&&<button type="button" onClick={()=>retry(i=>i+1)}>{locale==='ko'?'다시 확인':locale==='ja'?'再確認':'Refresh'}</button>}
    </div>
    <div className="minuteWindow2041">
      <span>{say('최근 거래 집계','Recent events','直近の取引')}　{sample?kst(sample.through).slice(5,19).replace('T',' ')+' KST':'—'}</span>
      <span>{say('5분 단위 통계','5 min summary','5分ごとの集計')}　{backup?kst(backup.through).slice(5,19).replace('T',' ')+' KST':'—'}</span>
      {read?.received&&<span>{say('최근 거래 응답','Events received','取引データ受信')}　{kst(new Date(read.received).toISOString()).slice(5,19).replace('T',' ')} KST</span>}
      {fallback?<strong>{say('요약 자료에서 최근 카드를 표시해요','Showing cards from the summary','集計からカードを表示しています')}</strong>:
       stale&&sample&&<strong>{say('확인한 구간까지만 표시해요','Only verified intervals are shown','確認できた期間のみ表示します')}</strong>}
    </div>
    <div className="minute-meta">
      {minute?<time dateTime={minute.start}>{kstTimestamp(minute.start)} {t('1분간 집계')}</time>:
        <span>{fallback?t('최근 활동'):t('첫 1분 집계를 기다리고 있어요')}</span>}
      <button type="button" aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>{t('전체 보기')}</button>
    </div>
    {minute&&<span className="minute-hint">{t('숫자를 누르면 그 1분의 카드를 볼 수 있어요')}</span>}
    <div className="minute-counts" role="group" aria-label={t('활동별 카드 보기')}>
      {filters.map(metric=><button key={metric} type="button" aria-pressed={filter===metric}
        aria-label={t('{0} 기록',t(labels[metric]))+' '+(minute?number.format(minute.counts[metric]):'—')}
        onClick={()=>setFilter(active=>active===metric?'all':metric)}>
        <span>{t(labels[metric])}</span>
        <strong>{minute?number.format(minute.counts[metric]):'—'}</strong>
      </button>)}
    </div>
    <div className="minute-meta minute-list-head">
      <span>{shown}</span>
      {through&&<time dateTime={through}>{t('집계 기준')} {kst(through).slice(5,19).replace('T',' ')} KST</time>}
    </div>
    {rows.length?<ol className="minute-list">
      {rows.map(row=>{
        const card=cards.get(cardKey(row))
        const resolved=cards.has(cardKey(row))
        const {member,serial,series,image,original,token}=describe(row,card)
        const clock=kst(row.at)
        return <li key={cardKey(row)}>
          <button type="button" aria-haspopup="dialog" onClick={()=>setFocus({row,card})}>
            <span className="minute-photo">
              {resolved&&<LazyImage as="span" src={image} backup={original} alt={recordText(row.label)} label={serial} aspect="5/7"/>}
              {resolved&&image&&<Maximize2 size={14} aria-hidden/>}
            </span>
            <span className="minute-info">
              <span className="minute-event"><b>{t(labels[row.metric])}</b>
                <time dateTime={row.at}>{clock.slice(0,10)===day?'':clock.slice(5,10)+' '}{clock.slice(11,19)}</time>
              </span>
              <strong>{member&&serial?member:recordText(row.label)}</strong>
              <span className="minute-series">{member&&serial&&<em>{serial}</em>}{series}</span>
              {token&&<span className="minute-token">Token #{token}</span>}
            </span>
          </button>
        </li>
      })}
    </ol>:<p className="minute-wait" role="status">{current&&minute&&filter!=='all'?(minute.counts[filter]?t('이 구간의 카드 정보가 부족해요'):t('이 1분 동안 해당 활동이 없었어요')):through?t('이 종류의 최신 기록이 아직 없어요'):read?.failed?t('최신 활동 연결을 확인해 주세요'):t('수집 확인 중')}</p>}
    {current&&current.length>rows.length&&<button type="button" className="minute-more" onClick={()=>setExtra(extraKey)}>{t('이 1분의 카드 더 보기')}</button>}
    <p className="minute-note">{t('전송에는 교환과 선물이 포함될 수 있어요. 스핀은 투입한 카드 수로 집계해요.')}</p>
    {(sample?.cursor||stale)?<p className="minute-note">{t('확인된 시점까지 표시하고 있어요')}</p>:null}
    {focus&&<Preview {...focus} card={focus.card??cards.get(cardKey(focus.row))} close={()=>setFocus(null)}/>}
  </section>
}
