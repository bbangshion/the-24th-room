import {Source183} from '../../components/Sources183'
import { wording } from '../../i18n/wording.js'
import './liveCopy'
import MarketPanel from '../market/Market'
import './live.css'
import { useMemo, useState } from 'react'
import { href } from '../../app/routes'
import { kstTimestamp, useToday } from '../../app/dates'
import { observe } from '../../data/archiveLive'
import { t, useLocale } from '../../i18n/locale'
import { nameFor } from '../../i18n/records'
import type { CatalogueSnapshot } from '../../data/archiveLive'
import { useLiveArchive } from './useLiveArchive'
import ObjektActivityPanel from './ObjektActivityPanel'

export default function ObjektLiveTracker() {
  const locale=useLocale()
  useToday()
  const number=useMemo(()=>new Intl.NumberFormat(locale),[locale])
  const {value,retained}=useLiveArchive('objekt')
  const feed=value?.kind==='objekt'?value:null
  const catalogue=feed?.data
  const observed=observe(feed?.observations?.ledger??null,Date.now())
  const ledger=observed.status==='available'?observed.value:null
  const stats=ledger?[
    ['확정 민팅 수량',ledger.minted],
    ['확정 거래 건수',ledger.trades],
    ['확정 거래 수량',ledger.tradedUnits],
  ] as const:[]
  return <section className="live-tracker" aria-labelledby="live-tracker-title">
    <header className="live-region-header"><div><span className="eyebrow">OBJEKT UNIVERSE</span>
      <h2 id="live-tracker-title">{t('Objekt 발행·민팅')}</h2></div></header>
    {catalogue?<div className="tracker-data"><dl className="tracker-measures">
      <div><dt>{t('도감 등록 에디션')}</dt><dd className="live-number">{number.format(catalogue.total)}</dd></div>
      {stats.map(([title,value])=><div key={title}><dt>{t(title)}</dt><dd className="live-number">{number.format(value)}</dd></div>)}
    </dl><time dateTime={catalogue.observedOn}>{catalogue.observedOn} KST</time></div>:
      <p className="live-muted" role="status">{t('수집 확인 중')}</p>}
    <MarketPanel origin={feed?.pulseBase}/>
    <ObjektActivityPanel origin={feed?.pulseBase} backup={feed?.activity}/>
    {ledger&&observed.status==='available'?<div className="live-ledger">
      <p className="live-source">{retained||Date.now()>Date.parse(observed.freshUntil)?t('최근 확인 값')+' ':''}
        <time dateTime={ledger.from}>{kstTimestamp(ledger.from)}</time> – <time dateTime={ledger.to}>{kstTimestamp(ledger.to)}</time>
        <Source183 url={ledger.source} label={t('원장 출처')} group="Objekt"/></p>
      <div className="tracker-columns">
        {!!ledger.latestMints.length&&<section><h3>{t('최근 확정 민팅')}</h3><ul>{ledger.latestMints.map(row=><li key={row.id+row.at}>
          <a href={href('objekt','catalog',{q:row.title})}>{wording(row.title)}</a><span className="live-number">{number.format(row.units)}</span>
        </li>)}</ul></section>}
        {!!ledger.popular.length&&<section><h3>{t('거래 수량 TOP 5')}</h3><ol>{ledger.popular.map(row=><li key={row.id}>
          <a href={href('objekt','catalog',{q:row.title})}>{wording(row.title)}</a><span className="live-number">{number.format(row.units)}</span>
        </li>)}</ol></section>}
        {!!ledger.rarity.length&&<section><h3>{t('확인된 유통량')}</h3><ul>{ledger.rarity.map(row=><li key={row.id}>
          <a href={href('objekt','catalog',{q:row.title,season:row.season})}>{wording(row.title)} {row.season}</a>
          <span className="live-number">{number.format(row.supply)}</span>
        </li>)}</ul></section>}
      </div>
    </div>:<p className="live-muted">{t('확인된 원장 관측이 들어오면 민팅과 거래량이 표시돼요')}</p>}
    {catalogue&&<div className="tracker-columns">
      <section><h3>{t('최근 발행 기록')}</h3><ul>{catalogue.recent.map(row=><li key={row.id}>
        <a href={href('objekt','catalog',{q:row.title})}>{wording(row.title)}</a><time dateTime={row.day}>{row.day}</time>
      </li>)}</ul></section>
      <section><h3>{t('시즌별 에디션')}</h3><ul>{catalogue.seasons.map(row=><li key={row.name}>
        <a href={href('objekt','catalog',{season:row.name})}>{row.name}</a><span className="live-number">{number.format(row.editions)}</span>
      </li>)}</ul></section>
      {!!catalogue.memberEditions?.length&&<MemberEditions catalogue={catalogue} number={number}/>}
    </div>}
  </section>
}

function MemberEditions({catalogue,number}:{catalogue:CatalogueSnapshot;number:Intl.NumberFormat}) {
  const [season,setSeason]=useState('')
  const rows=(catalogue.memberEditions??[]).map(row=>({id:row.id,count:row.seasons.reduce((total,item)=>
    total+(!season||item.name===season?item.editions:0),0)})).filter(row=>row.count>0)
    .sort((left,right)=>right.count-left.count||left.id.localeCompare(right.id))
  return <section><h3>{t('멤버별 도감 에디션')}</h3>
    <label className="objekt-season-filter"><span>{t('시즌 선택')}</span><select value={season} onChange={event=>setSeason(event.target.value)}>
      <option value="">{t('전체 시즌')}</option>{catalogue.seasons.map(row=><option key={row.name}>{row.name}</option>)}
    </select></label>
    <ol className="objekt-member-editions">{rows.map(row=><li key={row.id}>
      <a href={href('members',row.id)}>{row.id} {nameFor(row.id)}</a><span className="live-number">{number.format(row.count)}</span>
    </li>)}</ol>
  </section>
}
