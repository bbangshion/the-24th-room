import EditionBook from './EditionBook'
import {editionKey} from '../../data/objektMinute'
import {MemberGrid,EditionRadar,EditionNet} from '../pulse15/flow'
import {registerCopy as addCaptions} from '../../i18n/locale'
import '../../i18n/market-copy'
import './market.css'
import { useState } from 'react'
import {members} from '../../data/catalog'
import { kstTimestamp } from '../../app/dates'
import { href } from '../../app/routes'
import { getLocale, t, useLocale } from '../../i18n/locale'
import { nameFor } from '../../i18n/records'
import { BaseState } from './BaseState'
import { useMarket } from './useMarket'
import type { MemberId } from '../../data/model'
import type { Edition, Market } from './rolling'

function cardUnit(){return getLocale()==='ko'?'장':getLocale()==='ja'?'枚':''}
function editionTitle(key:string){
  const parts=/^([a-z]+[0-9]+)-([a-z0-9-]+)-([a-z0-9]+)$/i.exec(key)
  if(!parts)return key
  const [,season,slug,serial]=parts
  const member=members.find(m=>m.id.toLowerCase()===slug||m.en.toLowerCase().replace(/[^a-z]/g,'')===slug.replaceAll('-',''))
  return [member?nameFor(member.id):slug,season[0].toUpperCase()+season.slice(1),serial.toUpperCase()].join(' ')
}

const signed=(x:number)=>x>0?'+'+x:String(x)
const stamp=(ms:number)=>kstTimestamp(new Date(ms).toISOString())
function Note({error,through}:{error:boolean;through?:number}) {
  return <p className="market-stamp" role="status">{through?<>{error||Date.now()-through>=3*60000?t('마지막 확인 기록')+' ':''}{stamp(through)}</>:t(error?'아직 확인된 구간이 없어요. 자동으로 다시 확인해요':'구간을 확인하고 있어요')}</p>
}
function Rank({rows,kind}:{rows:Market['periods'][number]['members'];kind:'member'|'season'}) {
  return <div className="flow-ranks">
    <h4>{t(kind==='member'?'멤버별 순증':'시즌별 순증')}</h4>
    <ol>{rows.slice(0,5).map((row,i)=><li key={row.id}><a href={kind==='member'?href('members',row.id):href('objekt','catalog',{season:row.id})}>
      <span>{'0'+(i+1)}</span>
      <strong>{row.id}{kind==='member'?' '+nameFor(row.id as MemberId):''}</strong>
      <small aria-label={t('민팅과 스핀')}>{row.minted} / {row.spun}</small><b>{signed(row.net)}</b>
    </a></li>)}</ol>
    {!rows.length&&<p>{t('이 구간에 집계된 기록이 없어요')}</p>}
  </div>
}
export default function MarketPanel({origin}:{origin?:string}){
  const locale=useLocale()
  const [index,choose]=useState(0)
  const {value,error,busy,revision,refresh}=useMarket()
  const market=value?.type==='overview'?value:undefined
  const period=market?.periods[index]
  const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:1})
  return <section className="market-view" aria-labelledby="market-heading">
    <span className="eyebrow">Objekt</span>
    <div className="market-line"><h3 id="market-heading">{t('Objekt 유통 흐름')}</h3>
      <div className="market-windows">{['1시간','24시간','7일'].map((label,i)=><button type="button" key={label} aria-pressed={index===i} onClick={()=>choose(i)}>{t(label)}</button>)}</div>
    </div>
    {!(market?.queue&&market.queue.events>0)&&<Note error={error} through={market?.through}/>}
    <BaseState queue={market?.queue} index={index} through={market?.through} failed={error} busy={busy} revision={revision} refresh={refresh}/>
    {market&&period&&<>
      {!period.complete&&<p className="flow-partial">{t('수집 중 · 최근 {0}분만 반영했어요',fmt.format(period.observedMs/60000))}</p>}
      <dl>{[[t('순증'),signed(period.totals.net)],[t('민팅'),fmt.format(period.totals.minted)],[t('스핀 투입'),fmt.format(period.totals.spun)],[t('전송'),fmt.format(period.totals.sent)],[t('시간당 이동'),fmt.format(period.perHour)]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p>{t('순증은 민팅에서 스핀 투입을 뺀 값이에요. 각 줄은 민팅 / 스핀과 순증 순이에요')}</p>
      <MemberGrid period={period}/>
      <EditionRadar origin={origin} through={market.through} title={editionTitle} Trace={EditionTrace}/>
      <div className="flow-grid"><Rank kind="member" rows={period.members}/><Rank kind="season" rows={period.seasons}/></div>
      <div className="sweep-title"><span className="eyebrow">Objekt Diary</span>
        <h4>{t('지난 24시간 동안 한 번에 여러 장이 움직인 기록')}</h4></div>
      <p>{t('한 번에 10장 이상 보냈거나 5장 이상 스핀에 넣은 경우예요. 결제 여부는 알 수 없어요')}</p>
      {market.alerts.length?<ul className="sweeps">{market.alerts.map(row=><li key={row.tx+row.metric}>
        <a target="_blank" rel="noopener noreferrer" href={'https://basescan.org/tx/'+row.tx}>
          <time>{stamp(row.ms)}</time><strong>{t(row.metric==='sent'?'전송':'스핀 투입')} {row.units}{cardUnit()}</strong><span>{editionTitle(row.edition)}</span><span>BaseScan </span>
        </a></li>)}</ul>:<p>{t('확인한 구간에 대량 이동이 없어요')}</p>}
    </>}
  </section>
}
function Trace({data}:{data:Edition}){
  const [cursor,set]=useState<number|null>(null)
  const {bins,through,since}=data
  const last=bins.length-1, i=Math.min(cursor??last,last)
  const x=(k:number)=>last?6+388*k/last:200
  const net=bins.map(b=>b.minted-b.spun)
  const scale=Math.max(...net.map(Math.abs),1)
  const y=(k:number)=>58-50*net[k]/scale
  const complete=through-since===604800000
  const metricOk=complete&&data.totals.sent+data.totals.spun+data.totals.minted>0
  return <>
    <dl><div><dt>{t('전송 유동성')}</dt><dd>{metricOk?data.liquidity:'—'}<small> / 100</small></dd></div>
      <div><dt>{t('신규 발행 희소도')}</dt><dd>{metricOk?data.scarcity:'—'}<small> / 100</small></dd></div></dl>
    {complete&&!metricOk&&<p>{t('이 구간에 집계된 기록이 없어요')}</p>}
    {!complete&&<p>{t('7일치가 쌓이면 지수를 표시해요')} {stamp(since)}</p>}
    <EditionNet data={data}/>
    <div className="trace-field">
      <svg viewBox="0 0 400 116" aria-hidden="true">
        <path d="M6 58H394" stroke="currentColor" opacity=".28"/>
        <polyline points={net.map((_,k)=>x(k)+','+y(k)).join(' ')} stroke="currentColor" strokeWidth="1.6" fill="none"/>
        <line x1={x(i)} x2={x(i)} y1="4" y2="112" stroke="currentColor" strokeDasharray="2 3"/>
        <circle cx={x(i)} cy={y(i)} r="4" fill="currentColor"/>
      </svg>
      <input type="range" aria-label={t('시간별 순증')} aria-valuetext={stamp(Math.max(since,through-(last-i+1)*3600000))+' '+signed(net[i])}
        min="0" max={last} value={i} onChange={e=>set(e.currentTarget.valueAsNumber)}/>
    </div>
    <output>{stamp(Math.max(since,through-(last-i+1)*3600000))} {t('순증')} {signed(net[i])} {t('전송')} {bins[i].sent}</output>
    <p>{t('관측 합계')} {t('민팅')} {data.totals.minted} / {t('스핀 투입')} {data.totals.spun} / {t('전송')} {data.totals.sent}</p>
    <details><summary>{t('지수 읽는 법')}</summary><p>{t('7일간 전송 T건과 신규 민팅 M건으로 계산해요. 유동성은 100×T/(T+10), 희소도는 1000/(M+10)이에요. 총발행량과 시세는 반영하지 않아요')}</p></details>
  </>
}
export function EditionTrace({id}:{id:string}){
  const key=editionKey(id)
  const {value,error,refresh,busy}=useMarket(key)
  const data=value?.type==='edition'&&value.edition===key?value:null
  return <section className="market-view trace" aria-label={t('에디션 흐름')}>
    <header className="market-line"><span className="eyebrow">EDITION / 7D</span><Note error={error} through={data?.through}/></header>
    {data&&<EditionBook data={data} stale={error} refresh={refresh} busy={busy}/>}
    {data&&<Trace key={data.edition} data={data}/>}
  </section>
}

addCaptions({
  "지난 24시간 동안 한 번에 여러 장이 움직인 기록": [
    "Large transfers and spins in the last 24 hours",
    "過去24時間のまとめての転送とスピン"
  ],
  "한 번에 10장 이상 보냈거나 5장 이상 스핀에 넣은 경우예요. 결제 여부는 알 수 없어요": [
    "At least 10 sent or 5 spun in one transaction. Payments cannot be confirmed",
    "一度に10枚以上の転送か5枚以上のスピンが対象です。支払いの有無はわかりません", "한 번에 10장 이상 보내거나 5장 이상 스핀에 넣은 기록이에요 결제 여부는 알 수 없어요"
  ]
})
