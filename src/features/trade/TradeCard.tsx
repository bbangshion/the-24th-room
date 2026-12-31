import {loadDraft} from '../records/collection'
import {L} from '../os/common'
import { Download, Link } from 'lucide-react'
import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useToday } from '../../app/dates'
import { saveFile } from '../../app/export'
import {Linked185,useStock185} from '../objekt/linked185'
import { workerTask } from '../../app/workerTask'
import { Select, SectionTitle, TextLink } from '../../components/ui'
import { asset, media, useFeed } from '../../data/DataSyncService'
import type { Objekt } from '../../data/model'
import { t, uiCopy, useLocale } from '../../i18n/locale'
import { memberNames, recordText } from '../../i18n/records'
import { useShareableState } from '../share/useShareableState'
import { htmlPng } from '../studio/canvasMedia'
import { maxTradeGroup, maxTradePeers } from './matching'
import { drawTrade, tradeFormats } from './tradePrint'
import type { TradeDraft, TradeFormat, TradeTile } from './tradePrint'
import type { TradeReply, TradeRequest } from './trade.worker'
import './trade.css'
import './ledger181.css'

const Journal181=lazy(()=>import('./Journal181'))
type Group='owned'|'wish'
const groups=['wish','owned'] as const
const labels:Record<Group,string>={wish:'구하는 카드',owned:'보유 카드'}

async function printCard(draft:TradeDraft, signal:AbortSignal) {
  if (typeof Worker==='function' && typeof OffscreenCanvas==='function') {
    try {
      const reply=await workerTask<TradeRequest,TradeReply>(new Worker(new URL('./trade.worker.ts',import.meta.url),{type:'module'}),
        {kind:'print',draft},signal,20_000)
      if (reply.kind==='png') return reply
    } catch { signal.throwIfAborted() }
  }
  const canvas=document.createElement('canvas')
  ;[canvas.width,canvas.height]=tradeFormats[draft.format]
  try {
    const context=canvas.getContext('2d',{alpha:false})
    if (!context) throw new Error('Canvas unavailable')
    const {missing}=await drawTrade(context,draft,signal,true)
    return {blob:await htmlPng(canvas,signal),missing}
  } finally { canvas.width=0;canvas.height=0 }
}

export default function TradeCard({fromCatalog=false}:{fromCatalog?:boolean}={}) {
  const [draft]=useState(()=>fromCatalog?loadDraft():{owned:[],wish:[]})
  const { owned,wish,theme,copies }=useStock185()
  const archive=useFeed('archive')
  const locale=useLocale(), today=useToday()
  const [picked,setPicked]=useState<Record<Group,string[]>>(draft)
  const [group,setGroup]=useState<Group>('wish')
  const [journal,open]=useState(false)
  const [query,setQuery]=useState('')
  const filter=useDeferredValue(query.trim().toLowerCase())
  const [name,setName]=useState('')
  const [format,setFormat]=useState<TradeFormat>('social')
  const [links,setLinks]=useState('')
  const [result,setResult]=useState<Extract<TradeReply,{kind:'match'}>>()
  const [job,setJob]=useState<'print'|'compare'>()
  const [notice,setNotice]=useState('')
  const scope=useRef<AbortController|null>(null)
  const {creation,create,clear}=useShareableState()
  useEffect(()=>()=>scope.current?.abort(),[])
  const catalog=useMemo(()=>new Map(archive.value.objekts.map(item=>[item.id,item])),[archive.value.objekts])
  const inventory=useMemo(()=>({owned:Object.keys(owned),wish:[...new Set([...draft.wish.filter(id=>catalog.has(id)&&!owned[id]),...Object.keys(wish)])]}),[owned,wish,draft,catalog])
  const selected=useMemo(()=>({owned:picked.owned.filter(id=>id in owned),wish:picked.wish.filter(id=>id in wish||draft.wish.includes(id)&&catalog.has(id)&&!owned[id])}),[picked,owned,wish,draft,catalog])
  const shown=useMemo(()=>{
    const rows=inventory[group].filter(id=>{
      if (!filter) return true
      const item=catalog.get(id)
      return `${id} ${item?.serial ?? ''} ${item?.title ?? ''} ${item?memberNames(item.members,locale):''}`.toLowerCase().includes(filter)
    })
    return {rows:rows.slice(0,36),count:rows.length}
  },[inventory,group,filter,catalog,locale])
  const local=selected
  const canPrint=local.owned.length+local.wish.length>0

  function change(ids:string[]) {
    setPicked(previous=>({...previous,[group]:ids}))
    clear()
    setResult(undefined)
    setNotice('')
  }
  function toggle(id:string) {
    const ids=picked[group]
    change(ids.includes(id)?ids.filter(value=>value!==id):ids.length<maxTradeGroup?[...ids,id]:ids)
  }
  function tile(id:string):TradeTile {
    const item=catalog.get(id)
    return {id,label:item?uiCopy(memberNames(item.members,locale)||recordText(item.title)):id,
      serial:item?uiCopy(`${item.season} ${item.serial}`):id,color:item?.colour??'#50424a',
      url:media(item?.image)??media(item?.original),backup:media(item?.original)}
  }
  function cardLabel(item:Objekt|undefined,id:string) {
    return item ? `${recordText(item.title)} ${item.serial}` : id
  }
  async function run(kind:'print'|'compare') {
    if (scope.current || !canPrint) return
    const active=new AbortController()
    scope.current=active
    setJob(kind);setNotice('')
    try {
      if (kind==='print') {
        const reply=await printCard({
          format,paper:theme,name:uiCopy(name),date:today,
          fonts:[asset('fonts/ui-sans.woff2'),...(locale==='ja'?[asset('fonts/ui-ja.woff2')]:[])],
          have:{title:t('보유 카드'),tiles:local.owned.map(tile)},wish:{title:t('구하는 카드'),tiles:local.wish.map(tile)},empty:t('선택한 카드 없음'),
        },active.signal)
        if (active.signal.aborted) return
        saveFile(`24TH-TRADE-${today}.png`,reply.blob)
        setNotice(reply.missing?t('PNG를 저장했어요 · 이미지 대신 카드 번호 {0}점',reply.missing):t('교환표 PNG를 저장했어요'))
      } else {
        setResult(undefined)
        const reply=await workerTask<TradeRequest,TradeReply>(new Worker(new URL('./trade.worker.ts',import.meta.url),{type:'module'}),
          {kind:'compare',input:links,local},active.signal,10_000)
        if (active.signal.aborted) return
        if (reply.kind!=='match') throw new Error('Comparison failed')
        setResult(reply)
      }
    } catch {
      if (!active.signal.aborted) setNotice(t(kind==='print'?'교환표를 만들 수 없어요':'공유 링크를 비교할 수 없어요'))
    } finally { if (scope.current===active) { scope.current=null; if(!active.signal.aborted)setJob(undefined) } }
  }
  return <section className="trade-studio" aria-label={t('Objekt 교환표')}>
    <SectionTitle tag="TRADE CARD" title={t('Objekt 교환표')}/>
    <Linked185/>
    {fromCatalog&&<p className="feed-note">{L('도감에서 만든 임시 교환표라 소장과 위시에는 영향이 없어요','Temporary picks from the catalog Collection and wishes are unchanged','図鑑からの一時選択です。所持・希望は変更されません')}</p>}
    <button className="button outline" disabled={!!job} onClick={()=>{
      setPicked({owned:inventory.owned.filter(id=>(copies?.[id]||1)>1).slice(0,maxTradeGroup),wish:inventory.wish.filter(id=>!owned[id]).slice(0,maxTradeGroup)})
      clear();setResult(undefined);setNotice('')
    }}>{locale==='ko'?'중복 카드 + 미보유 위시 자동 선택':locale==='ja'?'重複＋未所持の希望を自動選択':'Select duplicates + missing wishes'} ≤24 / ≤24</button>
    <details className="fold181" onToggle={e=>open(e.currentTarget.open)}>
      <summary>{L('전송 확인과 내 교환 기록','Verify transfers & my trade history','転送確認と交換履歴')}</summary>
      {journal&&<Suspense fallback={<progress/>}><Journal181 give={local.owned} take={local.wish} title={id=>cardLabel(catalog.get(id),id)}/></Suspense>}
    </details>
    <div className="trade-layout">
      <fieldset disabled={Boolean(job)} className="trade-panel">
        <legend>{t('교환 카드 선택')}</legend>
        <div className="tabs" role="group" aria-label={t('교환 카드 선택')}>
          {groups.map(key=><button key={key} type="button" aria-pressed={group===key} onClick={()=>setGroup(key)}>
            {t(labels[key])} {local[key].length}/{maxTradeGroup}</button>)}
        </div>
        <label className="field"><span>{t('내 카드 검색')}</span><input type="search" maxLength={72} value={query} onChange={event=>setQuery(event.target.value)}/></label>
        <div className="trade-card-list">{shown.rows.map(id=><label key={id}>
          <input type="checkbox" checked={local[group].includes(id)} disabled={!local[group].includes(id) && local[group].length>=maxTradeGroup}
            onChange={()=>toggle(id)}/><span>{cardLabel(catalog.get(id),id)}</span></label>)}</div>
        {shown.count>shown.rows.length && <small>{t('카드 이름이나 번호로 목록을 좁혀 주세요')}</small>}
        {!shown.rows.length && <small>{t('조건에 맞는 카드가 없어요')}</small>}
        <div className="inline-actions">
          <button type="button" className="button outline" onClick={()=>change(shown.rows.slice(0,maxTradeGroup))}>{t('검색 결과에서 선택')}</button>
          <button type="button" className="button outline" onClick={()=>change([])}>{t('선택 지우기')}</button>
        </div>
        <div className="trade-picks" aria-label={t('선택한 교환 카드')}>{local[group].map(id=><button key={id} type="button"
          className="button outline" aria-label={t('{0} 선택 해제',cardLabel(catalog.get(id),id))}
          onClick={()=>toggle(id)}>{catalog.get(id)?.serial||id} ×</button>)}</div>
        <TextLink href="#/objekt/catalog">{t('Objekt 도감')}</TextLink>
      </fieldset>
      <div className="trade-panel">
        <h3>{t('교환표 내보내기')}</h3>
        <label className="field"><span>{t('교환표에 표시할 이름')}</span><input maxLength={36} value={name} disabled={Boolean(job)} onChange={event=>setName(event.target.value)}/></label>
        <Select label={t('이미지 형식')} value={format} choices={[['social','X 1600 × 2000'],['square',t('번개장터')+' 1600 × 1600']]} onChange={value=>setFormat(value as TradeFormat)}/>
        <div className="inline-actions">
          <button type="button" className="button primary" disabled={Boolean(job)||!canPrint} onClick={()=>void run('print')}>
            <Download size={16} aria-hidden/>{t(job==='print'?'교환표를 만드는 중':'교환표 PNG 저장')}</button>
          <button type="button" className="button outline" disabled={Boolean(job)||!canPrint||creation.status==='working'}
            onClick={()=>void create({version:1,...local})}><Link size={16} aria-hidden/>{t('선택 카드 공유 링크 만들기')}</button>
        </div>
        {creation.status==='ready' && <label className="field"><span>{t('읽기 전용 링크')}</span><input readOnly value={creation.url} onFocus={event=>event.currentTarget.select()}/></label>}
        {(creation.status==='file'||creation.status==='error') && <p role="alert">{t('공유 링크를 만들 수 없어요')}</p>}
      </div>
    </div>
    <div className="trade-panel trade-compare">
      <h3>{t('여러 교환 상대 비교')}</h3>
      <label className="field"><span>{t('공유 링크를 한 줄에 하나씩')}</span><textarea rows={4} maxLength={maxTradePeers*4201} value={links} disabled={Boolean(job)}
        onChange={event=>{setLinks(event.target.value);setResult(undefined)}}/></label>
      <small>{t('최대 {0}개 링크 · 카드 한 장씩 일대일 교환 기준',maxTradePeers)}</small>
      <div className="inline-actions"><button type="button" className="button primary" disabled={Boolean(job)||!local.owned.length||!local.wish.length||!links.trim()} onClick={()=>void run('compare')}>
        {t(job==='compare'?'교환 후보를 계산하는 중':'최적 교환 계산')}</button></div>
      {result&&<div className="trade-result" aria-live="polite">
        <strong>{t('최대 교환 {0}건 · 선택 카드 매칭률 {1}%',result.answer.count,result.answer.agreement)}</strong>
        <small>{t('구하는 카드 충족률 {0}%',result.answer.coverage)}</small>
        {result.invalid.length>0 && <small>{t('열 수 없는 링크 {0}번',result.invalid.join(', '))}</small>}
        {result.answer.peers.map(peer=><div key={peer.index} className="trade-peer">
          <b>{t('상대 {0} · 배정 {1}건 / 단독 가능 {2}건',peer.index,peer.receive.length,peer.potential)}</b>
          {peer.receive.length>0 && <p>{t('받기')} {peer.receive.map(id=>cardLabel(catalog.get(id),id)).join(' ')}<br/>
            {t('보내기')} {peer.offer.map(id=>cardLabel(catalog.get(id),id)).join(' ')}</p>}
        </div>)}
      </div>}
    </div>
    {notice && <p role="status" className="feed-note">{notice}</p>}
  </section>
}
